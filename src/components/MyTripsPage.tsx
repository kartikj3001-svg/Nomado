import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { sendEmailVerification } from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { deleteUserSavedTrip, listUserSavedTrips } from '../lib/tripsService';
import type { SavedTripRecord } from '../lib/tripsService';
import { formatDateRange } from '../lib/dates';
import { formatInr } from '../data/tripConfig';
import { BookingLinks } from './BookingLinks';
import { DestinationPhoto } from './DestinationPhoto';

interface MyTripsPageProps {
  user: User | null;
  authReady: boolean;
  onRequestAuth: (mode: 'login' | 'signup', reason?: string) => void;
  onOpenTrip: (trip: SavedTripRecord) => void;
  onGoToPlanner: () => void;
  refreshSignal: number;
}

export function MyTripsPage({
  user,
  authReady,
  onRequestAuth,
  onOpenTrip,
  onGoToPlanner,
  refreshSignal,
}: MyTripsPageProps) {
  const [trips, setTrips] = useState<SavedTripRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  const loadTrips = async () => {
    if (!authReady || !user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listUserSavedTrips();
      setTrips(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? 'Could not load your saved trips right now. Please try refreshing.'
          : 'Could not load your saved trips.'
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, refreshSignal]);

  const handleDelete = async (tripId: string) => {
    setDeletingId(tripId);
    setError(null);
    try {
      await deleteUserSavedTrip(tripId);
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_NOT_VERIFIED') {
        setError('Please verify your email address before modifying saved trips.');
      } else {
        setError('Could not delete this trip. Please try again.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setVerifyMessage('Verification email sent. Check your inbox, then tap Refresh.');
    } catch {
      setVerifyMessage('Could not send email right now. Please try again in a minute.');
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    await user.reload();
    if (user.emailVerified) {
      setVerifyMessage('Email verified! You can now save and manage trips.');
      loadTrips();
    } else {
      setVerifyMessage('Still not verified yet — open the link in your email first.');
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-[#1E2A24]/65">
        Checking account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="card-surface rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#5A1E24]/10 text-[#5A1E24] flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl text-[#1E2A24]">My Trips</h1>
            <p className="text-sm text-[#1E2A24]/72">
              Sign in to save itineraries privately.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onRequestAuth('login', 'Log in to view your saved trips.')}
              className="press-btn min-h-[44px] px-6 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onRequestAuth('signup', 'Create an account to save trips.')}
              className="press-btn min-h-[44px] px-6 rounded-full bg-[#EFE4CF] hover:bg-[#E2D4B8] border border-[#1E2A24]/18 text-[#1E2A24] text-sm font-semibold cursor-pointer"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#1E2A24]">My Trips</h1>
          <p className="text-sm text-[#1E2A24]/70 mt-1">
            Saved privately for {user.displayName || user.email}.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPlanner}
          className="press-btn self-start sm:self-auto min-h-[42px] px-5 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Plan a trip</span>
          <ArrowRight className="w-4 h-4 keep-light" />
        </button>
      </div>

      {/* Email Verification Notice */}
      {!user.emailVerified && (
        <div className="rounded-2xl bg-[#EFE0DC] border border-[#5A1E24]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#1E2A24]">
            <AlertTriangle className="w-5 h-5 text-[#5A1E24] shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Verify your email to save trips.</strong>{' '}
              <span className="text-[#1E2A24]/75">Check {user.email}.</span>
              {verifyMessage && (
                <p className="text-xs text-[#5A1E24] font-medium mt-1">{verifyMessage}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResendVerification}
              className="press-btn min-h-[36px] px-3 rounded-full bg-[#F6EFE0] hover:bg-[#E2D4B8] border border-[#1E2A24]/15 text-xs font-semibold text-[#1E2A24] cursor-pointer"
            >
              Resend
            </button>
            <button
              type="button"
              onClick={handleRefreshVerification}
              className="press-btn min-h-[36px] px-3 rounded-full bg-[#5A1E24] text-[#EFE4CF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 keep-light" />
              Refresh
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl bg-[#EFE0DC] border border-[#5A1E24]/35 px-4 py-3 text-sm text-[#1E2A24]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card-surface rounded-2xl p-6 h-64 animate-pulse" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="card-surface rounded-2xl p-10 text-center space-y-4">
          <p className="font-display text-2xl text-[#1E2A24]">No saved trips yet</p>
          <p className="text-sm text-[#1E2A24]/68">Build a plan and tap Save trip.</p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="press-btn min-h-[42px] px-6 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold cursor-pointer"
          >
            Start planning
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trips.map((trip) => {
            const datesLabel = formatDateRange(trip.tripInput?.startDate, trip.tripInput?.endDate);
            return (
              <article key={trip.id} className="card-surface rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <DestinationPhoto destination={trip.destination} aspectClass="aspect-[16/7]" />
                  <div className="p-5 sm:p-6 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                      <span className="text-[#5A1E24]">
                        {trip.startingCity} → {trip.destination}
                      </span>
                      <span aria-hidden="true" className="text-[#1E2A24]/28">·</span>
                      <span className="text-[#8F6309] tabular-nums">
                        {trip.days}d{datesLabel ? ` (${datesLabel})` : ''}
                      </span>
                      <span aria-hidden="true" className="text-[#1E2A24]/28">·</span>
                      <span className="text-[#1E2A24]/68 tabular-nums">
                        {trip.travellers} pax
                      </span>
                      <span aria-hidden="true" className="text-[#1E2A24]/28">·</span>
                      <span className="capitalize text-[#1E2A24]/68">{trip.travelStyle}</span>
                    </div>
                    <h2 className="font-display text-2xl text-[#1E2A24] leading-snug">
                      {trip.tripTitle}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums text-[#1E2A24]/78">
                      <span>
                        Est. <strong className="text-[#1E2A24]">{formatInr(trip.totalEstimatedInr)}</strong>
                      </span>
                      <span>
                        Budget <strong className="text-[#5A1E24]">{formatInr(trip.budgetInr)}</strong>
                      </span>
                      {trip.isBudgetLow && (
                        <span className="text-[#5A1E24] font-semibold">Over budget</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-[#1E2A24]/8 space-y-3">
                  <BookingLinks destination={trip.destination} compact />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTrip(trip)}
                      className="press-btn flex-1 min-h-[42px] px-4 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Open plan</span>
                      <ArrowRight className="w-4 h-4 keep-light" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === trip.id}
                      onClick={() => handleDelete(trip.id)}
                      aria-label={`Delete ${trip.tripTitle}`}
                      className="press-btn min-h-[42px] min-w-[42px] rounded-full bg-[#EFE4CF] hover:bg-[#EFE0DC] border border-[#1E2A24]/15 text-[#1E2A24]/70 hover:text-[#5A1E24] flex items-center justify-center cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === trip.id ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
