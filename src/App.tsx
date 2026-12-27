import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, sendEmailVerification, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ChevronsDownUp,
  ChevronsUpDown,
  Compass,
  Globe2,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type {
  BudgetAssessment,
  DayPlan,
  TravelStyle,
  TripInput,
  TripItinerary,
  TripPreset,
} from './types';
import { formatInr, getDayTheme } from './data/tripConfig';
import type { PopularRoute } from './data/popularRoutes';
import { auth } from './firebase';
import { saveTripForUser } from './lib/tripsService';
import type { SavedTripRecord } from './lib/tripsService';
import { getUiCopy, loadPreferences, resolveIsDark, savePreferences } from './lib/preferences';
import type { UserPreferences } from './lib/preferences';
import { HomePage } from './components/HomePage';
import { TripWizard } from './components/TripWizard';
import { BudgetBreakdown } from './components/BudgetBreakdown';
import { DayCard } from './components/DayCard';
import { ScrollTimeline } from './components/ScrollTimeline';
import { ItineraryHeroBanner } from './components/ItineraryHeroBanner';
import { PresetStrip } from './components/PresetStrip';
import { PackingLoader } from './components/PackingLoader';
import { AuthModal } from './components/AuthModal';
import { MyTripsPage } from './components/MyTripsPage';
import { PopularRoutesPage } from './components/PopularRoutesPage';
import { SettingsPage } from './components/SettingsPage';
import { LegalModal } from './components/LegalModal';

const GlobeScene = lazy(() => import('./components/GlobeScene'));
const RouteMap3D = lazy(() => import('./components/RouteMap3D'));

const STORAGE_KEY = 'nomado_trip_state_v1';

type ActivePage = 'home' | 'plan' | 'routes' | 'mytrips' | 'settings';

const DEFAULT_INPUT: TripInput = {
  startingCity: 'Mumbai',
  destination: 'Goa',
  days: 4,
  travellers: 2,
  budgetInr: 32000,
  travelStyle: 'relaxed',
  foodPreference: 'Vegetarian',
};

const FOOTER_POPULAR_ROUTES: Array<{ from: string; to: string; days: number; budgetInr: number }> = [
  { from: 'Delhi', to: 'Jaipur', days: 3, budgetInr: 18000 },
  { from: 'Mumbai', to: 'Goa', days: 4, budgetInr: 32000 },
  { from: 'Bengaluru', to: 'Coorg', days: 3, budgetInr: 20000 },
  { from: 'Kolkata', to: 'Darjeeling', days: 4, budgetInr: 28000 },
  { from: 'Delhi', to: 'Manali', days: 4, budgetInr: 26000 },
];

function recomputeAssessment(
  userBudgetInr: number,
  estimatedTotalInr: number,
  prev: BudgetAssessment
): BudgetAssessment {
  const differenceInr = userBudgetInr - estimatedTotalInr;
  const isLow = estimatedTotalInr > userBudgetInr;
  const isTight = !isLow && estimatedTotalInr > userBudgetInr * 0.9;

  if (isLow) {
    return {
      ...prev,
      isLow: true,
      isTight: false,
      userBudgetInr,
      estimatedTotalInr,
      differenceInr,
      headline: `Budget looks too low by about ${formatInr(Math.abs(differenceInr))}`,
      explanation: `Updated estimate totals roughly ${formatInr(estimatedTotalInr)}, which exceeds your ${formatInr(userBudgetInr)} budget. Consider trimming stays, transport, or adjusting your target budget.`,
    };
  }
  if (isTight) {
    return {
      ...prev,
      isLow: false,
      isTight: true,
      userBudgetInr,
      estimatedTotalInr,
      differenceInr,
      headline: `Budget is tight with ${formatInr(differenceInr)} buffer`,
      explanation: `Updated estimate totals roughly ${formatInr(estimatedTotalInr)}, leaving a small buffer within your ${formatInr(userBudgetInr)} budget.`,
    };
  }
  return {
    ...prev,
    isLow: false,
    isTight: false,
    userBudgetInr,
    estimatedTotalInr,
    differenceInr,
    headline: `Budget looks comfortable (${formatInr(differenceInr)} buffer)`,
    explanation: `Updated estimate totals roughly ${formatInr(estimatedTotalInr)}, fitting comfortably inside your ${formatInr(userBudgetInr)} budget.`,
  };
}

interface StoredState {
  tripInput: TripInput;
  itinerary: TripItinerary | null;
}

