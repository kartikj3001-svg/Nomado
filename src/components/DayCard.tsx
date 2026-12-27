import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BedDouble,
  Car,
  ChevronDown,
  Lightbulb,
  MapPin,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Sunset,
  Utensils,
  X,
} from 'lucide-react';
import type { ActivitySlot, DayPlan } from '../types';
import { formatInr, getDayTheme, getDayTotalEstimate } from '../data/tripConfig';

interface DayCardProps {
  day: DayPlan;
  totalDays: number;
  stayHint?: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isRegenerating: boolean;
  onRegenerateDay: (dayNumber: number, customInstruction?: string) => void;
  error?: string | null;
  isDark?: boolean;
  reduceMotion?: boolean;
}

function SlotCard({
  label,
  Icon,
  slot,
  accentText,
}: {
  label: string;
  Icon: typeof Sun;
  slot: ActivitySlot;
  accentText: string;
}) {
  return (
    <div className="rounded-xl bg-[#EDE3D2]/60 dark:bg-[#1F373A]/75 border border-[#1F2A2E]/10 p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#F6F0E4] border border-[#1F2A2E]/10 flex items-center justify-center shrink-0">
            <Icon className={`w-4 h-4 ${accentText}`} />
          </span>
          <div className="min-w-0">
            <span className={`text-xs font-bold block ${accentText}`}>{label}</span>
            <span className="text-[11px] text-[#1F2A2E]/65 block truncate">{slot.timeWindow}</span>
          </div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-[#C4653F] tabular-nums whitespace-nowrap pt-0.5">
          {slot.estimatedCostInr > 0 ? `Est. ${formatInr(slot.estimatedCostInr)}` : 'Est. Free'}
        </span>
      </div>

      <h4 className="font-display text-base font-bold text-[#1F2A2E] leading-snug">
        {slot.title}
      </h4>
      <p className="text-xs sm:text-sm text-[#1F2A2E]/78 leading-relaxed">
        {slot.description}
      </p>
      <div className="pt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1F2A2E]/68">
        <MapPin className="w-3 h-3 shrink-0 text-[#14575C]" />
        <span>{slot.neighborhood}</span>
      </div>
    </div>
  );
}

export function DayCard({
  day,
  totalDays,
  stayHint,
  isExpanded,
  onToggleExpand,
  isRegenerating,
  onRegenerateDay,
  error,
  isDark = false,
  reduceMotion = false,
}: DayCardProps) {
  const theme = getDayTheme(day.day);
  const dayTotal = getDayTotalEstimate(day);
  const [showCustomBox, setShowCustomBox] = useState(false);
  const [customNote, setCustomNote] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRegenerateDay(day.day, customNote.trim() || undefined);
    setShowCustomBox(false);
    setCustomNote('');
  };

  const badgeBg = isDark
    ? day.day % 2 === 0
      ? '#D9825F'
      : '#4FA3A5'
    : theme.accentHex;
  const badgeText = isDark ? '#0F1C1E' : '#F6F0E4';
  const stayLabel =
    day.day < totalDays
      ? stayHint || 'Overnight stay at destination'
      : 'Check out & head home';

  return (
    <motion.div
      id={`day-card-${day.day}`}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.34 }}
      className="relative scroll-mt-28 grid grid-cols-[32px_1fr] sm:grid-cols-[48px_1fr] gap-3 sm:gap-5"
    >
      {/* Timeline Node (continuous scroll-drawn SVG rail sits behind in parent) */}
      <div className="flex flex-col items-center pt-5 relative z-10">
        <div
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display text-xs sm:text-sm font-extrabold shrink-0 shadow-md ring-4 ring-[#EDE3D2] dark:ring-[#0F1C1E]"
          style={{ backgroundColor: badgeBg, color: badgeText }}
        >
          {day.day}
        </div>
      </div>

      {/* Expandable 3D Map-Fold Day Card */}
      <div className="pb-6">
        <article className="card-surface rounded-2xl overflow-hidden bg-[#F6F0E4]">
          <header className={`${theme.headerBg} px-5 py-4 sm:px-6 sm:py-5 border-b border-[#1F2A2E]/10`}>
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={isExpanded}
                className="text-left flex-1 min-w-0 group cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                  <span className={theme.textAccent}>Day {day.day}</span>
                  <span aria-hidden="true" className="text-[#1F2A2E]/30">·</span>
                  <span className="text-[#1F2A2E]/80 tabular-nums">
                    Est. {formatInr(dayTotal)} total
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1F2A2E] leading-snug mt-1 group-hover:text-[#14575C] transition-colors">
                  {day.title}
                </h3>
                <p className="text-sm text-[#1F2A2E]/74 leading-snug mt-1">
                  {day.summary}
                </p>
              </button>

              <button
                type="button"
                onClick={onToggleExpand}
                aria-label={isExpanded ? `Collapse Day ${day.day}` : `Expand Day ${day.day}`}
                className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] border border-[#1F2A2E]/14 text-[#1F2A2E] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronDown
                  className={`w-5 h-5 transition-transform duration-300 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isRegenerating}
                onClick={() => onRegenerateDay(day.day)}
                className="press-btn min-h-[38px] px-3.5 rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#14575C] ${isRegenerating ? 'animate-spin' : ''}`} />
                <span>{isRegenerating ? `Changing Day ${day.day}...` : 'Change this day'}</span>
              </button>

              <button
                type="button"
                disabled={isRegenerating}
                onClick={() => setShowCustomBox((prev) => !prev)}
                className="press-btn min-h-[38px] px-3 rounded-xl text-xs font-semibold text-[#1F2A2E]/76 hover:text-[#1F2A2E] hover:bg-[#F6F0E4]/65 dark:hover:bg-[#172A2D]/75 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showCustomBox ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>With a preference</span>
                  </>
                )}
              </button>

              {!isExpanded && (
                <button
                  type="button"
                  onClick={onToggleExpand}
                  className="ml-auto text-xs font-semibold text-[#14575C] hover:underline min-h-[34px] px-2 cursor-pointer whitespace-nowrap"
                >
                  Unfold day
                </button>
              )}
            </div>

            {showCustomBox && (
              <form onSubmit={handleCustomSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g. More quiet spots, slower pace, street food..."
                  autoFocus
                  className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#F6F0E4] border border-[#1F2A2E]/18 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-sm focus:outline-none focus:border-[#14575C]"
                />
                <button
                  type="submit"
                  disabled={isRegenerating}
                  className="press-btn min-h-[40px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Regenerate Day {day.day}
                </button>
              </form>
            )}
          </header>

          {!isExpanded && (
            <div className="px-5 py-3 sm:px-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1F2A2E]/75 bg-[#F6F0E4]">
              <span>
                <strong className={theme.textAccent}>AM:</strong> {day.morning.title}
              </span>
              <span>
                <strong className={theme.textAccent}>PM:</strong> {day.afternoon.title}
              </span>
              <span>
                <strong className={theme.textAccent}>Eve:</strong> {day.evening.title}
              </span>
            </div>
          )}

          {isRegenerating && (
            <div className="bg-[#DFEAE8] px-5 py-2.5 border-b border-[#14575C]/15 flex items-center gap-2.5 text-sm font-medium text-[#1F2A2E]">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-[#14575C]" />
              <span>Finding a fresh plan for Day {day.day}...</span>
            </div>
          )}

          {error && !isRegenerating && (
            <div role="alert" className="bg-[#EFE0D5] px-5 py-2.5 border-b border-[#C4653F]/25 text-sm text-[#1F2A2E] font-medium">
              {error}
            </div>
          )}

          {/* 3D Travel-Map Unfold Body */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                key="body"
                className="overflow-hidden map-fold-body"
                initial={
                  reduceMotion
                    ? { height: 'auto', opacity: 1 }
                    : { height: 0, opacity: 0, rotateX: -24 }
                }
                animate={{ height: 'auto', opacity: 1, rotateX: 0 }}
                exit={
                  reduceMotion
                    ? { height: 0, opacity: 0 }
                    : { height: 0, opacity: 0, rotateX: -18 }
                }
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              >
                <div
                  className={`p-5 sm:p-6 bg-[#F6F0E4] space-y-5 transition-opacity duration-200 ${
                    isRegenerating ? 'opacity-45 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  {/* Fold crease */}
                  <div className="h-px w-full border-t border-dashed border-[#14575C]/22" aria-hidden="true" />

                  {/* Morning / Afternoon / Evening 3-part split */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <SlotCard label="Morning" Icon={Sun} slot={day.morning} accentText={theme.textAccent} />
                    <SlotCard label="Afternoon" Icon={Sunset} slot={day.afternoon} accentText={theme.textAccent} />
                    <SlotCard label="Evening" Icon={Moon} slot={day.evening} accentText={theme.textAccent} />
                  </div>

                  {/* Food Suggestions */}
                  <div className="pt-4 border-t border-dashed border-[#1F2A2E]/16">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#C4653F]/12 text-[#C4653F] flex items-center justify-center shrink-0">
                          <Utensils className="w-4 h-4" />
                        </span>
                        <h4 className="font-display text-base font-bold text-[#1F2A2E]">
                          Food suggestions
                        </h4>
                      </div>
                      <span className="text-xs font-medium text-[#1F2A2E]/68 tabular-nums">
                        Est. {formatInr(day.estimatedFoodCostInr)} total
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {day.foodSuggestions.map((food, idx) => (
                        <div
                          key={`${food.meal}-${idx}`}
                          className="rounded-xl bg-[#EDE3D2]/55 dark:bg-[#1F373A]/65 border border-[#1F2A2E]/10 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-[#1F2A2E] leading-snug">
                              <span className="text-[#C4653F] font-semibold">{food.meal}:</span>{' '}
                              {food.dishAndPlace}
                            </div>
                            <p className="text-[11px] sm:text-xs text-[#1F2A2E]/72 leading-relaxed mt-0.5">
                              {food.note}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-[#14575C] tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                            Est. {formatInr(food.estimatedCostInr)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stay, Travel & Day Tip row with clear icons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#1F2A2E]/10 text-xs">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EDE3D2]/45 dark:bg-[#1F373A]/55">
                      <Car className="w-4 h-4 mt-0.5 text-[#14575C] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F2A2E] block">Travel</span>
                        <span className="text-[#1F2A2E]/72 leading-relaxed block">{day.localTransportNote}</span>
                        <span className="font-semibold text-[#14575C] tabular-nums block mt-0.5">
                          Est. {formatInr(day.localTransportCostInr)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EDE3D2]/45 dark:bg-[#1F373A]/55">
                      <BedDouble className="w-4 h-4 mt-0.5 text-[#4E6E5D] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F2A2E] block">Stay</span>
                        <span className="text-[#1F2A2E]/72 leading-relaxed block">{stayLabel}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EDE3D2]/45 dark:bg-[#1F373A]/55">
                      <Lightbulb className="w-4 h-4 mt-0.5 text-[#C4653F] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F2A2E] block">Local tip</span>
                        <span className="text-[#1F2A2E]/72 leading-relaxed block">{day.dayTip}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </article>
      </div>
    </motion.div>
  );
}
