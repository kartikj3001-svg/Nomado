import type { ReactNode } from 'react';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface ScrollTimelineProps {
  isDark?: boolean;
  reduceMotion?: boolean;
  children: ReactNode;
}

/**
 * Wraps the itinerary DayCard list with a continuous vertical SVG route line
 * positioned behind the day node circles that draws itself as the user scrolls.
 */
export function ScrollTimeline({
  isDark = false,
  reduceMotion = false,
  children,
}: ScrollTimelineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.78', 'end 0.52'],
  });
  const pathLength = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  const trackColor = isDark ? 'rgba(239, 228, 207, 0.14)' : 'rgba(90, 30, 36, 0.16)';
  const strokeColor = isDark ? '#E3A21A' : '#5A1E24';

  return (
    <div ref={containerRef} className="relative">
      {/* Continuous SVG timeline rail aligned to center of day node column */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-6 bottom-6 left-[15px] sm:left-[23px] w-[2px] h-[calc(100%-3rem)] overflow-visible z-0"
        preserveAspectRatio="none"
        viewBox="0 0 2 100"
      >
        <line
          x1="1"
          y1="0"
          x2="1"
          y2="100"
          stroke={trackColor}
          strokeWidth="2"
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
        <motion.line
          x1="1"
          y1="0"
          x2="1"
          y2="100"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ pathLength: reduceMotion ? 1 : pathLength }}
        />
      </svg>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
