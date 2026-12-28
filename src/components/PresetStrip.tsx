import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { TripPreset } from '../types';
import { TRIP_PRESETS } from '../data/tripConfig';
import { DestinationPhoto } from './DestinationPhoto';
import { TiltCard } from './TiltCard';

interface PresetStripProps {
  onSelectPreset: (preset: TripPreset) => void;
  onViewAllRoutes: () => void;
  disabled?: boolean;
}

export function PresetStrip({ onSelectPreset, onViewAllRoutes, disabled }: PresetStripProps) {
  return (
    <section aria-label="Popular route ideas" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#1E2A24]">
            Start from a route
          </h2>
          <p className="text-sm text-[#1E2A24]/70 mt-0.5">
            Tap any route to fill the planner.
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllRoutes}
          className="press-btn min-h-[40px] px-5 rounded-full bg-[#F6EFE0] hover:bg-[#A8B89A]/45 border border-[#1E2A24]/16 text-[#5A1E24] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span>See 100 routes</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {TRIP_PRESETS.slice(0, 4).map((preset) => (
          <TiltCard key={preset.id} maxTilt={5} disabled={disabled}>
            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              onClick={() => !disabled && onSelectPreset(preset)}
              onKeyDown={(e) => {
                if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelectPreset(preset);
                }
              }}
              className={`group w-full h-full text-left card-surface rounded-2xl overflow-hidden transition-colors hover:border-[#5A1E24]/45 flex flex-col ${
                disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
              }`}
            >
              <DestinationPhoto
                destination={preset.destination}
                query={preset.photoQuery}
                aspectClass="aspect-[4/3]"
              />
              <div className="p-4 flex items-start justify-between gap-2 flex-1 bg-[#F6EFE0]">
                <div>
                  <p className="text-xs font-semibold text-[#8F6309]">
                    {preset.startingCity} → {preset.destination}
                  </p>
                  <div className="font-display text-lg text-[#1E2A24] leading-snug mt-0.5">
                    {preset.label}
                  </div>
                  <div className="text-xs text-[#1E2A24]/68 mt-1 tabular-nums">
                    {preset.tag} · {preset.travelStyle.charAt(0).toUpperCase() + preset.travelStyle.slice(1)}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#5A1E24] shrink-0 mt-1" />
              </div>
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}
