import { Suspense, lazy, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane } from 'lucide-react';
import { NomadoLogo } from './NomadoLogo';
import { formatDateRange } from '../lib/dates';

const GlobeScene = lazy(() => import('./GlobeScene'));

interface PackingLoaderProps {
  startingCity: string;
  destination: string;
  days: number;
  startDate?: string;
  endDate?: string;
  reduceMotion?: boolean;
  isDark?: boolean;
}

const MESSAGES = [
  'Packing your bags...',
  'Charting the route...',
  'Picking local spots...',
  'Checking INR estimates...',
];

export function PackingLoader({
  startingCity,
  destination,
  days,
  startDate,
  endDate,
  reduceMotion = false,
  isDark = false,
}: PackingLoaderProps) {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % MESSAGES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const dateLabel = formatDateRange(startDate, endDate);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#EFE4CF] text-[#1E2A24] px-6 py-8 overflow-y-auto"
      role="status"
      aria-live="polite"
    >
      <NomadoLogo variant={isDark ? 'dark' : 'light'} size="md" />

      {/* Centered globe frame with generous padding — zero overlap */}
      <div className="w-full max-w-[290px] sm:max-w-[360px] aspect-square shrink-0">
        <Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-28 h-28 rounded-full border-2 border-[#5A1E24]/25 border-t-[#5A1E24] animate-spin flex items-center justify-center">
                <Plane className="w-6 h-6 text-[#5A1E24]" />
              </div>
            </div>
          }
        >
          <GlobeScene
            startingCity={startingCity}
            destination={destination}
            mode="loading"
            reduceMotion={reduceMotion}
            isDark={isDark}
          />
        </Suspense>
      </div>

      {/* Loading text below the globe with clear spacing */}
      <div className="text-center space-y-1.5 max-w-md shrink-0">
        <AnimatePresence mode="wait">
          <motion.h2
            key={MESSAGES[msgIdx]}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="font-display text-2xl sm:text-3xl text-[#1E2A24]"
          >
            {MESSAGES[msgIdx]}
          </motion.h2>
        </AnimatePresence>
        <p className="text-sm text-[#1E2A24]/72 tabular-nums">
          <span className="font-semibold text-[#5A1E24]">{startingCity}</span>
          {' → '}
          <span className="font-semibold text-[#5A1E24]">{destination}</span>
          {' · '}
          {days} day{days > 1 ? 's' : ''}
          {dateLabel ? ` · ${dateLabel}` : ''}
        </p>
      </div>
    </motion.div>
  );
}
