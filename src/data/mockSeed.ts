import comSuonImg from '../assets/images/com-suon.jpg?inline';
import healthyBreakfastImg from '../assets/images/healthy-breakfast.jpg?inline';
import officeLunchImg from '../assets/images/office-lunch.jpg?inline';
import phoBoImg from '../assets/images/pho-bo.jpg?inline';
import type {
  CameraMealPreset,
  CountdownGoal,
  DailySummary,
  HydrationLog,
  Locale,
  Meal,
  MealItem,
  ReadyByDatabase,
  WeightLog,
} from '../types/database';

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
export const SEED_VERSION = 2;

export function toLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toLocalDateISO(d);
}

// Bilingual dictionary for seeded strings so toggling VI <-> EN translates sample meals,
// coach notes, weight notes, and default event title cleanly while leaving custom edits intact.
const SEED_TRANSLATIONS: Array<{ vi: string; en: string }> = [
  { vi: 'Đón Tết 2027', en: 'Tết 2027 Countdown' },
  { vi: 'Sữa chua không đường, chuối & hạt chia', en: 'Plain yogurt, banana & chia seeds' },
  { vi: '1 bát nhỏ (~180g)', en: '1 small bowl (~180g)' },
  { vi: 'Trứng luộc lòng đào', en: 'Soft-boiled egg' },
  { vi: '1 quả (~55g)', en: '1 egg (~55g)' },
  { vi: 'Trà xanh hoa nhài ấm', en: 'Warm jasmine green tea' },
  { vi: '1 tách (~180ml)', en: '1 cup (~180ml)' },
  {
    vi: 'Bữa sáng nhẹ bụng, giàu chất xơ hòa tan và khởi đầu rất êm ái cho ngày làm việc!',
    en: 'A light, fiber-rich breakfast that sets a calm, steady tone for your workday!',
  },
  {
    vi: 'Bữa trưa bạn có thể ưu tiên thêm đạm nạc và một đĩa rau xanh nhé.',
    en: 'For lunch, aim to pair lean protein with a crisp serving of greens.',
  },
  { vi: 'Trứng chiên ốp la', en: 'Sunny-side-up fried egg' },
  { vi: '1 quả vừa (~65g)', en: '1 medium egg (~65g)' },
  { vi: 'Cá hộp sốt cà chua', en: 'Canned sardines in tomato sauce' },
  { vi: '1/2 hộp (~90g)', en: '1/2 tin (~90g)' },
  { vi: 'Phô mai Con Bò Cười', en: 'Laughing Cow cheese triangle' },
  { vi: '1 miếng tam giác (~15g)', en: '1 triangle (~15g)' },
  { vi: 'Trà sữa ít đường', en: 'Iced milk tea (less sweet)' },
  { vi: '1 ly nhỏ (~100ml)', en: '1 small glass (~100ml)' },
  { vi: 'Bánh mì sandwich', en: 'Sandwich bread' },
  { vi: '1 lát (~30g)', en: '1 slice (~30g)' },
  {
    vi: 'Bữa trưa nạp đủ đạm (~27.5g) rồi! Vì món cá hộp khá đậm vị và có chút trà sữa, ReadyBy đã tự cộng +250 ml nước cho bạn.',
    en: 'Solid protein (~27.5g) for lunch! Since the sardines are savory and you had milk tea, ReadyBy added +250 ml to your water goal.',
  },
  {
    vi: 'Tối nay hãy ưu tiên 1 bát canh rau ngót thịt nạc hoặc rau luộc cùng ít tinh bột để cân bằng lại nhé.',
    en: 'Tonight, enjoy a light leafy veggie soup with lean protein and go easy on carbs to rebalance gently.',
  },
  {
    vi: 'Bữa trưa hơi đậm vị & ít rau — tối nay thêm 1 bát canh rau xanh và giảm nhẹ tinh bột là vừa đẹp nhịp!',
    en: 'Lunch was a bit savory & light on greens — a bowl of veggie soup and lighter carbs tonight will keep you right on rhythm!',
  },
  { vi: 'Sáng sớm sau khi ngủ dậy', en: 'Right after waking up' },
  { vi: 'Cân sau bữa tối (tham khảo)', en: 'After dinner check-in (reference)' },
  { vi: 'Nhẹ bụng, ngủ đủ giấc', en: 'Feeling light after good sleep' },
  { vi: 'Cân buổi chiều tại văn phòng', en: 'Afternoon office check-in' },
  { vi: 'Ổn định đúng nhịp tuần này', en: 'Steady pace this week' },
  { vi: 'Bún thịt nướng nhiều rau sống', en: 'Grilled pork vermicelli with fresh herbs' },
  { vi: 'Cơm gạo lứt ức gà áp chảo', en: 'Brown rice with seared chicken breast' },
  { vi: 'Canh cải xanh đậu hũ non', en: 'Mustard green & silken tofu soup' },
];

