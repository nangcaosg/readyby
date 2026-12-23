import React, { useState } from 'react';
import { useReadyBy } from '../../context/ReadyByContext';
import type { MealType } from '../../types/database';
import { BmiIndicatorCard } from '../shared/BmiIndicatorCard';
import { CalorieMacroCard } from './CalorieMacroCard';
import { EventCountdownCard } from './EventCountdownCard';
import { MealsList } from './MealsList';
import { QuickAddDrawer } from './QuickAddDrawer';
import { SmartHydrationCard } from './SmartHydrationCard';
import { SmartRebalanceStrip } from './SmartRebalanceStrip';
import { SmartSuggestionsCard } from './SmartSuggestionsCard';

export const HomeDashboard: React.FC = () => {
  const { profile, locale, t } = useReadyBy();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMealType, setQuickAddMealType] = useState<MealType>('dinner');

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t.dashboard.greetingMorning
      : hour < 18
        ? t.dashboard.greetingAfternoon
        : t.dashboard.greetingEvening;

  const todayDisplay = new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Subtle Personal Greeting */}
      <div className="flex items-baseline justify-between px-0.5">
        <p className="text-sm font-semibold text-[#1E2421]">
          {greeting}, {profile.display_name || 'Minh Anh'}
        </p>
        <span className="text-xs font-medium capitalize text-[#7C8782]">
          {todayDisplay}
        </span>
      </div>

      {/* 1. Event Countdown Timeline + Compact Live BMI */}
      <div className="space-y-2.5">
        <EventCountdownCard />
        <BmiIndicatorCard variant="compact" />
      </div>

      {/* 2. Calorie Ring + 4 Macro Progress Bars */}
      <CalorieMacroCard />

      {/* 3. Meal-Linked Smart Hydration Widget */}
      <SmartHydrationCard />

      {/* 4. Calm Smart Rebalance Strip & Contextual Smart Add-ons */}
      <SmartRebalanceStrip />
      <SmartSuggestionsCard />

      {/* 5. Today's Meals Log */}
      <MealsList
        onOpenQuickAdd={(mealType) => {
          setQuickAddMealType(mealType);
          setQuickAddOpen(true);
        }}
      />

      {/* Quick Add Text / Voice Bottom Sheet */}
      <QuickAddDrawer
        open={quickAddOpen}
        defaultMealType={quickAddMealType}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  );
};
