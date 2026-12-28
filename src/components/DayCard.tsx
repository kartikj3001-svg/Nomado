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
import { formatDayDate } from '../lib/dates';

interface DayCardProps {
  day: DayPlan;
  totalDays: number;
  startDate?: string;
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
    <div className="rounded-xl bg-[#EFE4CF]/65 dark:bg-[#243029]/80 border border-[#1E2A24]/10 p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#F6EFE0] border border-[#1E2A24]/10 flex items-center justify-center shrink-0">
            <Icon className={`w-4 h-4 ${accentText}`} />
          </span>
          <div className="min-w-0">
            <span className={`text-xs font-bold block ${accentText}`}>{label}</span>
            <span className="text-[11px] text-[#1E2A24]/65 block truncate">{slot.timeWindow}</span>
          </div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-[#5A1E24] tabular-nums whitespace-nowrap pt-0.5">
          {slot.estimatedCostInr > 0 ? `Est. ${formatInr(slot.estimatedCostInr)}` : 'Free'}
        </span>
      </div>

      <h4 className="font-display text-lg text-[#1E2A24] leading-snug">
        {slot.title}
      </h4>
      <p className="text-xs sm:text-sm text-[#1E2A24]/78 leading-relaxed">
        {slot.description}
      </p>
      <div className="pt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1E2A24]/68">
        <MapPin className="w-3 h-3 shrink-0 text-[#5A1E24]" />
        <span>{slot.neighborhood}</span>
      </div>
    </div>
  );
}