export function localizeSeedText(text: string | null | undefined, locale: Locale): string {
  if (!text) return '';
  for (const pair of SEED_TRANSLATIONS) {
    if (text === pair.vi || text === pair.en) {
      return pair[locale];
    }
  }
  return text;
}

export const CAMERA_MEAL_PRESETS: CameraMealPreset[] = [
  {
    id: 'preset-com-suon',
    title: { vi: 'Cơm sườn bì chả & Canh cải', en: 'Grilled Pork Chop Rice & Soup' },
    subtitle: { vi: '585 kcal · Giàu đạm · Có canh rau', en: '585 kcal · High protein · Veggie soup' },
    meal_type: 'lunch',
    image_url: comSuonImg,
    confidence: 'high',
    veggie_score: 3,
    flags: {
      high_sodium: true,
      high_sugar: false,
      low_veggie: false,
      has_caffeine: false,
      has_alcohol: false,
    },
    hydration_bonus_ml: 200,
    items: [
      {
        id: 'cs-1',
        name: { vi: 'Sườn cốt lết nướng', en: 'Grilled marinated pork chop' },
        estimated_portion: { vi: '1 miếng vừa (~115g)', en: '1 medium chop (~115g)' },
        kcal: 245,
        protein_g: 24.0,
        carbs_g: 5.0,
        fat_g: 14.0,
        fiber_g: 0.4,
      },
      {
        id: 'cs-2',
        name: { vi: 'Cơm tấm & mỡ hành', en: 'Broken rice & scallion oil' },
        estimated_portion: { vi: '1 chén vừa (~150g)', en: '1 medium scoop (~150g)' },
        kcal: 215,
        protein_g: 4.2,
        carbs_g: 44.0,
        fat_g: 2.5,
        fiber_g: 0.8,
      },
      {
        id: 'cs-3',
        name: { vi: 'Chả trứng & bì heo', en: 'Steamed egg meatloaf & pork skin' },
        estimated_portion: { vi: '1 miếng nhỏ (~55g)', en: '1 small slice (~55g)' },
        kcal: 90,
        protein_g: 7.5,
        carbs_g: 2.5,
        fat_g: 5.5,
        fiber_g: 0.2,
      },
      {
        id: 'cs-4',
        name: { vi: 'Canh rau cải xanh & dưa leo', en: 'Leafy green soup & cucumber' },
        estimated_portion: { vi: '1 chén canh + rau kèm', en: '1 soup bowl + side veggies' },
        kcal: 35,
        protein_g: 2.0,
        carbs_g: 5.5,
        fat_g: 0.5,
        fiber_g: 4.2,
      },
    ],
    clarification_questions: [
      {
        id: 'fish_sauce',
        question: { vi: 'Bạn chan nước mắm & mỡ hành mức nào?', en: 'How much sweet fish sauce & scallion oil?' },
        defaultIndex: 1,
        options: [
          { label: { vi: 'Rất ít / chấm nhẹ', en: 'Very light' }, kcal_delta: -35, fat_delta: -2.5, carbs_delta: -3 },
          { label: { vi: 'Bình thường', en: 'Normal' }, kcal_delta: 0 },
          { label: { vi: 'Chan đẫm đậm vị', en: 'Generous pour' }, kcal_delta: 55, fat_delta: 3.5, carbs_delta: 5, hydration_delta_ml: 100 },
        ],
      },
      {
        id: 'pork_fat',
        question: { vi: 'Miếng sườn có nhiều viền mỡ không?', en: 'Pork chop fat trim?' },
        defaultIndex: 1,
        options: [
          { label: { vi: 'Lọc nạc kỹ', en: 'Lean / trimmed' }, kcal_delta: -40, fat_delta: -4.5 },
          { label: { vi: 'Vừa phải', en: 'Balanced' }, kcal_delta: 0 },
          { label: { vi: 'Có viền mỡ mềm', en: 'Marbled edges' }, kcal_delta: 45, fat_delta: 5.0 },
        ],
      },
    ],
    coach_note: {
      vi: 'Nguồn đạm rất dồi dào và có kèm canh rau cải giúp no lâu! Bữa ăn hơi đậm vị nước mắm nên hãy nhấp thêm nước lọc nhé.',
      en: 'Great protein and the leafy soup adds helpful fiber! Because the marinade is savory, sipping extra water will keep you feeling fresh.',
    },
    next_meal_suggestion: {
      vi: 'Bữa tối nên nhẹ nhàng với salad ức gà, đậu hũ hấp hoặc canh rau củ để giữ nhịp giảm cân êm ái.',
      en: 'Keep dinner light with steamed tofu, a crisp salad, or clear veggie soup to stay smoothly on pace.',
    },
  },
  {
    id: 'preset-pho-bo',
    title: { vi: 'Phở bò tái nạm & Rau thơm', en: 'Beef Pho (Tái Nạm) & Fresh Herbs' },
    subtitle: { vi: '445 kcal · Ấm bụng · Bổ sung nước', en: '445 kcal · Warm & balanced' },
    meal_type: 'dinner',
    image_url: phoBoImg,
    confidence: 'high',
    veggie_score: 3,
    flags: {
      high_sodium: true,
      high_sugar: false,
      low_veggie: false,
      has_caffeine: false,
      has_alcohol: false,
    },
    hydration_bonus_ml: 250,
    items: [
      {
        id: 'pb-1',
        name: { vi: 'Thịt bò tái lát mỏng', en: 'Lean rare sliced beef' },
        estimated_portion: { vi: '~85g thịt bò nạc', en: '~85g lean beef' },
        kcal: 155,
        protein_g: 22.0,
        carbs_g: 0.5,
        fat_g: 7.0,
        fiber_g: 0,
      },
      {
        id: 'pb-2',
        name: { vi: 'Bánh phở tươi', en: 'Fresh rice noodles' },
        estimated_portion: { vi: '1 vắt vừa (~160g)', en: '1 medium portion (~160g)' },
        kcal: 195,
        protein_g: 3.5,
        carbs_g: 43.0,
        fat_g: 0.5,
        fiber_g: 1.2,
      },
      {
        id: 'pb-3',
        name: { vi: 'Nước dùng phở thanh & hành ngò', en: 'Aromatic beef broth & herbs' },
        estimated_portion: { vi: '1 tô (~380ml)', en: '1 bowl (~380ml)' },
        kcal: 75,
        protein_g: 4.0,
        carbs_g: 4.5,
        fat_g: 4.2,
        fiber_g: 1.0,
      },
      {
        id: 'pb-4',
        name: { vi: 'Giá đỗ, húng quế & chanh tươi', en: 'Bean sprouts, basil & lime' },
        estimated_portion: { vi: '1 đĩa nhỏ', en: '1 small side plate' },
        kcal: 20,
        protein_g: 1.5,
        carbs_g: 3.2,
        fat_g: 0.2,
        fiber_g: 2.8,
      },
    ],
    clarification_questions: [
      {
        id: 'broth_drink',
        question: { vi: 'Bạn dùng hết phần nước dùng không?', en: 'How much of the broth did you finish?' },
        defaultIndex: 1,
        options: [
          { label: { vi: 'Chừa lại nửa tô', en: 'Left half' }, kcal_delta: -30, fat_delta: -2, hydration_delta_ml: -100 },
          { label: { vi: 'Dùng hầu hết', en: 'Most of it' }, kcal_delta: 0 },
          { label: { vi: 'Thêm nước béo / quẩy', en: 'Added rich broth / quẩy' }, kcal_delta: 85, fat_delta: 6, carbs_delta: 7 },
        ],
      },
    ],
    coach_note: {
      vi: 'Tô phở gọn gàng, giàu đạm nạc và dễ tiêu hóa! Nước dùng có lượng muối nhất định nên uống thêm 1 ly nước lọc sau bữa ăn nhé.',
      en: 'A clean, comforting bowl with lean protein and easy digestion! Enjoy an extra glass of water afterward to balance the savory broth.',
    },
    next_meal_suggestion: {
      vi: 'Ngày mai khởi đầu bằng bữa sáng nhiều chất xơ (rau hoặc trái cây ít ngọt) để hệ tiêu hóa thật nhẹ nhàng.',
      en: 'Start tomorrow with a fiber-rich breakfast (berries, yogurt, or greens) to keep your digestion feeling light.',
    },
  },
  {
    id: 'preset-office-lunch',
    title: { vi: 'Trứng chiên, cá hộp & trà sữa', en: 'Fried Egg, Sardines & Milk Tea' },
    subtitle: { vi: '530 kcal · Gợi ý bù nước +250 ml', en: '530 kcal · Triggers +250 ml water' },
    meal_type: 'lunch',
    image_url: officeLunchImg,
    confidence: 'high',
    veggie_score: 2,
    flags: {
      high_sodium: true,
      high_sugar: false,
      low_veggie: true,
      has_caffeine: true,
      has_alcohol: false,
    },
    hydration_bonus_ml: 250,
    items: [
      {
        id: 'ol-1',
        name: { vi: 'Trứng chiên ốp la', en: 'Sunny-side-up fried egg' },
        estimated_portion: { vi: '1 quả vừa (~65g)', en: '1 medium egg (~65g)' },
        kcal: 120,
        protein_g: 7.0,
        carbs_g: 0.8,
        fat_g: 9.5,
        fiber_g: 0,
      },
      {
        id: 'ol-2',
        name: { vi: 'Cá hộp sốt cà chua', en: 'Canned sardines in tomato sauce' },
        estimated_portion: { vi: '1/2 hộp (~90g)', en: '1/2 tin (~90g)' },
        kcal: 170,
        protein_g: 15.0,
        carbs_g: 5.2,
        fat_g: 9.8,
        fiber_g: 0.8,
      },
      {
        id: 'ol-3',
        name: { vi: 'Phô mai Con Bò Cười', en: 'Laughing Cow cheese triangle' },
        estimated_portion: { vi: '1 miếng (~15g)', en: '1 triangle (~15g)' },
        kcal: 50,
        protein_g: 2.0,
        carbs_g: 1.0,
        fat_g: 4.2,
        fiber_g: 0,
      },
      {
        id: 'ol-4',
        name: { vi: 'Trà sữa ít đường', en: 'Iced milk tea (less sweet)' },
        estimated_portion: { vi: '1 ly nhỏ (~100ml)', en: '1 small glass (~100ml)' },
        kcal: 110,
        protein_g: 1.2,
        carbs_g: 20.0,
        fat_g: 2.2,
        fiber_g: 0,
      },
      {
        id: 'ol-5',
        name: { vi: 'Bánh mì sandwich', en: 'Sandwich bread' },
        estimated_portion: { vi: '1 lát (~30g)', en: '1 slice (~30g)' },
        kcal: 80,
        protein_g: 2.3,
        carbs_g: 16.0,
        fat_g: 0.8,
        fiber_g: 1.0,
      },
    ],
    clarification_questions: [
      {
        id: 'oil_level',
        question: { vi: 'Trứng chiên dùng lượng dầu thế nào?', en: 'How much oil was used for the fried egg?' },
        defaultIndex: 1,
        options: [
          { label: { vi: 'Áp chảo / ít dầu', en: 'Light oil' }, kcal_delta: -25, fat_delta: -2.8 },
          { label: { vi: 'Bình thường', en: 'Normal' }, kcal_delta: 0 },
          { label: { vi: 'Nhiều dầu giòn mép', en: 'Generous oil' }, kcal_delta: 45, fat_delta: 5.0 },
        ],
      },
      {
        id: 'sweetness',
        question: { vi: 'Độ ngọt của ly trà sữa?', en: 'Sweetness level of the milk tea?' },
        defaultIndex: 1,
        options: [
          { label: { vi: '30% đường', en: '30% sweet' }, kcal_delta: -25, carbs_delta: -6 },
          { label: { vi: '50% đường', en: '50% sweet' }, kcal_delta: 0 },
          { label: { vi: '100% đường', en: '100% sweet' }, kcal_delta: 45, carbs_delta: 11 },
        ],
      },
    ],
    coach_note: {
      vi: 'Lượng đạm bữa trưa rất ổn! Bữa này hơi đậm vị và ít rau xanh — ReadyBy đã tự cộng +250 ml nước cho chiều nay.',
      en: 'Good protein for lunch! Since it is savory and light on veggies, ReadyBy added +250 ml to your afternoon hydration goal.',
    },
    next_meal_suggestion: {
      vi: 'Tối nay bạn ưu tiên 1 bát canh rau ngót thịt nạc hoặc rau luộc và giảm nhẹ tinh bột để cơ thể thật nhẹ nhàng nhé.',
      en: 'For dinner, pair a leafy veggie soup or steamed greens with lean protein and lighter carbs to feel great.',
    },
  },
];

