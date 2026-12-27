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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-[#1F2A2E]/65">
        Checking account status...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="card-surface rounded-2xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#14575C]/10 text-[#14575C] flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-[#1F2A2E]">
              My Trips
            </h1>
            <p className="text-sm sm:text-base text-[#1F2A2E]/72 leading-relaxed">
              You can plan any trip without an account. Log in or sign up to save itineraries privately and open them anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onRequestAuth('login', 'Log in to view your saved trips.')}
              className="press-btn min-h-[44px] px-6 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold cursor-pointer transition-colors"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onRequestAuth('signup', 'Create an account to save your trips.')}
              className="press-btn min-h-[44px] px-6 rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm font-semibold cursor-pointer transition-colors"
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
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1F2A2E] tracking-tight">
            My Trips
          </h1>
          <p className="text-sm text-[#1F2A2E]/70 mt-1">
            Private itineraries saved to {user.displayName || user.email}. Only you can view these trips.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPlanner}
          className="press-btn self-start sm:self-auto min-h-[42px] px-5 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span>Plan another trip</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Email Verification Notice */}
      {!user.emailVerified && (
        <div className="rounded-2xl bg-[#EFE0D5] border border-[#C4653F]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#1F2A2E]">
            <AlertTriangle className="w-5 h-5 text-[#C4653F] shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Verify your email to save trips.</strong>{' '}
              <span className="text-[#1F2A2E]/75">
                Click the verification link sent to {user.email}.
              </span>
              {verifyMessage && (
                <p className="text-xs text-[#14575C] font-medium mt-1">{verifyMessage}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResendVerification}
              className="press-btn min-h-[36px] px-3 rounded-xl bg-[#F6F0E4] hover:bg-[#E4DAC7] border border-[#1F2A2E]/15 text-xs font-semibold text-[#1F2A2E] cursor-pointer"
            >
              Resend link
            </button>
            <button
              type="button"
              onClick={handleRefreshVerification}
              className="press-btn min-h-[36px] px-3 rounded-xl bg-[#14575C] text-[#F6F0E4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl bg-[#EFE0D5] border border-[#C4653F]/40 px-4 py-3 text-sm text-[#1F2A2E]">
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
          <p className="font-display text-xl font-bold text-[#1F2A2E]">
            No saved trips yet
          </p>
          <p className="text-sm text-[#1F2A2E]/68 max-w-md mx-auto">
            Generate an itinerary in the planner and tap “Save trip” to keep it right here.
          </p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="press-btn min-h-[42px] px-5 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold cursor-pointer"
          >
            Start planning
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trips.map((trip) => (
            <article key={trip.id} className="card-surface rounded-2xl overflow-hidden flex flex-col justify-between">
              <div>
                <DestinationPhoto destination={trip.destination} aspectClass="aspect-[16/7]" />
                <div className="p-5 sm:p-6 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                    <span className="text-[#C4653F]">
                      {trip.startingCity} → {trip.destination}
                    </span>
                    <span aria-hidden="true" className="text-[#1F2A2E]/28">·</span>
                    <span className="text-[#14575C] tabular-nums">
                      {trip.days} day{trip.days > 1 ? 's' : ''}
                    </span>
                    <span aria-hidden="true" className="text-[#1F2A2E]/28">·</span>
                    <span className="text-[#1F2A2E]/68 tabular-nums">
                      {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''}
                    </span>
                    <span aria-hidden="true" className="text-[#1F2A2E]/28">·</span>
                    <span className="capitalize text-[#1F2A2E]/68">{trip.travelStyle}</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F2A2E] leading-snug">
                    {trip.tripTitle}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums text-[#1F2A2E]/78">
                    <span>
                      Est. total: <strong className="text-[#1F2A2E]">{formatInr(trip.totalEstimatedInr)}</strong>
                    </span>
                    <span>
                      Budget: <strong className="text-[#14575C]">{formatInr(trip.budgetInr)}</strong>
                    </span>
                    {trip.isBudgetLow && (
                      <span className="text-[#C4653F] font-semibold">Budget warning</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-[#1F2A2E]/8 space-y-3">
                <BookingLinks destination={trip.destination} compact />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTrip(trip)}
                    className="press-btn flex-1 min-h-[42px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>Open itinerary</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === trip.id}
                    onClick={() => handleDelete(trip.id)}
                    aria-label={`Delete ${trip.tripTitle}`}
                    className="press-btn min-h-[42px] min-w-[42px] rounded-xl bg-[#EDE3D2] hover:bg-[#EFE0D5] border border-[#1F2A2E]/15 text-[#1F2A2E]/70 hover:text-[#C4653F] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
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
          ))}
        </div>
      )}
    </motion.div>
  );
}
