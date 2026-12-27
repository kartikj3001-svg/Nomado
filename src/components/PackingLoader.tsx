import { Suspense, lazy, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane } from 'lucide-react';

const GlobeScene = lazy(() => import('./GlobeScene'));

interface PackingLoaderProps {
  startingCity: string;
  destination: string;
  days: number;
  reduceMotion?: boolean;
  isDark?: boolean;
}

const MESSAGES = [
  'Packing your bags...',
  'Charting your route...',
  'Finding local food favourites...',
  'Calculating approximate INR estimates...',
];

export function PackingLoader({
  startingCity,
  destination,
  days,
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#EDE3D2] text-[#1F2A2E] px-6 py-8 overflow-y-auto"
      role="status"
      aria-live="polite"
    >
      {/* Dedicated non-overlapping globe frame with generous padding */}
      <div className="w-full max-w-[300px] sm:max-w-[380px] aspect-square shrink-0">
        <Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-32 h-32 rounded-full border-2 border-[#14575C]/25 border-t-[#14575C] animate-spin flex items-center justify-center">
                <Plane className="w-7 h-7 text-[#14575C]" />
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

      {/* Loading text clearly separated below the globe with zero overlap */}
      <div className="text-center space-y-2 max-w-md shrink-0">
        <AnimatePresence mode="wait">
          <motion.h2
            key={MESSAGES[msgIdx]}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E]"
          >
            {MESSAGES[msgIdx]}
          </motion.h2>
        </AnimatePresence>
        <p className="text-sm text-[#1F2A2E]/75">
          Building your {days}-day itinerary from{' '}
          <span className="text-[#14575C] font-semibold">{startingCity}</span> to{' '}
          <span className="text-[#C4653F] font-semibold">{destination}</span>
        </p>
      </div>
    </motion.div>
  );
}
