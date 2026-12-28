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
import { formatDateRange } from '../lib/dates';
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

  const dateRange = formatDateRange(tripInput.startDate, tripInput.endDate);

  return (
    <section
      ref={heroRef}
      id="trip-overview"
      className="scroll-mt-24 card-surface rounded-3xl overflow-hidden"
    >
      {/* Top Real Destination Photo with Scroll Parallax */}
      <div className="relative h-[280px] sm:h-[340px] lg:h-[380px] overflow-hidden bg-[#3D1318]">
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
          className="absolute inset-0 bg-gradient-to-t from-[#121815]/92 via-[#121815]/48 to-[#121815]/18"
        />

        {/* Photographer / Licence credit */}
        {photoMeta?.creditLabel && (
          <a
            href={photoMeta.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Photo by ${photoMeta.photographer} (${photoMeta.license})`}
            className="absolute top-3.5 right-3.5 z-10 max-w-[85%] truncate rounded-md bg-[#121815]/78 hover:bg-[#121815] text-[#EFE4CF] px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition-colors"
          >
            Photo: {photoMeta.creditLabel}
          </a>
        )}

        {/* Foreground Summary Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10 space-y-2.5 z-10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold text-[#EFE4CF]/92">
            <span className="text-[#F0BC4D]">
              {tripInput.startingCity} → {tripInput.destination}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarDays className="w-3.5 h-3.5 text-[#A8B89A]" />
              {itinerary.days.length}d{dateRange ? ` (${dateRange})` : ''}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Users className="w-3.5 h-3.5 text-[#A8B89A]" />
              {tripInput.travellers}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Compass className="w-3.5 h-3.5 text-[#A8B89A]" />
              {tripInput.travelStyle}
            </span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1">
              <Utensils className="w-3.5 h-3.5 text-[#A8B89A]" />
              {tripInput.foodPreference}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl text-[#EFE4CF] leading-[1.06] text-balance drop-shadow-sm">
            {itinerary.tripTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#EFE4CF]/88 leading-relaxed max-w-3xl">
            {itinerary.overview}
          </p>
        </div>
      </div>

      {/* Trip Action Bar, Meta & Official Booking Links */}
      <div className="p-5 sm:p-7 space-y-5 bg-[#F6EFE0]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#1E2A24]/82">
            <span className="inline-flex items-center gap-1.5">
              <TrainFront className="w-4 h-4 text-[#5A1E24] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1E2A24]">Transit:</strong>{' '}
                {itinerary.suggestedTransportMode}
              </span>
            </span>
            <span className="hidden sm:inline text-[#1E2A24]/20" aria-hidden="true">|</span>
            <span>
              <strong className="font-semibold text-[#1E2A24]">Best time:</strong>{' '}
              {itinerary.bestTimeNote}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              disabled={isSavingTrip}
              onClick={onSaveTrip}
              className={`press-btn min-h-[42px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-65 ${
                activeSavedTripId && !isDirtySinceSave
                  ? 'bg-[#A8B89A]/45 border border-[#5A1E24]/25 text-[#5A1E24]'
                  : 'bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF]'
              }`}
            >
              {isSavingTrip ? (
                <RefreshCw className="w-4 h-4 animate-spin keep-light" />
              ) : activeSavedTripId && !isDirtySinceSave ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4 keep-light" />
              )}
              <span>
                {isSavingTrip
                  ? 'Saving...'
                  : activeSavedTripId
                    ? isDirtySinceSave
                      ? 'Update saved'
                      : 'Saved'
                    : 'Save trip'}
              </span>
            </button>
            <button
              type="button"
              onClick={onEditTrip}
              className="press-btn min-h-[42px] px-4 rounded-full bg-[#EFE4CF] hover:bg-[#E2D4B8] border border-[#1E2A24]/16 text-[#1E2A24] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PencilLine className="w-4 h-4 text-[#5A1E24]" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onNewTrip}
              className="press-btn min-h-[42px] px-4 rounded-full bg-[#EFE4CF] hover:bg-[#E2D4B8] border border-[#1E2A24]/16 text-[#1E2A24] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              New trip
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print itinerary"
              className="press-btn min-h-[42px] min-w-[42px] rounded-full bg-[#EFE4CF] hover:bg-[#E2D4B8] border border-[#1E2A24]/16 text-[#1E2A24] inline-flex items-center justify-center transition-colors cursor-pointer"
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
                ? 'bg-[#A8B89A]/35 border-[#5A1E24]/25 text-[#1E2A24]'
                : 'bg-[#EFE0DC] border-[#5A1E24]/35 text-[#1E2A24]'
            }`}
          >
            <span>{saveFeedback.message}</span>
            {saveFeedback.type === 'success' && (
              <button
                type="button"
                onClick={onOpenMyTrips}
                className="text-xs font-semibold text-[#5A1E24] hover:underline cursor-pointer"
              >
                View My Trips
              </button>
            )}
            {saveFeedback.type === 'verify' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="press-btn min-h-[34px] px-3 rounded-full bg-[#5A1E24] text-[#EFE4CF] text-xs font-semibold cursor-pointer"
                >
                  Resend email
                </button>
                <button
                  type="button"
                  onClick={onRefreshVerification}
                  className="press-btn min-h-[34px] px-3 rounded-full bg-[#F6EFE0] border border-[#1E2A24]/18 text-[#1E2A24] text-xs font-semibold cursor-pointer"
                >
                  I’ve verified — refresh
                </button>
              </div>
            )}
          </div>
        )}

        {/* Official Booking Links */}
        <div className="pt-4 border-t border-[#1E2A24]/10 space-y-2.5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5A1E24]">
              Book direct (new tab)
            </span>
            <span className="text-[11px] text-[#1E2A24]/55">
              IRCTC · redBus · MakeMyTrip · Booking.com
            </span>
          </div>
          <BookingLinks destination={tripInput.destination} />
        </div>

        {/* Estimate Notice */}
        <div className="pt-3 border-t border-[#1E2A24]/8 flex items-start gap-2 text-xs text-[#1E2A24]/68">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#5A1E24]" />
          <span>
            Approximate INR estimates for {tripInput.travellers} traveller{tripInput.travellers > 1 ? 's' : ''}. Verify live fares before booking.
          </span>
        </div>
      </div>
    </section>
  );
}
