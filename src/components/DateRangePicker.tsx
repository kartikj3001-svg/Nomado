import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  addDaysIso,
  diffDaysInclusive,
  formatDateRange,
  getMonthCells,
  getMonthLabel,
  getTodayIso,
  isValidIsoDate,
  parseIsoDate,
  rawDiffDaysInclusive,
} from '../lib/dates';

interface DateRangePickerProps {
  startDate?: string;
  endDate?: string;
  maxDays?: number;
  onChange: (next: { startDate: string; endDate: string; days: number }) => void;
  label?: string;
  id?: string;
  variant?: 'default' | 'compact';
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function DateRangePicker({
  startDate,
  endDate,
  maxDays = 10,
  onChange,
  label = 'Dates',
  id = 'nomado-date-range',
  variant = 'default',
}: DateRangePickerProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pickingEnd, setPickingEnd] = useState(false);
  const [draftStart, setDraftStart] = useState<string>(
    isValidIsoDate(startDate) && startDate >= todayIso ? startDate : addDaysIso(todayIso, 7)
  );
  const [draftEnd, setDraftEnd] = useState<string>(
    isValidIsoDate(endDate) && endDate >= todayIso ? endDate : addDaysIso(todayIso, 10)
  );
  const [limitNote, setLimitNote] = useState<string | null>(null);

  const initialMonth = parseIsoDate(draftStart) ?? new Date();
  const [viewYear, setViewYear] = useState(initialMonth.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialMonth.getMonth());

  useEffect(() => {
    if (isValidIsoDate(startDate)) setDraftStart(startDate);
    if (isValidIsoDate(endDate)) setDraftEnd(endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onOutside = (e: MouseEvent) => {
      if (
        window.innerWidth >= 640 &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
    };
  }, [open]);

  const cells = useMemo(() => getMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const todayDate = parseIsoDate(todayIso)!;
  const canGoPrev =
    viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() && viewMonth > todayDate.getMonth());

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleOpen = () => {
    const base = parseIsoDate(draftStart) ?? todayDate;
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setPickingEnd(false);
    setLimitNote(null);
    setOpen((prev) => !prev);
  };

  const handleSelectDay = (iso: string) => {
    if (iso < todayIso) return;
    setLimitNote(null);

    if (!pickingEnd) {
      setDraftStart(iso);
      setDraftEnd(iso);
      setPickingEnd(true);
      return;
    }

    if (iso < draftStart) {
      setDraftStart(iso);
      setDraftEnd(iso);
      setPickingEnd(true);
      return;
    }

    const rawDays = rawDiffDaysInclusive(draftStart, iso);
    let finalEnd = iso;
    if (rawDays > maxDays) {
      finalEnd = addDaysIso(draftStart, maxDays - 1);
      setLimitNote(`Max ${maxDays} days per itinerary.`);
    }
    const days = diffDaysInclusive(draftStart, finalEnd, maxDays);
    setDraftEnd(finalEnd);
    setPickingEnd(false);
    onChange({ startDate: draftStart, endDate: finalEnd, days });
    if (rawDays <= maxDays) {
      window.setTimeout(() => setOpen(false), 160);
    }
  };

  const activeStart = isValidIsoDate(startDate) ? startDate : draftStart;
  const activeEnd = isValidIsoDate(endDate) ? endDate : draftEnd;
  const dayCount = diffDaysInclusive(activeStart, activeEnd, maxDays);
  const rangeLabel = formatDateRange(activeStart, activeEnd) || 'Pick dates';

  const calendarContent = (
    <div className="space-y-3">
      {/* Month header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className="press-btn min-h-[40px] min-w-[40px] rounded-full bg-[#EFE4CF] dark:bg-[#243029] border border-[#1E2A24]/14 dark:border-[#EFE4CF]/15 text-[#1E2A24] dark:text-[#EFE4CF] flex items-center justify-center disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <p className="font-display text-lg text-[#1E2A24] dark:text-[#EFE4CF] leading-tight">
            {getMonthLabel(viewYear, viewMonth)}
          </p>
          <p className="text-[11px] font-medium text-[#5A1E24] dark:text-[#E3A21A]">
            {pickingEnd ? 'Tap end date' : 'Tap start date'}
          </p>
        </div>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="press-btn min-h-[40px] min-w-[40px] rounded-full bg-[#EFE4CF] dark:bg-[#243029] border border-[#1E2A24]/14 dark:border-[#EFE4CF]/15 text-[#1E2A24] dark:text-[#EFE4CF] flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday headings */}
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#1E2A24]/58 dark:text-[#B8C4B0]">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1">
            {wd}
          </div>
        ))}
      </div>