function loadStoredState(): StoredState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredState;
    if (parsed && parsed.tripInput) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(loadPreferences().theme));
  const copy = getUiCopy(preferences.language);
  const lastAttemptInputRef = useRef<TripInput | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userRefreshTick, setUserRefreshTick] = useState(0);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    mode: 'login' | 'signup';
    reason?: string;
  }>({ open: false, mode: 'login' });
  const [pendingSaveAfterAuth, setPendingSaveAfterAuth] = useState(false);

  const [tripInput, setTripInput] = useState<TripInput>(() => {
    const saved = loadStoredState();
    return saved?.tripInput ?? DEFAULT_INPUT;
  });
  const [itinerary, setItinerary] = useState<TripItinerary | null>(() => {
    const saved = loadStoredState();
    return saved?.itinerary ?? null;
  });
  const [wizardInitialStep, setWizardInitialStep] = useState<1 | 2 | 3>(1);
  const [wizardMountKey, setWizardMountKey] = useState(0);

  const [activeSavedTripId, setActiveSavedTripId] = useState<string | null>(null);
  const [isDirtySinceSave, setIsDirtySinceSave] = useState(false);
  const [isSavingTrip, setIsSavingTrip] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error' | 'verify';
    message: string;
  } | null>(null);
  const [myTripsRefresh, setMyTripsRefresh] = useState(0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [regeneratingDays, setRegeneratingDays] = useState<Record<number, boolean>>({});
  const [dayErrors, setDayErrors] = useState<Record<number, string>>({});
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });
  const [activeDay, setActiveDay] = useState<number>(1);
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  const [editInitialStep, setEditInitialStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Apply language, reduce motion & dark mode preferences globally
  useEffect(() => {
    savePreferences(preferences);
    document.documentElement.lang = preferences.language;
    document.documentElement.classList.toggle('reduce-motion', preferences.reduceMotion);

    const applyTheme = () => {
      const dark = resolveIsDark(preferences.theme);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      const meta = document.getElementById('nomado-theme-color');
      if (meta) {
        meta.setAttribute('content', dark ? '#0F1C1E' : '#EDE3D2');
      }
    };

    applyTheme();

    if (preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => applyTheme();
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [preferences]);

  const toggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: isDark ? 'light' : 'dark',
    }));
  };

  useEffect(() => {
    try {
      const payload: StoredState = { tripInput, itinerary };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [tripInput, itinerary]);

  useEffect(() => {
    if (!isEditSheetOpen && !legalModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsEditSheetOpen(false);
        setLegalModal(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isEditSheetOpen, legalModal]);

  const navigateToPage = (page: ActivePage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    setGenerateError(null);
    window.scrollTo({ top: 0, behavior: preferences.reduceMotion ? 'auto' : 'smooth' });
  };

  const openAuthModal = (mode: 'login' | 'signup' = 'login', reason?: string) => {
    setMobileMenuOpen(false);
    setAuthModalState({ open: true, mode, reason });
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveSavedTripId(null);
      setSaveFeedback(null);
      setMobileMenuOpen(false);
      if (activePage === 'mytrips') {
        setActivePage('home');
      }
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  const performSaveTrip = async (currentUser: User | null = auth.currentUser) => {
    if (!itinerary) return;
    if (!currentUser) {
      setPendingSaveAfterAuth(true);
      openAuthModal('login', 'Log in or sign up to save this trip to My Trips.');
      return;
    }
    if (!currentUser.emailVerified) {
      setSaveFeedback({
        type: 'verify',
        message: 'Please verify your email address before saving trips to your account.',
      });
      return;
    }

    setIsSavingTrip(true);
    setSaveFeedback(null);
    try {
      const tripId = await saveTripForUser(
        tripInput,
        itinerary,
        activeSavedTripId ?? undefined
      );
      setActiveSavedTripId(tripId);
      setIsDirtySinceSave(false);
      setMyTripsRefresh((n) => n + 1);
      setSaveFeedback({
        type: 'success',
        message: activeSavedTripId ? 'Saved trip updated in My Trips.' : 'Trip saved to My Trips.',
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_NOT_VERIFIED') {
        setSaveFeedback({
          type: 'verify',
          message: 'Please verify your email address before saving trips.',
        });
      } else {
        setSaveFeedback({
          type: 'error',
          message: 'Could not save this trip right now. Please try again.',
        });
      }
    } finally {
      setIsSavingTrip(false);
    }
  };

  const handleAuthenticated = () => {
    if (pendingSaveAfterAuth && itinerary) {
      setPendingSaveAfterAuth(false);
      window.setTimeout(() => {
        void performSaveTrip(auth.currentUser);
      }, 250);
    }
  };

  const handleResendVerificationFromSave = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setSaveFeedback({
        type: 'verify',
        message: 'Verification email sent. Click the link in your inbox, then tap Refresh.',
      });
    } catch {
      setSaveFeedback({
        type: 'verify',
        message: 'Could not resend email right now. Please try again in a minute.',
      });
    }
  };

  const handleRefreshVerificationFromSave = async () => {
    if (!user) return;
    await user.reload();
    setUser(auth.currentUser);
    if (auth.currentUser?.emailVerified) {
      await performSaveTrip(auth.currentUser);
    } else {
      setSaveFeedback({
        type: 'verify',
        message: 'Email is not verified yet — please open the link in your inbox first.',
      });
    }
  };

  const handleGenerate = async (input: TripInput) => {
    lastAttemptInputRef.current = input;
    setTripInput(input);
    setGenerateError(null);
    setSaveFeedback(null);
    setActivePage('plan');
    setIsGenerating(true);
    setIsEditSheetOpen(false);
    setDayErrors({});

    window.scrollTo({ top: 0, behavior: 'auto' });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 48000);

    try {
      const response = await fetch('/api/itinerary/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      const rawText = await response.text();
      let data: unknown = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!response.ok) {
        const errPayload = data as { error?: string } | null;
        throw new Error(
          errPayload?.error ||
            'Could not generate your trip plan right now. Your inputs are saved — please tap Retry.'
        );
      }

      const parsed = data as TripItinerary | null;
      if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
        throw new Error(
          'Received an incomplete plan from the server. Your inputs are saved — please tap Retry.'
        );
      }

      setItinerary(parsed);
      setActiveSavedTripId(null);
      setIsDirtySinceSave(false);
      setActiveDay(1);
      setExpandedDays({ 1: true });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setGenerateError(
          'Generating the trip took longer than expected. Your inputs are saved — please tap Retry.'
        );
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Something went wrong while creating the plan. Your inputs are saved — please tap Retry.';
        setGenerateError(message);
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsGenerating(false);
    }
  };

  const handleRegenerateDay = async (dayNumber: number, customInstruction?: string) => {
    if (!itinerary) return;
    const targetDay = itinerary.days.find((d) => d.day === dayNumber);
    if (!targetDay) return;

    setRegeneratingDays((prev) => ({ ...prev, [dayNumber]: true }));
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: true }));
    setDayErrors((prev) => {
      const next = { ...prev };
      delete next[dayNumber];
      return next;
    });

    const otherDays = itinerary.days.filter((d) => d.day !== dayNumber);
    const otherDayTitles = otherDays.map((d) => `Day ${d.day}: ${d.title}`);
    const otherActivities = otherDays.flatMap((d) => [
      d.morning.title,
      d.afternoon.title,
      d.evening.title,
    ]);

    try {
      const response = await fetch('/api/itinerary/regenerate-day', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripInput,
          dayNumber,
          currentDayTitle: targetDay.title,
          otherDayTitles,
          otherActivities,
          customInstruction,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Could not regenerate Day ${dayNumber}.`);
      }

      const newDay = data.day as DayPlan;

      setItinerary((prev) => {
        if (!prev) return prev;
        const oldDay = prev.days.find((d) => d.day === dayNumber);
        const updatedDays = prev.days.map((d) => (d.day === dayNumber ? newDay : d));

        const foodDelta = newDay.estimatedFoodCostInr - (oldDay?.estimatedFoodCostInr || 0);
        const actDelta = newDay.estimatedActivitiesCostInr - (oldDay?.estimatedActivitiesCostInr || 0);
        const transitDelta = newDay.localTransportCostInr - (oldDay?.localTransportCostInr || 0);

        const nextFood = Math.max(0, prev.costBreakdown.foodInr + foodDelta);
        const nextActivities = Math.max(0, prev.costBreakdown.activitiesInr + actDelta);
        const nextTravel = Math.max(0, prev.costBreakdown.travelInr + transitDelta);
        const nextStay = prev.costBreakdown.stayInr;
        const nextTotal = nextTravel + nextStay + nextFood + nextActivities;

        return {
          ...prev,
          days: updatedDays,
          costBreakdown: {
            ...prev.costBreakdown,
            foodInr: nextFood,
            activitiesInr: nextActivities,
            travelInr: nextTravel,
            totalEstimatedInr: nextTotal,
          },
          budgetAssessment: recomputeAssessment(
            tripInput.budgetInr,
            nextTotal,
            prev.budgetAssessment
          ),
        };
      });
      if (activeSavedTripId) {
        setIsDirtySinceSave(true);
        setSaveFeedback(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : `Could not change Day ${dayNumber}. Please retry.`;
      setDayErrors((prev) => ({ ...prev, [dayNumber]: message }));
    } finally {
      setRegeneratingDays((prev) => ({ ...prev, [dayNumber]: false }));
    }
  };

  const openPlannerWithInput = (next: Partial<TripInput>, step: 1 | 2 | 3 = 1) => {
    setGenerateError(null);
    setSaveFeedback(null);
    setItinerary(null);
    setActiveSavedTripId(null);
    setIsDirtySinceSave(false);
    setTripInput((prev) => ({ ...prev, ...next }));
    setWizardInitialStep(step);
    setWizardMountKey((k) => k + 1);
    navigateToPage('plan');
  };

  const handleSelectPreset = (preset: TripPreset) => {
    openPlannerWithInput(
      {
        startingCity: preset.startingCity,
        destination: preset.destination,
        days: preset.days,
        travellers: preset.travellers,
        budgetInr: preset.budgetInr,
        travelStyle: preset.travelStyle,
        foodPreference: preset.foodPreference,
      },
      1
    );
  };

  const handleSelectStyle = (style: TravelStyle) => {
    openPlannerWithInput({ travelStyle: style }, 1);
  };

  const handlePlanPopularRoute = (route: PopularRoute) => {
    openPlannerWithInput(
      {
        startingCity: route.from,
        destination: route.to,
        days: route.suggestedDays,
        budgetInr: route.suggestedBudgetInr,
        travelStyle: route.suggestedStyle,
      },
      1
    );
  };

  const handleOpenSavedTrip = (trip: SavedTripRecord) => {
    setGenerateError(null);
    setSaveFeedback(null);
    setDayErrors({});
    setTripInput(trip.tripInput);
    setItinerary(trip.itinerary);
    setActiveSavedTripId(trip.id);
    setIsDirtySinceSave(false);
    setActiveDay(1);
    setExpandedDays({ 1: true });
    navigateToPage('plan');
  };

  const handleStartNewTrip = () => {
    setItinerary(null);
    setActiveSavedTripId(null);
    setIsDirtySinceSave(false);
    setSaveFeedback(null);
    setGenerateError(null);
    setDayErrors({});
    setWizardInitialStep(1);
    setWizardMountKey((k) => k + 1);
    navigateToPage('plan');
  };

  const openEditSheet = (step: 1 | 2 | 3 = 1) => {
    setEditInitialStep(step);
    setIsEditSheetOpen(true);
  };

  const jumpToDay = (dayNumber: number) => {
    setActiveDay(dayNumber);
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: true }));
    window.setTimeout(() => {
      const el = document.getElementById(`day-card-${dayNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: preferences.reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }, 60);
  };

  const allExpanded = itinerary
    ? itinerary.days.every((d) => Boolean(expandedDays[d.day]))
    : false;

  const toggleAllDays = () => {
    if (!itinerary) return;
    if (allExpanded) {
      setExpandedDays({});
    } else {
      const next: Record<number, boolean> = {};
      itinerary.days.forEach((d) => {
        next[d.day] = true;
      });
      setExpandedDays(next);
    }
  };

  const userDisplayLabel =
    (userRefreshTick >= 0 && user?.displayName?.split(' ')[0]) ||
    preferences.guestName?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Account';

  const navItems: Array<{ id: ActivePage; label: string }> = [
    { id: 'home', label: copy.navHome },
    { id: 'plan', label: copy.navPlan },
    { id: 'routes', label: copy.navRoutes },
    { id: 'mytrips', label: copy.navMyTrips },
  ];

  return (
    <MotionConfig reducedMotion={preferences.reduceMotion ? 'always' : 'user'}>
      <div className="min-h-screen flex flex-col bg-[#EDE3D2] text-[#1F2A2E] overflow-x-clip">
        {/* Sticky Editorial Header (Light Cream #F6F0E4 — no pure white) */}
        <header className="sticky top-0 z-30 h-16 bg-[#F6F0E4]/96 border-b border-[#1F2A2E]/12 print:hidden">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            {/* Left: Logo */}
            <button
              type="button"
              onClick={() => navigateToPage('home')}
              className="press-btn inline-flex items-center gap-2 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#1F2A2E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-xl bg-[#14575C] text-[#F6F0E4] flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <span>Nomado</span>
            </button>

            {/* Center: Desktop Navigation */}
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToPage(item.id)}
                    className={`press-btn min-h-[38px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#CFDCCF] text-[#14575C]'
                        : 'text-[#1F2A2E]/78 hover:text-[#1F2A2E] hover:bg-[#EDE3D2]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right: Theme Toggle + Settings + Auth + Mobile Menu Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="press-btn inline-flex min-h-[38px] min-w-[38px] rounded-xl items-center justify-center bg-[#EDE3D2] border border-[#1F2A2E]/14 text-[#1F2A2E]/82 hover:text-[#1F2A2E] hover:bg-[#CFDCCF] cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4 text-[#D9825F]" /> : <Moon className="w-4 h-4 text-[#14575C]" />}
              </button>

              <button
                type="button"
                onClick={() => navigateToPage('settings')}
                aria-label={copy.navSettings}
                title={copy.navSettings}
                className={`press-btn hidden sm:inline-flex min-h-[38px] min-w-[38px] rounded-xl items-center justify-center border cursor-pointer ${
                  activePage === 'settings'
                    ? 'bg-[#CFDCCF] border-[#14575C]/30 text-[#14575C]'
                    : 'bg-[#EDE3D2] border-[#1F2A2E]/14 text-[#1F2A2E]/78 hover:text-[#1F2A2E] hover:bg-[#CFDCCF]'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>

              {authReady && user ? (
                <div className="hidden sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateToPage('settings')}
                    className="press-btn inline-flex items-center gap-2 min-h-[38px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/14 text-[#1F2A2E] text-xs font-semibold whitespace-nowrap cursor-pointer hover:bg-[#CFDCCF]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#14575C] text-[#F6F0E4] flex items-center justify-center text-[11px] font-bold">
                      {userDisplayLabel.charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[96px] truncate">{userDisplayLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label={copy.navLogout}
                    title={copy.navLogout}
                    className="press-btn min-h-[38px] px-3 rounded-xl bg-[#EDE3D2] hover:bg-[#EFE0D5] border border-[#1F2A2E]/14 text-[#1F2A2E]/82 hover:text-[#C4653F] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">{copy.navLogout}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="press-btn hidden sm:inline-flex min-h-[38px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{copy.navLogin}</span>
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="press-btn md:hidden min-h-[40px] min-w-[40px] rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] flex items-center justify-center cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Slide-Down Navigation Menu */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                aria-label="Mobile navigation"
                className="md:hidden absolute top-16 left-0 right-0 bg-[#F6F0E4] border-b border-[#1F2A2E]/14 shadow-lg px-4 py-4 space-y-1.5 z-40"
              >
                {navItems.map((item) => {
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToPage(item.id)}
                      className={`press-btn w-full text-left min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#14575C] text-[#F6F0E4]'
                          : 'text-[#1F2A2E] hover:bg-[#EDE3D2]'
                      }`}
                    >
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigateToPage('settings')}
                  className={`press-btn w-full text-left min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                    activePage === 'settings'
                      ? 'bg-[#14575C] text-[#F6F0E4]'
                      : 'text-[#1F2A2E] hover:bg-[#EDE3D2]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>{copy.navSettings}</span>
                </button>
                <div className="pt-2 mt-2 border-t border-[#1F2A2E]/12">
                  {authReady && user ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="press-btn w-full min-h-[44px] px-4 rounded-xl bg-[#EDE3D2] border border-[#C4653F]/40 text-[#C4653F] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{copy.navLogout} ({userDisplayLabel})</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="press-btn w-full min-h-[44px] px-4 rounded-xl bg-[#14575C] text-[#F6F0E4] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{copy.navLogin} / Sign up</span>
                    </button>
                  )}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        {/* Full-screen Loading Overlay */}
        <AnimatePresence>
          {isGenerating && (
            <PackingLoader
              startingCity={tripInput.startingCity}
              destination={tripInput.destination}
              days={tripInput.days}
              reduceMotion={preferences.reduceMotion}
              isDark={isDark}
            />
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 w-full">
          {generateError && activePage === 'plan' && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
              <div
                role="alert"
                className="rounded-2xl bg-[#EFE0D5] border border-[#C4653F]/40 p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-[#1F2A2E]"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <AlertCircle className="w-5 h-5 text-[#C4653F] shrink-0 mt-0.5" />
                  <div className="text-sm leading-relaxed">
                    <span className="font-semibold">Could not create itinerary.</span>{' '}
                    {generateError}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleGenerate(lastAttemptInputRef.current ?? tripInput)}
                    className="press-btn min-h-[36px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGenerateError(null)}
                    aria-label="Dismiss error"
                    className="p-1.5 text-[#1F2A2E]/60 hover:text-[#1F2A2E] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {activePage === 'home' ? (
              <motion.div
                key="home-page"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <HomePage
                  copy={copy}
                  reduceMotion={preferences.reduceMotion}
                  isDark={isDark}
                  onQuickSearch={(params) => openPlannerWithInput(params, 2)}
                  onSelectPreset={handleSelectPreset}
                  onSelectStyle={handleSelectStyle}
                  onOpenRoutes={() => navigateToPage('routes')}
                  onOpenPlanner={() => navigateToPage('plan')}
                />
              </motion.div>
            ) : activePage === 'routes' ? (
              <PopularRoutesPage
                key="routes-page"
                onPlanRoute={handlePlanPopularRoute}
                reduceMotion={preferences.reduceMotion}
              />
            ) : activePage === 'mytrips' ? (
              <MyTripsPage
                key="mytrips-page"
                user={user}
                authReady={authReady}
                onRequestAuth={(mode, reason) => openAuthModal(mode, reason)}
                onOpenTrip={handleOpenSavedTrip}
                onGoToPlanner={() => navigateToPage('plan')}
                refreshSignal={myTripsRefresh}
              />
            ) : activePage === 'settings' ? (
              <SettingsPage
                key="settings-page"
                user={user}
                authReady={authReady}
                preferences={preferences}
                onUpdatePreferences={setPreferences}
                onRequestAuth={(mode, reason) => openAuthModal(mode, reason)}
                onLogout={handleLogout}
                onUserUpdated={() => {
                  setUser(auth.currentUser);
                  setUserRefreshTick((t) => t + 1);
                }}
              />
            ) : !itinerary ? (
              /* Plan View: Centered 3D Earth Globe (no clipping) + 3-Step Wizard */
              <motion.div
                key="plan-form-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                  {/* Left: Properly Framed, Centered Earth Globe facing India */}
                  <div className="lg:col-span-5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
                    <div className="card-surface rounded-3xl w-full p-4 sm:p-6 flex flex-col items-center gap-3">
                      <div className="w-full max-w-[340px] sm:max-w-[380px] aspect-square">
                        <Suspense
                          fallback={
                            <div className="w-full h-full flex items-center justify-center">
                              <Globe2 className="w-20 h-20 text-[#14575C]/25" />
                            </div>
                          }
                        >
                          <GlobeScene
                            startingCity={tripInput.startingCity}
                            destination={tripInput.destination}
                            mode="hero"
                            reduceMotion={preferences.reduceMotion}
                            isDark={isDark}
                          />
                        </Suspense>
                      </div>

                      <div className="text-center space-y-1 pt-1">
                        <p className="text-sm font-semibold text-[#1F2A2E]">
                          <span className="text-[#14575C]">{tripInput.startingCity || 'Origin'}</span>{' '}
                          <span className="text-[#C4653F]">→</span>{' '}
                          <span className="text-[#C4653F]">{tripInput.destination || 'Destination'}</span>
                        </p>
                        <p className="text-xs text-[#1F2A2E]/58">
                          Drag to rotate the globe. Route updates live as you edit cities.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right: 3-Step Trip Wizard Card */}
                  <div className="lg:col-span-7 card-surface-strong rounded-3xl p-5 sm:p-8">
                    <TripWizard
                      key={wizardMountKey}
                      value={tripInput}
                      onChange={setTripInput}
                      onSubmit={handleGenerate}
                      isLoading={isGenerating}
                      initialStep={wizardInitialStep}
                      serverError={generateError}
                      onRetry={() => void handleGenerate(lastAttemptInputRef.current ?? tripInput)}
                      isDark={isDark}
                    />
                  </div>
                </div>

                <PresetStrip
                  onSelectPreset={handleSelectPreset}
                  onViewAllRoutes={() => navigateToPage('routes')}
                  disabled={isGenerating}
                />
              </motion.div>
            ) : (
              /* Redesigned Planned Trip View */
              <motion.div
                key="results-view"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-14 space-y-8"
              >
                {/* Parallax Real Destination Photo + Trip Summary + Actions + Official Booking Links */}
                <ItineraryHeroBanner
                  tripInput={tripInput}
                  itinerary={itinerary}
                  reduceMotion={preferences.reduceMotion}
                  isSavingTrip={isSavingTrip}
                  activeSavedTripId={activeSavedTripId}
                  isDirtySinceSave={isDirtySinceSave}
                  saveFeedback={saveFeedback}
                  onSaveTrip={() => void performSaveTrip()}
                  onEditTrip={() => openEditSheet(1)}
                  onNewTrip={handleStartNewTrip}
                  onOpenMyTrips={() => navigateToPage('mytrips')}
                  onResendVerification={() => void handleResendVerificationFromSave()}
                  onRefreshVerification={() => void handleRefreshVerificationFromSave()}
                />

                {/* 3D Route Map with animated plane or train */}
                <Suspense
                  fallback={
                    <div className="card-surface rounded-2xl h-[260px] flex items-center justify-center text-sm text-[#1F2A2E]/65">
                      Loading 3D route map...
                    </div>
                  }
                >
                  <RouteMap3D
                    startingCity={tripInput.startingCity}
                    destination={tripInput.destination}
                    suggestedTransportMode={itinerary.suggestedTransportMode}
                    reduceMotion={preferences.reduceMotion}
                    isDark={isDark}
                  />
                </Suspense>

                {/* Animated Budget Meter & Donut Chart */}
                <BudgetBreakdown
                  costBreakdown={itinerary.costBreakdown}
                  budgetAssessment={itinerary.budgetAssessment}
                  travellers={tripInput.travellers}
                  days={itinerary.days.length}
                  isDark={isDark}
                  reduceMotion={preferences.reduceMotion}
                  onEditBudget={() => openEditSheet(2)}
                />

                {/* Scroll-Drawn Timeline with 3D Unfolding Day Cards */}
                <section id="days" className="scroll-mt-20 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E]">
                        Your itinerary timeline
                      </h2>
                      <p className="text-sm text-[#1F2A2E]/68 mt-0.5">
                        Scroll to trace the journey. Tap any day to unfold morning, afternoon, evening, food, stay, and travel.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleAllDays}
                      className="press-btn self-start sm:self-auto min-h-[38px] px-3.5 rounded-xl bg-[#F6F0E4] hover:bg-[#E4DAC7] border border-[#1F2A2E]/15 text-xs sm:text-sm font-semibold text-[#1F2A2E] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap print:hidden"
                    >
                      {allExpanded ? (
                        <>
                          <ChevronsDownUp className="w-4 h-4 text-[#C4653F]" />
                          <span>Collapse all</span>
                        </>
                      ) : (
                        <>
                          <ChevronsUpDown className="w-4 h-4 text-[#14575C]" />
                          <span>Expand all</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Day Jump Tabs */}
                  <div
                    className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 print:hidden"
                    role="tablist"
                    aria-label="Jump to day"
                  >
                    {itinerary.days.map((day) => {
                      const theme = getDayTheme(day.day);
                      const isActive = activeDay === day.day;
                      const activeBg = isDark
                        ? day.day % 2 === 0
                          ? '#D9825F'
                          : '#4FA3A5'
                        : theme.accentHex;
                      return (
                        <button
                          key={day.day}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => jumpToDay(day.day)}
                          style={
                            isActive
                              ? { backgroundColor: activeBg, color: isDark ? '#0F1C1E' : '#F6F0E4' }
                              : undefined
                          }
                          className={`press-btn min-h-[38px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                            isActive
                              ? 'border-transparent'
                              : 'bg-[#F6F0E4] text-[#1F2A2E]/80 border-[#1F2A2E]/14 hover:bg-[#E4DAC7]'
                          }`}
                        >
                          Day {day.day}
                        </button>
                      );
                    })}
                  </div>

                  <ScrollTimeline isDark={isDark} reduceMotion={preferences.reduceMotion}>
                    {itinerary.days.map((day) => (
                      <DayCard
                        key={`${day.day}-${day.title}`}
                        day={day}
                        totalDays={itinerary.days.length}
                        stayHint={itinerary.costBreakdown.stayNote}
                        isExpanded={Boolean(expandedDays[day.day])}
                        onToggleExpand={() =>
                          setExpandedDays((prev) => ({ ...prev, [day.day]: !prev[day.day] }))
                        }
                        isRegenerating={Boolean(regeneratingDays[day.day])}
                        onRegenerateDay={handleRegenerateDay}
                        error={dayErrors[day.day] || null}
                        isDark={isDark}
                        reduceMotion={preferences.reduceMotion}
                      />
                    ))}
                  </ScrollTimeline>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Complete Editorial Footer — Dark Teal #0E3B3F with Cream Text */}
        <footer className="border-t border-[#14575C]/40 bg-[#0E3B3F] text-[#F6F0E4] print:hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* About */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => navigateToPage('home')}
                  className="inline-flex items-center gap-2 font-display text-xl font-extrabold text-[#F6F0E4] cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#14575C] text-[#F6F0E4] border border-[#F6F0E4]/20 flex items-center justify-center">
                    <Compass className="w-3.5 h-3.5" />
                  </span>
                  <span>Nomado</span>
                </button>
                <p className="text-sm text-[#CFDCCF]/90 leading-relaxed max-w-xs">
                  A calm, practical trip planner for journeys across India. All prices, distances, and travel times are approximate estimates — verify before booking.
                </p>
              </div>

              {/* Quick Links */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#F6F0E4]">Quick links</h3>
                <ul className="space-y-2 text-sm text-[#CFDCCF]/90">
                  <li>
                    <button type="button" onClick={() => navigateToPage('home')} className="hover:text-[#DF9576] transition-colors cursor-pointer">
                      Home
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigateToPage('plan')} className="hover:text-[#DF9576] transition-colors cursor-pointer">
                      Plan a trip
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigateToPage('routes')} className="hover:text-[#DF9576] transition-colors cursor-pointer">
                      Popular routes
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigateToPage('mytrips')} className="hover:text-[#DF9576] transition-colors cursor-pointer">
                      My Trips
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigateToPage('settings')} className="hover:text-[#DF9576] transition-colors cursor-pointer">
                      Settings
                    </button>
                  </li>
                </ul>
              </div>

              {/* Popular Routes */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#F6F0E4]">Popular routes</h3>
                <ul className="space-y-2 text-sm text-[#CFDCCF]/90">
                  {FOOTER_POPULAR_ROUTES.map((r) => (
                    <li key={`${r.from}-${r.to}`}>
                      <button
                        type="button"
                        onClick={() =>
                          openPlannerWithInput(
                            {
                              startingCity: r.from,
                              destination: r.to,
                              days: r.days,
                              budgetInr: r.budgetInr,
                            },
                            1
                          )
                        }
                        className="hover:text-[#DF9576] transition-colors cursor-pointer"
                      >
                        {r.from} → {r.to}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Contact & Legal */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#F6F0E4]">Contact</h3>
                <a
                  href="mailto:hello@nomado.app"
                  className="inline-flex items-center gap-2 text-sm text-[#DF9576] font-medium hover:underline"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>hello@nomado.app</span>
                </a>
                <p className="text-xs text-[#CFDCCF]/80 leading-relaxed">
                  Questions or route suggestions? Send a note anytime.
                </p>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#F6F0E4]/14 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#CFDCCF]/80">
              <span>© {new Date().getFullYear()} Nomado. All rights reserved.</span>
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-[#DF9576] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-[#DF9576] transition-colors cursor-pointer"
                >
                  Terms of Use
                </button>
              </div>
            </div>
          </div>
        </footer>

        {/* Auth Modal with floating 3D compass */}
        <AnimatePresence>
          {authModalState.open && (
            <AuthModal
              initialMode={authModalState.mode}
              reasonMessage={authModalState.reason}
              reduceMotion={preferences.reduceMotion}
              isDark={isDark}
              onClose={() => {
                setAuthModalState((prev) => ({ ...prev, open: false }));
                setPendingSaveAfterAuth(false);
              }}
              onAuthenticated={handleAuthenticated}
            />
          )}
        </AnimatePresence>

        {/* Legal Modal */}
        <AnimatePresence>
          {legalModal && (
            <LegalModal kind={legalModal} onClose={() => setLegalModal(null)} />
          )}
        </AnimatePresence>

        {/* Edit Trip Modal / Bottom Sheet */}
        <AnimatePresence>
          {isEditSheetOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F2A2E]/45 p-0 sm:p-4 print:hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="nomado-edit-title"
            >
              <div
                className="absolute inset-0"
                onClick={() => !isGenerating && setIsEditSheetOpen(false)}
              />
              <motion.div
                initial={{ y: 28, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 18, opacity: 0 }}
                transition={{ duration: 0.24 }}
                className="relative w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-[#F6F0E4] border border-[#1F2A2E]/14 shadow-2xl rounded-t-3xl sm:rounded-2xl p-5 sm:p-7"
              >
                <div className="w-10 h-1 bg-[#1F2A2E]/18 rounded-full mx-auto mb-4 sm:hidden" />
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 id="nomado-edit-title" className="font-display text-xl font-bold text-[#1F2A2E]">
                      Edit your Nomado trip
                    </h2>
                    <p className="text-xs text-[#1F2A2E]/68 mt-0.5">
                      Update any step and regenerate your itinerary.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditSheetOpen(false)}
                    aria-label="Close edit dialog"
                    className="press-btn min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[#1F2A2E]/65 hover:bg-[#EDE3D2] hover:text-[#1F2A2E] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <TripWizard
                  value={tripInput}
                  onChange={setTripInput}
                  onSubmit={handleGenerate}
                  isLoading={isGenerating}
                  submitLabel="Regenerate trip"
                  onCancel={() => setIsEditSheetOpen(false)}
                  initialStep={editInitialStep}
                  serverError={generateError}
                  onRetry={() => void handleGenerate(lastAttemptInputRef.current ?? tripInput)}
                  isDark={isDark}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
