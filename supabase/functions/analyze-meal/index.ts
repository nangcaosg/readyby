// Supabase Edge Function: analyze-meal
// Deploy with:
//   supabase secrets set GEMINI_API_KEY=your_key
//   supabase functions deploy analyze-meal
//
// Handles both:
//   1. action: "analyze_meal"   -> Meal photo nutrition, hidden-calorie questions & smart hydration bonus
//   2. action: "calibrate_hand" -> One-Time Hand Calibration (mm only, image never persisted)

// @ts-nocheck — Deno runtime edge function
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const REF_DIMENSIONS: Record<string, string> = {
  VND_10000: 'Vietnamese 10,000 VND polymer banknote (132 mm × 60 mm)',
  US_QUARTER: 'US Quarter 25-cent coin (diameter 24.26 mm)',
  EUR_1: '1 Euro coin (diameter 23.25 mm)',
  JPY_100: 'Japanese 100 Yen coin (diameter 22.60 mm)',
};

function buildMealPrompt(params: {
  locale: 'vi' | 'en';
  mode: 'precision' | 'quick';
  fistWidthMm: number | null;
  fistLengthMm: number | null;
}): string {
  const langLabel = params.locale === 'vi' ? 'Vietnamese (Tiếng Việt)' : 'English';
  const fistInfo =
    params.mode === 'precision' && params.fistWidthMm && params.fistLengthMm
      ? `The user's calibrated closed fist is fist_width = ${params.fistWidthMm} mm, fist_length = ${params.fistLengthMm} mm. Look for their fist beside the plate on the same table plane.`
      : 'Quick Mode: estimate portions from standard Vietnamese/international dishware and visual cues.';

  return `You are ReadyBy's calm, encouraging AI visual nutritionist. Analyze the meal photo following these strict rules:
1. PRIVACY CHECK FIRST: If you detect a bank/credit card, national ID (CCCD), passport, or driver's license anywhere in the image, immediately return {"privacy_warning": true} and do not extract meal data.
2. SCALE REFERENCE: ${fistInfo} Also recognize approved currency references (VND_10000, US_QUARTER, EUR_1, JPY_100) if present.
3. PORTION & MACRO ESTIMATION: Estimate grams/portion, kcal, protein_g, carbs_g, fat_g, fiber_g for each food item and sum them in meal_summary.
4. QUALITY & FLAGS: Score veggie_score from 1 to 5. Set boolean flags: high_sodium, high_sugar, low_veggie, has_caffeine, has_alcohol.
5. SMART HYDRATION: Set hydration_bonus_ml (200-300 if high_sodium, has_caffeine, or has_alcohol; otherwise 0).
6. HIDDEN CALORIES: Provide 1-2 short 1-tap clarification_questions with 3 options each (light/normal/generous) and kcal_delta.
7. TONE & LANGUAGE: Write ALL text fields (item names, estimated_portion, questions, option labels, coach_note, next_meal_suggestion) in ${langLabel}. Keep tone warm, calm, encouraging, and strictly non-judgmental.

Return ONLY valid JSON matching this exact schema:
{
  "privacy_warning": false,
  "scale_detected": "USER_FIST" | "VND_10000" | "US_QUARTER" | "EUR_1" | "JPY_100" | null,
  "confidence": "high" | "medium" | "low",
  "meal_summary": {
    "total_kcal": number,
    "protein_g": number,
    "carbs_g": number,
    "fat_g": number,
    "fiber_g": number,
    "veggie_score": 1 | 2 | 3 | 4 | 5
  },
  "flags": {
    "high_sodium": boolean,
    "high_sugar": boolean,
    "low_veggie": boolean,
    "has_caffeine": boolean,
    "has_alcohol": boolean
  },
  "hydration_bonus_ml": number,
  "items": [
    {
      "name": string,
      "estimated_portion": string,
      "kcal": number,
      "protein_g": number,
      "carbs_g": number,
      "fat_g": number,
      "fiber_g": number
    }
  ],
  "clarification_questions": [
    {
      "id": string,
      "question": string,
      "defaultIndex": 1,
      "options": [
        { "label": string, "kcal_delta": number, "fat_delta": number, "carbs_delta": number }
      ]
    }
  ],
  "coach_note": string,
  "next_meal_suggestion": string
}`;
}

function buildCalibrationPrompt(referenceObject: string): string {
  const refDesc = REF_DIMENSIONS[referenceObject] ?? REF_DIMENSIONS.VND_10000;
  return `You are ReadyBy's precision hand-scale calibrator.
1. PRIVACY CHECK FIRST: If a bank/credit card, national ID, passport, or driver's license is visible, return {"privacy_warning": true} immediately.
2. SCALE MEASUREMENT: Locate the user's closed fist on the flat table next to the approved reference object: ${refDesc}.
3. Using the known physical size of the reference object on the same plane, estimate the user's closed fist knuckle width (fist_width_mm, typically 65-100 mm) and closed fist length (fist_length_mm, typically 75-115 mm) rounded to 1 decimal place.

Return ONLY valid JSON:
{
  "privacy_warning": false,
  "fist_width_mm": number,
  "fist_length_mm": number,
  "confidence": "high" | "medium" | "low"
}`;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured on this Edge Function.' }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const action = body.action === 'calibrate_hand' ? 'calibrate_hand' : 'analyze_meal';
    const imageBase64: string = body.imageBase64;
    const mimeType: string = body.mimeType || 'image/jpeg';

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: 'Missing imageBase64 payload' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const prompt =
      action === 'calibrate_hand'
        ? buildCalibrationPrompt(body.referenceObject || 'VND_10000')
        : buildMealPrompt({
            locale: body.locale === 'en' ? 'en' : 'vi',
            mode: body.mode === 'quick' ? 'quick' : 'precision',
            fistWidthMm: typeof body.fistWidthMm === 'number' ? body.fistWidthMm : null,
            fistLengthMm: typeof body.fistLengthMm === 'number' ? body.fistLengthMm : null,
          });

    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-flash-latest'];
    let geminiData: Record<string, unknown> | null = null;
    let lastErrorText = '';

    for (const modelName of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const geminiRes = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (geminiRes.ok) {
        geminiData = await geminiRes.json();
        break;
      }
      lastErrorText = await geminiRes.text();
    }

    if (!geminiData) {
      return new Response(
        JSON.stringify({ error: 'Gemini Vision request failed', details: lastErrorText }),
        { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return new Response(JSON.stringify({ error: 'Empty Gemini Vision response' }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const parsed = JSON.parse(rawText);

    // Note: imageBase64 was kept strictly in transient memory and is never persisted to disk/storage.
    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
});