      {/* Days grid — easy-to-tap 42px cells */}
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((cell) => {
          const isPast = cell.iso < todayIso;
          const isStart = cell.iso === draftStart;
          const isEnd = cell.iso === draftEnd;
          const inRange = cell.iso > draftStart && cell.iso < draftEnd;
          const isSingle = isStart && isEnd;

          return (
            <div
              key={cell.iso}
              className={`relative flex items-center justify-center ${
                inRange
                  ? 'bg-[#A8B89A]/45 dark:bg-[#8EA380]/25'
                  : isStart && !isSingle
                    ? 'bg-gradient-to-r from-transparent via-transparent to-[#A8B89A]/45 dark:to-[#8EA380]/25'
                    : isEnd && !isSingle
                      ? 'bg-gradient-to-l from-transparent via-transparent to-[#A8B89A]/45 dark:to-[#8EA380]/25'
                      : ''
              }`}
            >
              <button
                type="button"
                disabled={isPast}
                onClick={() => handleSelectDay(cell.iso)}
                aria-label={cell.iso}
                aria-pressed={isStart || isEnd}
                className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full text-sm font-medium tabular-nums flex items-center justify-center transition-colors ${
                  isPast
                    ? 'text-[#1E2A24]/25 dark:text-[#EFE4CF]/20 cursor-not-allowed line-through'
                    : isStart || isEnd
                      ? 'bg-[#5A1E24] text-[#EFE4CF] dark:bg-[#E3A21A] dark:text-[#121815] font-bold cursor-pointer'
                      : inRange
                        ? 'text-[#1E2A24] dark:text-[#EFE4CF] font-semibold cursor-pointer hover:bg-[#A8B89A]/60'
                        : cell.inMonth
                          ? 'text-[#1E2A24] dark:text-[#EFE4CF] hover:bg-[#E2D4B8] dark:hover:bg-[#2F3E36] cursor-pointer'
                          : 'text-[#1E2A24]/35 dark:text-[#B8C4B0]/40 hover:bg-[#E2D4B8]/60 cursor-pointer'
                }`}
              >
                {cell.day}
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer summary */}
      <div className="pt-2.5 border-t border-[#1E2A24]/12 dark:border-[#EFE4CF]/12 flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          {limitNote ? (
            <span className="text-[#5A1E24] dark:text-[#E3A21A] font-semibold">{limitNote}</span>
          ) : (
            <span className="text-[#1E2A24]/75 dark:text-[#B8C4B0] tabular-nums truncate">
              {formatDateRange(draftStart, draftEnd)} ·{' '}
              <strong className="text-[#1E2A24] dark:text-[#EFE4CF]">
                {diffDaysInclusive(draftStart, draftEnd, maxDays)}d
              </strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            const finalDays = diffDaysInclusive(draftStart, draftEnd, maxDays);
            onChange({ startDate: draftStart, endDate: draftEnd, days: finalDays });
            setOpen(false);
          }}
          className="press-btn min-h-[36px] px-4 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] dark:bg-[#E3A21A] dark:text-[#121815] text-xs font-semibold cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label
          htmlFor={id}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#1E2A24]/75 dark:text-[#B8C4B0] mb-1.5"
        >
          <CalendarDays className="w-3.5 h-3.5 text-[#5A1E24] dark:text-[#E3A21A]" />
          <span>{label}</span>
        </label>
      )}
      <button
        id={id}
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        className={`press-btn w-full ${
          variant === 'compact' ? 'min-h-[46px] px-3' : 'min-h-[48px] px-3.5'
        } rounded-xl bg-[#EFE4CF] dark:bg-[#243029] border border-[#1E2A24]/16 dark:border-[#EFE4CF]/16 text-left flex items-center justify-between gap-2 text-sm font-medium text-[#1E2A24] dark:text-[#EFE4CF] focus:outline-none focus:border-[#5A1E24] dark:focus:border-[#E3A21A] cursor-pointer`}
      >
        <span className="truncate tabular-nums">{rangeLabel}</span>
        <span className="text-xs font-semibold text-[#5A1E24] dark:text-[#E3A21A] tabular-nums shrink-0">
          {dayCount}d
        </span>
      </button>

      {/* Desktop Popover */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16 }}
            className="hidden sm:block absolute left-0 sm:left-auto sm:right-0 lg:left-0 lg:right-auto mt-2 z-50 w-[312px] rounded-2xl bg-[#F6EFE0] dark:bg-[#1A231E] border border-[#1E2A24]/16 dark:border-[#EFE4CF]/18 shadow-2xl p-4"
          >
            {calendarContent}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Sheet */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="sm:hidden fixed inset-0 z-50 flex items-end justify-center bg-[#1E2A24]/55 p-3"
            role="dialog"
            aria-modal="true"
            aria-label="Choose trip dates"
          >
            <div className="absolute inset-0" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-sm rounded-3xl bg-[#F6EFE0] dark:bg-[#1A231E] border border-[#1E2A24]/16 dark:border-[#EFE4CF]/18 shadow-2xl p-5"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-lg text-[#1E2A24] dark:text-[#EFE4CF]">
                  Choose dates
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close calendar"
                  className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#1E2A24]/70 dark:text-[#B8C4B0]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {calendarContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
