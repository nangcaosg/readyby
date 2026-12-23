import React, { useState } from 'react';
import { Scale, Sunrise, X } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { getLatestMorningWeight } from '../../services/nutritionEngine';

interface WeightLogModalProps {
  open: boolean;
  onClose: () => void;
}

export const WeightLogModal: React.FC<WeightLogModalProps> = ({ open, onClose }) => {
  const { weightLogs, activeGoal, todayISO, addWeightLog, t } = useReadyBy();
  const latestWeight = getLatestMorningWeight(
    weightLogs,
    activeGoal.start_weight_kg ?? 47.0
  );

  const [weightKg, setWeightKg] = useState<string>(latestWeight.toFixed(1));
  const [loggedDate, setLoggedDate] = useState<string>(todayISO);
  const [isMorningFasted, setIsMorningFasted] = useState<boolean>(true);
  const [note, setNote] = useState<string>('');

  React.useEffect(() => {
    if (open) {
      setWeightKg(latestWeight.toFixed(1));
      setLoggedDate(todayISO);
      setIsMorningFasted(true);
      setNote('');
    }
  }, [latestWeight, open, todayISO]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(weightKg);
    if (Number.isNaN(numeric) || numeric < 25 || numeric > 250) return;
    addWeightLog({
      weight_kg: numeric,
      logged_date: loggedDate,
      is_morning_fasted: isMorningFasted,
      note,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.insights.weightModalTitle}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E2421]/40 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div className="animate-fade-up w-full max-w-[420px] rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] p-5 pb-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4F0] text-[#2F7D63]">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-[#1E2421]">
              {t.insights.weightModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5F6B66] border border-[#ECEAE3] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#5F6B66]">
                {t.insights.weightInputLabel}
              </label>
              <input
                id="weight-input-kg"
                type="number"
                step="0.1"
                min={25}
                max={250}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2.5 text-lg font-bold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#5F6B66]">
                {t.insights.dateInputLabel}
              </label>
              <input
                type="date"
                value={loggedDate}
                onChange={(e) => setLoggedDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFDCD2] bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:outline-none"
              />
            </div>
          </div>

          {/* Morning Fasted Toggle (default ON) */}
          <button
            id="weight-fasted-toggle"
            type="button"
            onClick={() => setIsMorningFasted((v) => !v)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
              isMorningFasted
                ? 'border-[#2F7D63]/40 bg-[#EAF4F0]/75'
                : 'border-[#E5A13B]/40 bg-[#FDF5E6]/75'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Sunrise
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  isMorningFasted ? 'text-[#2F7D63]' : 'text-[#B7791F]'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-[#1E2421]">
                  {t.insights.fastedToggleTitle}
                </div>
                <div className="mt-0.5 text-[11px] text-[#5F6B66]">
                  {t.insights.fastedToggleSub}
                </div>
              </div>
            </div>
            <div
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                isMorningFasted ? 'bg-[#2F7D63]' : 'bg-[#D6D2C7]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  isMorningFasted ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          <div>
            <label className="text-xs font-semibold text-[#5F6B66]">
              {t.insights.noteInputLabel}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.insights.notePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2.5 text-sm text-[#1E2421] placeholder:text-[#8E9893] focus:border-[#2F7D63] focus:outline-none"
            />
          </div>

          <button
            id="weight-save-btn"
            type="submit"
            className="w-full rounded-2xl bg-[#2F7D63] py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#225E4A] cursor-pointer"
          >
            {t.common.save}
          </button>
        </form>
      </div>
    </div>
  );
};