export function createInitialSeedDatabase(locale: Locale = 'vi'): ReadyByDatabase {
  const today = getOffsetDateISO(0);
  const startDate = getOffsetDateISO(-18);

  const nowIso = new Date().toISOString();

  // Today's 2 pre-loaded realistic meals (Breakfast + PRD's exact signature Lunch)
  const breakfastId = 'meal-seed-today-breakfast';
  const lunchId = 'meal-seed-today-lunch';

  const meals: Meal[] = [
    {
      id: breakfastId,
      user_id: DEMO_USER_ID,
      meal_date: today,
      meal_type: 'breakfast',
      image_url: healthyBreakfastImg,
      scale_detected: 'USER_FIST',
      confidence: 'high',
      privacy_warning: false,
      user_note: null,
      total_kcal: 310,
      protein_g: 16.0,
      carbs_g: 36.0,
      fat_g: 10.0,
      fiber_g: 5.5,
      veggie_score: 4,
      high_sodium: false,
      high_sugar: false,
      low_veggie: false,
      has_caffeine: false,
      has_alcohol: false,
      hydration_bonus_ml: 0,
      coach_note:
        'Bữa sáng nhẹ bụng, giàu chất xơ hòa tan và khởi đầu rất êm ái cho ngày làm việc!',
      next_meal_suggestion: 'Bữa trưa bạn có thể ưu tiên thêm đạm nạc và một đĩa rau xanh nhé.',
      created_at: `${today}T07:45:00.000Z`,
    },
    {
      id: lunchId,
      user_id: DEMO_USER_ID,
      meal_date: today,
      meal_type: 'lunch',
      image_url: officeLunchImg,
      scale_detected: 'USER_FIST',
      confidence: 'high',
      privacy_warning: false,
      user_note: null,
      total_kcal: 530,
      protein_g: 27.5,
      carbs_g: 43.0,
      fat_g: 26.5,
      fiber_g: 1.8,
      veggie_score: 2,
      high_sodium: true,
      high_sugar: false,
      low_veggie: true,
      has_caffeine: true,
      has_alcohol: false,
      hydration_bonus_ml: 250,
      coach_note:
        'Bữa trưa nạp đủ đạm (~27.5g) rồi! Vì món cá hộp khá đậm vị và có chút trà sữa, ReadyBy đã tự cộng +250 ml nước cho bạn.',
      next_meal_suggestion:
        'Tối nay hãy ưu tiên 1 bát canh rau ngót thịt nạc hoặc rau luộc cùng ít tinh bột để cân bằng lại nhé.',
      created_at: `${today}T12:15:00.000Z`,
    },
  ];

  const meal_items: MealItem[] = [
    {
      id: 'item-seed-b1',
      meal_id: breakfastId,
      name: 'Sữa chua không đường, chuối & hạt chia',
      estimated_portion: '1 bát nhỏ (~180g)',
      portion_multiplier: 1.0,
      kcal: 225,
      protein_g: 9.2,
      carbs_g: 35.0,
      fat_g: 4.8,
      fiber_g: 5.5,
      source: 'photo',
    },
    {
      id: 'item-seed-b2',
      meal_id: breakfastId,
      name: 'Trứng luộc lòng đào',
      estimated_portion: '1 quả (~55g)',
      portion_multiplier: 1.0,
      kcal: 80,
      protein_g: 6.8,
      carbs_g: 0.6,
      fat_g: 5.2,
      fiber_g: 0,
      source: 'photo',
    },
    {
      id: 'item-seed-b3',
      meal_id: breakfastId,
      name: 'Trà xanh hoa nhài ấm',
      estimated_portion: '1 tách (~180ml)',
      portion_multiplier: 1.0,
      kcal: 5,
      protein_g: 0,
      carbs_g: 0.4,
      fat_g: 0,
      fiber_g: 0,
      source: 'photo',
    },
    {
      id: 'item-seed-l1',
      meal_id: lunchId,
      name: 'Trứng chiên ốp la',
      estimated_portion: '1 quả vừa (~65g)',
      portion_multiplier: 1.0,
      kcal: 120,
      protein_g: 7.0,
      carbs_g: 0.8,
      fat_g: 9.5,
      fiber_g: 0,
      source: 'photo',
    },
    {
      id: 'item-seed-l2',
      meal_id: lunchId,
      name: 'Cá hộp sốt cà chua',
      estimated_portion: '1/2 hộp (~90g)',
      portion_multiplier: 1.0,
      kcal: 170,
      protein_g: 15.0,
      carbs_g: 5.2,
      fat_g: 9.8,
      fiber_g: 0.8,
      source: 'photo',
    },
    {
      id: 'item-seed-l3',
      meal_id: lunchId,
      name: 'Phô mai Con Bò Cười',
      estimated_portion: '1 miếng tam giác (~15g)',
      portion_multiplier: 1.0,
      kcal: 50,
      protein_g: 2.0,
      carbs_g: 1.0,
      fat_g: 4.2,
      fiber_g: 0,
      source: 'photo',
    },
    {
      id: 'item-seed-l4',
      meal_id: lunchId,
      name: 'Trà sữa ít đường',
      estimated_portion: '1 ly nhỏ (~100ml)',
      portion_multiplier: 1.0,
      kcal: 110,
      protein_g: 1.2,
      carbs_g: 20.0,
      fat_g: 2.2,
      fiber_g: 0,
      source: 'text_voice',
    },
    {
      id: 'item-seed-l5',
      meal_id: lunchId,
      name: 'Bánh mì sandwich',
      estimated_portion: '1 lát (~30g)',
      portion_multiplier: 1.0,
      kcal: 80,
      protein_g: 2.3,
      carbs_g: 16.0,
      fat_g: 0.8,
      fiber_g: 1.0,
      source: 'text_voice',
    },
  ];

  // Today's hydration logs: 5 x 250 ml = 1,250 ml out of 2,050 ml (1,800 base + 250 lunch bonus)
  const hydration_logs: HydrationLog[] = [
    {
      id: 'hyd-seed-1',
      user_id: DEMO_USER_ID,
      logged_date: today,
      amount_ml: 250,
      raw_amount_ml: 250,
      drink_type: 'water',
      hydration_ratio: 1.0,
      trigger_meal_id: null,
      created_at: `${today}T08:30:00.000Z`,
    },
    {
      id: 'hyd-seed-2',
      user_id: DEMO_USER_ID,
      logged_date: today,
      amount_ml: 250,
      raw_amount_ml: 250,
      drink_type: 'water',
      hydration_ratio: 1.0,
      trigger_meal_id: null,
      created_at: `${today}T10:00:00.000Z`,
    },
    {
      id: 'hyd-seed-3',
      user_id: DEMO_USER_ID,
      logged_date: today,
      amount_ml: 250,
      raw_amount_ml: 250,
      drink_type: 'tea',
      hydration_ratio: 0.95,
      trigger_meal_id: null,
      created_at: `${today}T11:30:00.000Z`,
    },
    {
      id: 'hyd-seed-4',
      user_id: DEMO_USER_ID,
      logged_date: today,
      amount_ml: 250,
      raw_amount_ml: 250,
      drink_type: 'water',
      hydration_ratio: 1.0,
      trigger_meal_id: lunchId,
      created_at: `${today}T13:15:00.000Z`,
    },
    {
      id: 'hyd-seed-5',
      user_id: DEMO_USER_ID,
      logged_date: today,
      amount_ml: 250,
      raw_amount_ml: 250,
      drink_type: 'water',
      hydration_ratio: 1.0,
      trigger_meal_id: null,
      created_at: `${today}T14:45:00.000Z`,
    },
    // Historical weekend treat (4 days ago) so 7-Day Sugar-Free demo starts cleanly at 4/7
    {
      id: 'hyd-seed-hist-weekend',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-4),
      amount_ml: 245,
      raw_amount_ml: 350,
      drink_type: 'milk_tea',
      hydration_ratio: 0.7,
      trigger_meal_id: null,
      created_at: `${getOffsetDateISO(-4)}T15:30:00.000Z`,
    },
  ];

  const defaultGoalKcal = 1450;
  const defaultGoalProtein = 95;
  const defaultGoalCarbs = 150;
  const defaultGoalFat = 48;
  const defaultGoalFiber = 25;

  // 6 previous days summaries + today's summary (7-day chart)
  // Hydration streak = 4 consecutive days (-4..-1) -> 4/5 demo progress ("Next up: 5-Day Hydration")
  // Veggie score >= 4 on 3 days (-5, -3, -1) -> Green Plate Trio unlocked
  const pastDaysData = [
    { offset: -6, wTarget: 1800, wLogged: 1650, veg: 3.6 },
    { offset: -5, wTarget: 1800, wLogged: 1720, veg: 4.0 },
    { offset: -4, wTarget: 2050, wLogged: 2100, veg: 2.8 },
    { offset: -3, wTarget: 1800, wLogged: 1900, veg: 4.3 },
    { offset: -2, wTarget: 2000, wLogged: 2000, veg: 3.8 },
    { offset: -1, wTarget: 1800, wLogged: 1950, veg: 4.1 },
  ];

  const defaultSeedGoal: Pick<
    CountdownGoal,
    'daily_kcal_target' | 'daily_protein_g' | 'daily_carbs_g' | 'daily_fat_g' | 'daily_fiber_g'
  > = {
    daily_kcal_target: defaultGoalKcal,
    daily_protein_g: defaultGoalProtein,
    daily_carbs_g: defaultGoalCarbs,
    daily_fat_g: defaultGoalFat,
    daily_fiber_g: defaultGoalFiber,
  };

  const daily_summaries: DailySummary[] = [
    ...pastDaysData.map((d) =>
      scaleDemoHistoricalSummary(
        {
          user_id: DEMO_USER_ID,
          summary_date: getOffsetDateISO(d.offset),
          total_kcal: defaultGoalKcal,
          protein_g: defaultGoalProtein,
          carbs_g: defaultGoalCarbs,
          fat_g: defaultGoalFat,
          fiber_g: defaultGoalFiber,
          water_target_ml: d.wTarget,
          water_logged_ml: d.wLogged,
          avg_veggie_score: d.veg,
          rebalance_note: null,
        },
        defaultSeedGoal,
        d.offset
      )
    ),
    {
      user_id: DEMO_USER_ID,
      summary_date: today,
      total_kcal: 840,
      protein_g: 43.5,
      carbs_g: 79.0,
      fat_g: 36.5,
      fiber_g: 7.3,
      water_target_ml: 2050,
      water_logged_ml: 1250,
      avg_veggie_score: 3.0,
      rebalance_note:
        'Bữa trưa hơi đậm vị & ít rau — tối nay thêm 1 bát canh rau xanh và giảm nhẹ tinh bột là vừa đẹp nhịp!',
    },
  ];

  // Realistic 14-day weight log (morning fasted trend + 2 evening reference points)
  const weight_logs: WeightLog[] = [
    {
      id: 'w-seed-1',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-13),
      weight_kg: 47.5,
      is_morning_fasted: true,
      note: 'Sáng sớm sau khi ngủ dậy',
      created_at: `${getOffsetDateISO(-13)}T06:45:00.000Z`,
    },
    {
      id: 'w-seed-2',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-11),
      weight_kg: 47.3,
      is_morning_fasted: true,
      note: null,
      created_at: `${getOffsetDateISO(-11)}T06:50:00.000Z`,
    },
    {
      id: 'w-seed-3',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-9),
      weight_kg: 47.9,
      is_morning_fasted: false,
      note: 'Cân sau bữa tối (tham khảo)',
      created_at: `${getOffsetDateISO(-9)}T20:15:00.000Z`,
    },
    {
      id: 'w-seed-4',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-8),
      weight_kg: 47.1,
      is_morning_fasted: true,
      note: 'Nhẹ bụng, ngủ đủ giấc',
      created_at: `${getOffsetDateISO(-8)}T06:40:00.000Z`,
    },
    {
      id: 'w-seed-5',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-6),
      weight_kg: 47.0,
      is_morning_fasted: true,
      note: null,
      created_at: `${getOffsetDateISO(-6)}T06:55:00.000Z`,
    },
    {
      id: 'w-seed-6',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-4),
      weight_kg: 47.5,
      is_morning_fasted: false,
      note: 'Cân buổi chiều tại văn phòng',
      created_at: `${getOffsetDateISO(-4)}T16:20:00.000Z`,
    },
    {
      id: 'w-seed-7',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-3),
      weight_kg: 46.8,
      is_morning_fasted: true,
      note: 'Ổn định đúng nhịp tuần này',
      created_at: `${getOffsetDateISO(-3)}T06:45:00.000Z`,
    },
    {
      id: 'w-seed-8',
      user_id: DEMO_USER_ID,
      logged_date: getOffsetDateISO(-1),
      weight_kg: 46.7,
      is_morning_fasted: true,
      note: 'Sáng sớm sau khi ngủ dậy',
      created_at: `${getOffsetDateISO(-1)}T06:42:00.000Z`,
    },
  ];

  // Ensure target date is always ~46 days in the future if current date is past 2027-02-06,
  // otherwise use PRD's exact Tết 2027 date (2027-02-06).
  const tet2027 = '2027-02-06';
  const targetDate = today < tet2027 ? tet2027 : getOffsetDateISO(46);

  return {
    profiles: [
      {
        id: DEMO_USER_ID,
        display_name: 'Minh Anh',
        locale,
        region_code: 'VN',
        biological_sex: 'unspecified',
        fist_width_mm: 78.5,
        fist_length_mm: 92.0,
        calibrated_via: 'VND_10000',
        calibrated_at: `${getOffsetDateISO(-18)}T08:15:00.000Z`,
        default_scale_ref: 'USER_FIST',
        height_cm: 158,
        birth_year: 1997,
        activity_level: 'light',
        base_water_ml: 1800,
        work_start_hour: 9,
        work_end_hour: 17,
        reminder_interval_min: 90,
        created_at: nowIso,
      },
    ],
    countdown_goals: [
      {
        id: 'goal-seed-tet-2027',
        user_id: DEMO_USER_ID,
        title: 'Đón Tết 2027',
        goal_type: 'weight_loss',
        start_date: startDate,
        target_date: targetDate,
        start_weight_kg: 47.5,
        target_weight_kg: 45.0,
        daily_kcal_target: 1450,
        daily_protein_g: 95,
        daily_carbs_g: 150,
        daily_fat_g: 48,
        daily_fiber_g: 25,
        is_active: true,
        created_at: nowIso,
      },
    ],
    weight_logs,
    meals,
    meal_items,
    hydration_logs,
    daily_summaries,
    client_meta: {
      auth_mode: 'unauthenticated',
      mock_auth_email: null,
      mock_auth_provider: null,
      onboarding_completed: false,
      hydration_reminders_enabled: true,
      work_end_minute: 30,
      seed_version: SEED_VERSION,
      hydration_presets_ml: [100, 250, 500],
      hot_day_dates: [],
      hydration_challenge_type: 'hydration_streak',
      hydration_challenge_checkins: [],
    },
  };
}

