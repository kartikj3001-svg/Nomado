import { useCallback, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Compass,
  Info,
  PencilLine,
  Printer,
  RefreshCw,
  TrainFront,
  Users,
  Utensils,
} from 'lucide-react';
import type { TripInput, TripItinerary } from '../types';
import { BookingLinks } from './BookingLinks';
import { DestinationPhoto } from './DestinationPhoto';
import type { PhotoMeta } from './DestinationPhoto';

interface ItineraryHeroBannerProps {
  tripInput: TripInput;
  itinerary: TripItinerary;
  reduceMotion?: boolean;
  isSavingTrip: boolean;
  activeSavedTripId: string | null;
  isDirtySinceSave: boolean;
  saveFeedback: { type: 'success' | 'error' | 'verify'; message: string } | null;
  onSaveTrip: () => void;
  onEditTrip: () => void;
  onNewTrip: () => void;
  onOpenMyTrips: () => void;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
}

export function ItineraryHeroBanner({
  tripInput,
  itinerary,
  reduceMotion = false,
  isSavingTrip,
  activeSavedTripId,
  isDirtySinceSave,
  saveFeedback,
  onSaveTrip,
  onEditTrip,
  onNewTrip,
  onOpenMyTrips,
  onResendVerification,
  onRefreshVerification,
}: ItineraryHeroBannerProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const [photoMeta, setPhotoMeta] = useState<PhotoMeta | null>(null);

  const handlePhotoLoaded = useCallback((meta: PhotoMeta | null) => {
    setPhotoMeta(meta);
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', reduceMotion ? '0%' : '18%']);

  return (
    <section
      ref={heroRef}
      id="trip-overview"
      className="scroll-mt-20 card-surface rounded-3xl overflow-hidden"
    >
      {/* Top Real Destination Photo with Scroll Parallax */}
      <div className="relative h-[280px] sm:h-[340px] lg:h-[380px] overflow-hidden bg-[#0E3B3F]">
        <motion.div
          style={{ y: bgY }}
          className="absolute -inset-y-12 inset-x-0"
        >
          <DestinationPhoto
            destination={tripInput.destination}
            aspectClass="h-full w-full"
            eager
            hideCredit
            onPhotoLoaded={handlePhotoLoaded}
          />
        </motion.div>

        {/* Readable scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A181B]/92 via-[#0A181B]/52 to-[#0A181B]/22"
        />

        {/* Photographer / Licence credit pill */}
        {photoMeta?.creditLabel && (
          <a
            href={photoMeta.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Photo by ${photoMeta.photographer} (${photoMeta.license})`}
            className="absolute top-3.5 right-3.5 z-10 max-w-[85%] truncate rounded-md bg-[#0A181B]/78 hover:bg-[#0A181B] text-[#EDE3D2] px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition-colors"
          >
            Photo: {photoMeta.creditLabel}
          </a>
        )}

        {/* Foreground Summary Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10 space-y-3 z-10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold text-[#EDE3D2]/92">
            <span className="text-[#E69775]">
              {tripInput.startingCity} → {tripInput.destination}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarDays className="w-3.5 h-3.5 text-[#8DD0D2]" />
              {itinerary.days.length} day{itinerary.days.length > 1 ? 's' : ''}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Users className="w-3.5 h-3.5 text-[#8DD0D2]" />
              {tripInput.travellers} traveller{tripInput.travellers > 1 ? 's' : ''}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Compass className="w-3.5 h-3.5 text-[#8DD0D2]" />
              {tripInput.travelStyle}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1">
              <Utensils className="w-3.5 h-3.5 text-[#8DD0D2]" />
              {tripInput.foodPreference}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F6F0E4] leading-[1.08] text-balance drop-shadow-sm">
            {itinerary.tripTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#EDE3D2]/90 leading-relaxed max-w-3xl">
            {itinerary.overview}
          </p>
        </div>
      </div>

      {/* Trip Action Bar, Meta & Official Booking Links */}
      <div className="p-5 sm:p-7 space-y-5 bg-[#F6F0E4]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#1F2A2E]/82">
            <span className="inline-flex items-center gap-1.5">
              <TrainFront className="w-4 h-4 text-[#14575C] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1F2A2E]">Suggested transit:</strong>{' '}
                {itinerary.suggestedTransportMode}
              </span>
            </span>
            <span className="hidden sm:inline text-[#1F2A2E]/20" aria-hidden="true">|</span>
            <span>
              <strong className="font-semibold text-[#1F2A2E]">Best time:</strong>{' '}
              {itinerary.bestTimeNote}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              disabled={isSavingTrip}
              onClick={onSaveTrip}
              className={`press-btn min-h-[42px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-65 ${
                activeSavedTripId && !isDirtySinceSave
                  ? 'bg-[#CFDCCF] border border-[#14575C]/30 text-[#14575C]'
                  : 'bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4]'
              }`}
            >
              {isSavingTrip ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : activeSavedTripId && !isDirtySinceSave ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              <span>
                {isSavingTrip
                  ? 'Saving...'
                  : activeSavedTripId
                    ? isDirtySinceSave
                      ? 'Update saved trip'
                      : 'Saved'
                    : 'Save trip'}
              </span>
            </button>
            <button
              type="button"
              onClick={onEditTrip}
              className="press-btn min-h-[42px] px-4 rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PencilLine className="w-4 h-4 text-[#14575C]" />
              <span>Edit trip</span>
            </button>
            <button
              type="button"
              onClick={onNewTrip}
              className="press-btn min-h-[42px] px-3.5 rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              New trip
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print itinerary"
              className="press-btn min-h-[42px] min-w-[42px] rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/16 text-[#1F2A2E] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Save Feedback */}
        {saveFeedback && (
          <div
            role="status"
            className={`rounded-xl p-3.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 border ${
              saveFeedback.type === 'success'
                ? 'bg-[#CFDCCF] border-[#14575C]/30 text-[#1F2A2E]'
                : 'bg-[#EFE0D5] border-[#C4653F]/35 text-[#1F2A2E]'
            }`}
          >
            <span>{saveFeedback.message}</span>
            {saveFeedback.type === 'success' && (
              <button
                type="button"
                onClick={onOpenMyTrips}
                className="text-xs font-semibold text-[#14575C] hover:underline cursor-pointer"
              >
                View My Trips
              </button>
            )}
            {saveFeedback.type === 'verify' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="press-btn min-h-[34px] px-3 rounded-xl bg-[#14575C] text-[#F6F0E4] text-xs font-semibold cursor-pointer"
                >
                  Resend email
                </button>
                <button
                  type="button"
                  onClick={onRefreshVerification}
                  className="press-btn min-h-[34px] px-3 rounded-xl bg-[#F6F0E4] border border-[#1F2A2E]/18 text-[#1F2A2E] text-xs font-semibold cursor-pointer"
                >
                  I’ve verified — refresh
                </button>
              </div>
            )}
          </div>
        )}

        {/* Official Booking Links */}
        <div className="pt-4 border-t border-[#1F2A2E]/10 space-y-2.5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#14575C]">
              Book this journey (opens official site in a new tab)
            </span>
            <span className="text-[11px] text-[#1F2A2E]/55">
              IRCTC · redBus · MakeMyTrip · Booking.com
            </span>
          </div>
          <BookingLinks destination={tripInput.destination} />
        </div>

        {/* Estimate Notice */}
        <div className="pt-3 border-t border-[#1F2A2E]/8 flex items-start gap-2 text-xs text-[#1F2A2E]/68">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#14575C]" />
          <span>
            All prices shown across this plan are{' '}
            <strong className="font-semibold text-[#1F2A2E]">estimates in INR</strong> for all{' '}
            {tripInput.travellers} traveller{tripInput.travellers > 1 ? 's' : ''} combined. Verify actual fares, stays, and menu prices before booking.
          </span>
        </div>
      </div>
    </section>
  );
}
