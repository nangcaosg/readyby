import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Check, Lock, Sparkles, X } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import {
  computeRewardsOverview,
  type RewardAccent,
  type RewardBadgeState,
} from '../../services/rewardsEngine';
import { formatDisplayDate } from '../../utils/formatters';
import { RewardTokenSvg } from './RewardTokenSvg';

const UNLOCKED_CARD_STYLES: Record<RewardAccent, string> = {
  sage: 'border-[#2F7D63]/28 bg-gradient-to-br from-white via-white to-[#EEF7F3]',
  sky: 'border-[#3B9AE1]/28 bg-gradient-to-br from-white via-white to-[#EEF7FE]',
  amber: 'border-[#E5A13B]/32 bg-gradient-to-br from-white via-white to-[#FDF6E8]',
};

const PROGRESS_BAR_FILL: Record<RewardAccent, string> = {
  sage: 'bg-[#2F7D63]',
  sky: 'bg-[#3B9AE1]',
  amber: 'bg-[#E5A13B]',
};

export const RewardsCollectionCard: React.FC = () => {
  const {
    profile,
    activeGoal,
    db,
    last7Summaries,
    weightLogs,
    todayISO,
    locale,
    t,
  } = useReadyBy();

  const [selectedBadge, setSelectedBadge] = useState<RewardBadgeState | null>(null);

  const overview = useMemo(
    () =>
      computeRewardsOverview({
        profile,
        activeGoal,
        allGoals: db.countdown_goals,
        last7Summaries,
        allSummaries: db.daily_summaries,
        meals: db.meals,
        hydrationLogs: db.hydration_logs,
        weightLogs,
        todayISO,
      }),
    [
      activeGoal,
      db.countdown_goals,
      db.daily_summaries,
      db.hydration_logs,
      db.meals,
      last7Summaries,
      profile,
      todayISO,
      weightLogs,
    ]
  );

  const selectedMeta = selectedBadge ? t.rewards.tokens[selectedBadge.id] : null;

  return (
    <>
      <section
        id="insights-rewards-card"
        aria-label={t.rewards.sectionTitle}
        className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)] space-y-3.5"
      >
        {/* Compact Summary Header */}
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E2421]">
                <Award className="h-4 w-4 shrink-0 text-[#2F7D63]" />
                <span>{t.rewards.sectionTitle}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#5F6B66]">
                {t.rewards.sectionSubtitle}
              </p>
            </div>

            <span
              id="rewards-unlocked-summary"
              className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF4F0] border border-[#2F7D63]/18 px-2.5 py-1 text-[10.5px] font-bold text-[#225E4A] tabular-nums"
            >
              {t.rewards.unlockedSummary(overview.unlockedCount, overview.totalCount)}
            </span>
          </div>

          {/* Subtle "Next up / Sắp đạt" Highlight Pill */}
          {overview.nextUp ? (
            <button
              id="rewards-next-up-pill"
              type="button"
              onClick={() => setSelectedBadge(overview.nextUp)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#3B9AE1]/22 bg-[#F2F9FE] px-3 py-2 text-left transition-colors hover:bg-[#E8F4FD] cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#3B9AE1]" />
                <span className="truncate text-xs font-semibold text-[#1E2421]">
                  <span className="text-[#237BC0]">{t.rewards.nextUpPrefix}:</span>{' '}
                  {t.rewards.tokens[overview.nextUp.id].shortTitle}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#1D6FA8] shadow-2xs tabular-nums">
                {overview.nextUp.current}/{overview.nextUp.target}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-[#2F7D63]/20 bg-[#EAF4F0] px-3 py-2 text-xs font-semibold text-[#225E4A]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2F7D63]" />
              <span>{t.rewards.allUnlockedPill}</span>
            </div>
          )}
        </div>

        {/* 8 Collectible Tokens Grid (2 cols mobile, 4 cols desktop) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {overview.badges.map((badge) => {
            const copy = t.rewards.tokens[badge.id];
            return (
              <button
                key={badge.id}
                id={`reward-token-${badge.id}`}
                type="button"
                onClick={() => setSelectedBadge(badge)}
                className={`group relative flex flex-col items-center rounded-2xl border p-3 text-center transition-all hover:shadow-xs active:scale-[0.98] cursor-pointer ${
                  badge.unlocked
                    ? UNLOCKED_CARD_STYLES[badge.accent]
                    : 'border-[#ECEAE3] bg-[#FAF9F6]/85 hover:bg-[#FAF9F6]'
                }`}
              >
                {/* Top-right status micro-badge */}
                <span
                  className={`absolute right-2 top-2 flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                    badge.unlocked
                      ? 'bg-[#2F7D63] text-white shadow-2xs'
                      : 'bg-[#ECEAE3] text-[#8E9893]'
                  }`}
                >
                  {badge.unlocked ? (
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  ) : (
                    <Lock className="h-2.5 w-2.5" />
                  )}
                </span>

                <RewardTokenSvg
                  id={badge.id}
                  accent={badge.accent}
                  unlocked={badge.unlocked}
                  size="sm"
                />

                <div
                  className={`mt-2 line-clamp-2 min-h-[30px] text-[11.5px] font-bold leading-snug ${
                    badge.unlocked ? 'text-[#1E2421]' : 'text-[#5F6B66]'
                  }`}
                >
                  {copy.title}
                </div>

                {badge.unlocked ? (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#2F7D63]/15 px-2 py-0.5 text-[10px] font-semibold text-[#225E4A] tabular-nums">
                    <span>
                      {badge.unlockedAt
                        ? formatDisplayDate(badge.unlockedAt, locale)
                        : t.rewards.unlockedLabel}
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 w-full space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7E4DC]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          badge.current > 0 ? PROGRESS_BAR_FILL[badge.accent] : 'bg-transparent'
                        }`}
                        style={{
                          width: `${badge.current > 0 ? Math.max(10, badge.progressPct) : 0}%`,
                        }}
                      />
                    </div>
                    <div className="text-[10px] font-bold text-[#6C7772] tabular-nums">
                      {badge.current}/{badge.target}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <p className="text-center text-[10.5px] font-medium text-[#7C8782]">
          {t.rewards.tapHint}
        </p>
      </section>

      {/* Tap-to-View Token Detail Modal (portaled to document.body so it always centers in viewport above nav/FAB) */}
      {selectedBadge &&
        selectedMeta &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="reward-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selectedMeta.title}
            onClick={() => setSelectedBadge(null)}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#1E2421]/45 backdrop-blur-[2px] sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-fade-up max-h-[88dvh] w-full max-w-[420px] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    selectedBadge.unlocked
                      ? 'bg-[#EAF4F0] text-[#225E4A]'
                      : 'bg-[#EFECE4] text-[#5F6B66]'
                  }`}
                >
                  {selectedBadge.unlocked ? (
                    <>
                      <Check className="h-3 w-3 stroke-[2.5]" />
                      {t.rewards.unlockedLabel}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      {t.rewards.lockedLabel}
                    </>
                  )}
                </span>

                <button
                  id="close-reward-detail-btn"
                  type="button"
                  onClick={() => setSelectedBadge(null)}
                  aria-label={t.common.close}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEAE3] bg-white text-[#5F6B66] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col items-center text-center">
                <RewardTokenSvg
                  id={selectedBadge.id}
                  accent={selectedBadge.accent}
                  unlocked={selectedBadge.unlocked}
                  size="lg"
                />
                <h3 className="mt-3 text-lg font-bold text-[#1E2421]">{selectedMeta.title}</h3>
                <p className="mt-1 text-xs text-[#5F6B66] leading-relaxed">
                  {selectedMeta.subtitle}
                </p>
                {selectedBadge.unlocked && selectedBadge.unlockedAt && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white border border-[#2F7D63]/20 px-3 py-1 text-[11px] font-semibold text-[#225E4A] tabular-nums">
                    {t.rewards.unlockedOn(formatDisplayDate(selectedBadge.unlockedAt, locale))}
                  </span>
                )}
              </div>

              {/* Progress Card */}
              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#5F6B66]">{t.rewards.progressLabel}</span>
                  <span className="font-bold text-[#1E2421] tabular-nums">
                    {selectedBadge.current} / {selectedBadge.target} {selectedMeta.unit}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECEAE3]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      selectedBadge.unlocked || selectedBadge.current > 0
                        ? PROGRESS_BAR_FILL[selectedBadge.accent]
                        : 'bg-transparent'
                    }`}
                    style={{
                      width: `${
                        selectedBadge.unlocked
                          ? 100
                          : selectedBadge.current > 0
                            ? Math.max(8, selectedBadge.progressPct)
                            : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* How to Earn */}
              <div className="rounded-2xl border border-[#2F7D63]/18 bg-[#EAF4F0]/55 p-3.5 space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#225E4A]">
                  {t.rewards.howToEarnLabel}
                </div>
                <p className="text-xs leading-relaxed text-[#2D3A34]">{selectedMeta.howToEarn}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBadge(null)}
                className="w-full rounded-2xl bg-[#2F7D63] py-3 text-sm font-semibold text-white hover:bg-[#225E4A] cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