/**
 * Generates realistic historical daily nutrition totals relative to the user's
 * actual active goal targets (4-5 calm sage green days within ±8%, plus 1
 * flexible warm amber day such as Saturday slightly above +8%).
 */
export function scaleDemoHistoricalSummary(
  summary: DailySummary,
  goal: Pick<
    CountdownGoal,
    'daily_kcal_target' | 'daily_protein_g' | 'daily_carbs_g' | 'daily_fat_g' | 'daily_fiber_g'
  >,
  dayOffset: number
): DailySummary {
  const targetKcal = Math.max(800, goal.daily_kcal_target || 1450);
  const targetProtein = Math.max(40, goal.daily_protein_g ?? 95);
  const targetCarbs = Math.max(60, goal.daily_carbs_g ?? 150);
  const targetFat = Math.max(25, goal.daily_fat_g ?? 48);
  const targetFiber = Math.max(15, goal.daily_fiber_g ?? 25);

  const d = new Date(`${summary.summary_date}T00:00:00`);
  const dow = d.getDay(); // 0=Sun, 6=Sat

  // Make Saturday the flexible amber day (+13% above target); if today is Saturday, use Sunday
  const todayDow = new Date().getDay();
  const isFlexDay = todayDow === 6 ? dow === 0 : dow === 6;

  // Deterministic calm ratios within ±8% for regular days
  const calmKcalRatios: Record<number, number> = {
    [-6]: 0.96,
    [-5]: 0.99,
    [-4]: 1.03,
    [-3]: 0.94,
    [-2]: 1.04,
    [-1]: 0.98,
  };
  const calmProteinRatios: Record<number, number> = {
    [-6]: 0.93,
    [-5]: 1.02,
    [-4]: 0.96,
    [-3]: 1.05,
    [-2]: 0.97,
    [-1]: 1.0,
  };
  const calmFiberRatios: Record<number, number> = {
    [-6]: 0.92,
    [-5]: 1.04,
    [-4]: 0.96,
    [-3]: 1.12,
    [-2]: 0.96,
    [-1]: 1.02,
  };

  const kcalRatio = isFlexDay ? 1.13 : (calmKcalRatios[dayOffset] ?? 0.98);
  const proteinRatio = isFlexDay ? 0.87 : (calmProteinRatios[dayOffset] ?? 0.98);
  const carbsRatio = isFlexDay ? 1.18 : kcalRatio;
  const fatRatio = isFlexDay ? 1.16 : kcalRatio;
  const fiberRatio = isFlexDay ? 0.78 : (calmFiberRatios[dayOffset] ?? 0.98);

  return {
    ...summary,
    total_kcal: Math.round((targetKcal * kcalRatio) / 5) * 5,
    protein_g: Math.round(targetProtein * proteinRatio),
    carbs_g: Math.round(targetCarbs * carbsRatio),
    fat_g: Math.round(targetFat * fatRatio),
    fiber_g: Math.round(targetFiber * fiberRatio),
  };
}