export function DayCard({
  day,
  totalDays,
  startDate,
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
  const dateLabel = formatDayDate(startDate, day.day);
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
      ? '#D67A82'
      : '#E3A21A'
    : theme.accentHex;
  const badgeText = isDark ? '#121815' : '#EFE4CF';
  const stayLabel =
    day.day < totalDays
      ? stayHint || 'Overnight stay'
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
      {/* Timeline Node */}
      <div className="flex flex-col items-center pt-5 relative z-10">
        <div
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display text-xs sm:text-sm shrink-0 shadow-md ring-4 ring-[#EFE4CF] dark:ring-[#121815]"
          style={{ backgroundColor: badgeBg, color: badgeText }}
        >
          {day.day}
        </div>
      </div>

      {/* Expandable 3D Map-Fold Day Card */}
      <div className="pb-6">
        <article className="card-surface rounded-2xl overflow-hidden bg-[#F6EFE0]">
          <header className={`${theme.headerBg} px-5 py-4 sm:px-6 sm:py-5 border-b border-[#1E2A24]/10`}>
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={isExpanded}
                className="text-left flex-1 min-w-0 group cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                  <span className={theme.textAccent}>
                    Day {day.day}
                    {dateLabel ? ` · ${dateLabel}` : ''}
                  </span>
                  <span aria-hidden="true" className="text-[#1E2A24]/30">·</span>
                  <span className="text-[#1E2A24]/80 tabular-nums">
                    Est. {formatInr(dayTotal)}
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl text-[#1E2A24] leading-snug mt-1 group-hover:text-[#5A1E24] transition-colors">
                  {day.title}
                </h3>
                <p className="text-sm text-[#1E2A24]/74 leading-snug mt-1">
                  {day.summary}
                </p>
              </button>

              <button
                type="button"
                onClick={onToggleExpand}
                aria-label={isExpanded ? `Collapse Day ${day.day}` : `Expand Day ${day.day}`}
                className="press-btn min-h-[40px] min-w-[40px] rounded-full bg-[#F6EFE0] hover:bg-[#EFE4CF] border border-[#1E2A24]/14 text-[#1E2A24] flex items-center justify-center shrink-0 cursor-pointer"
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
                className="press-btn min-h-[38px] px-4 rounded-full bg-[#F6EFE0] hover:bg-[#EFE4CF] border border-[#1E2A24]/16 text-[#1E2A24] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#5A1E24] ${isRegenerating ? 'animate-spin' : ''}`} />
                <span>{isRegenerating ? `Changing Day ${day.day}...` : 'Change this day'}</span>
              </button>

              <button
                type="button"
                disabled={isRegenerating}
                onClick={() => setShowCustomBox((prev) => !prev)}
                className="press-btn min-h-[38px] px-3 rounded-full text-xs font-semibold text-[#1E2A24]/76 hover:text-[#1E2A24] hover:bg-[#F6EFE0]/65 dark:hover:bg-[#1A231E]/75 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showCustomBox ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Add note</span>
                  </>
                )}
              </button>

              {!isExpanded && (
                <button
                  type="button"
                  onClick={onToggleExpand}
                  className="ml-auto text-xs font-semibold text-[#5A1E24] hover:underline min-h-[34px] px-2 cursor-pointer whitespace-nowrap"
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
                  placeholder="e.g. More quiet spots, street food..."
                  autoFocus
                  className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#F6EFE0] border border-[#1E2A24]/18 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm focus:outline-none focus:border-[#5A1E24]"
                />
                <button
                  type="submit"
                  disabled={isRegenerating}
                  className="press-btn min-h-[40px] px-4 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Update Day {day.day}
                </button>
              </form>
            )}
          </header>

          {!isExpanded && (
            <div className="px-5 py-3 sm:px-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1E2A24]/75 bg-[#F6EFE0]">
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
            <div className="bg-[#A8B89A]/45 px-5 py-2.5 border-b border-[#5A1E24]/15 flex items-center gap-2.5 text-sm font-medium text-[#1E2A24]">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-[#5A1E24]" />
              <span>Finding a fresh plan for Day {day.day}...</span>
            </div>
          )}

          {error && !isRegenerating && (
            <div role="alert" className="bg-[#EFE0DC] px-5 py-2.5 border-b border-[#5A1E24]/25 text-sm text-[#1E2A24] font-medium">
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
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                <div
                  className={`p-5 sm:p-6 bg-[#F6EFE0] space-y-5 transition-opacity duration-200 ${
                    isRegenerating ? 'opacity-45 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  <div className="h-px w-full border-t border-dashed border-[#5A1E24]/22" aria-hidden="true" />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <SlotCard label="Morning" Icon={Sun} slot={day.morning} accentText={theme.textAccent} />
                    <SlotCard label="Afternoon" Icon={Sunset} slot={day.afternoon} accentText={theme.textAccent} />
                    <SlotCard label="Evening" Icon={Moon} slot={day.evening} accentText={theme.textAccent} />
                  </div>

                  {/* Food Suggestions */}
                  <div className="pt-4 border-t border-dashed border-[#1E2A24]/16">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#E3A21A]/18 text-[#8F6309] flex items-center justify-center shrink-0">
                          <Utensils className="w-4 h-4" />
                        </span>
                        <h4 className="font-display text-lg text-[#1E2A24]">
                          Food
                        </h4>
                      </div>
                      <span className="text-xs font-medium text-[#1E2A24]/68 tabular-nums">
                        Est. {formatInr(day.estimatedFoodCostInr)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {day.foodSuggestions.map((food, idx) => (
                        <div
                          key={`${food.meal}-${idx}`}
                          className="rounded-xl bg-[#EFE4CF]/60 dark:bg-[#243029]/70 border border-[#1E2A24]/10 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-[#1E2A24] leading-snug">
                              <span className="text-[#5A1E24] font-semibold">{food.meal}:</span>{' '}
                              {food.dishAndPlace}
                            </div>
                            <p className="text-[11px] sm:text-xs text-[#1E2A24]/72 leading-relaxed mt-0.5">
                              {food.note}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-[#8F6309] tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                            Est. {formatInr(food.estimatedCostInr)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stay, Travel & Tip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#1E2A24]/10 text-xs">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EFE4CF]/50 dark:bg-[#243029]/60">
                      <Car className="w-4 h-4 mt-0.5 text-[#5A1E24] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1E2A24] block">Travel</span>
                        <span className="text-[#1E2A24]/72 leading-relaxed block">{day.localTransportNote}</span>
                        <span className="font-semibold text-[#5A1E24] tabular-nums block mt-0.5">
                          Est. {formatInr(day.localTransportCostInr)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EFE4CF]/50 dark:bg-[#243029]/60">
                      <BedDouble className="w-4 h-4 mt-0.5 text-[#4A5F46] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1E2A24] block">Stay</span>
                        <span className="text-[#1E2A24]/72 leading-relaxed block">{stayLabel}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#EFE4CF]/50 dark:bg-[#243029]/60">
                      <Lightbulb className="w-4 h-4 mt-0.5 text-[#B07708] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1E2A24] block">Tip</span>
                        <span className="text-[#1E2A24]/72 leading-relaxed block">{day.dayTip}</span>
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
