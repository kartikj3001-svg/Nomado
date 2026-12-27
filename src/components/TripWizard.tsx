import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { TravelStyle, TripInput } from '../types';
import {
  FOOD_PREFERENCE_CARDS,
  FOOD_PREFERENCE_OPTIONS,
  TRAVEL_STYLE_OPTIONS,
  formatInr,
} from '../data/tripConfig';
import {
  POPULAR_CITIES,
  estimateDistanceKm,
  resolveCityCoords,
} from '../data/cityCoords';
import { FoodIllustration } from './FoodIllustrations';
import { DestinationPhoto } from './DestinationPhoto';

interface TripWizardProps {
  value: TripInput;
  onChange: (next: TripInput) => void;
  onSubmit: (input: TripInput) => void;
  isLoading: boolean;
  onCancel?: () => void;
  submitLabel?: string;
  initialStep?: 1 | 2 | 3;
  serverError?: string | null;
  onRetry?: () => void;
  isDark?: boolean;
}

const STEPS: Array<{ id: 1 | 2 | 3; label: string }> = [
  { id: 1, label: 'Where' },
  { id: 2, label: 'Who & Budget' },
  { id: 3, label: 'Style' },
];

const QUICK_ROUTES: Array<{ from: string; to: string }> = [
  { from: 'Mumbai', to: 'Goa' },
  { from: 'Delhi', to: 'Jaipur' },
  { from: 'Bengaluru', to: 'Coorg' },
  { from: 'Kolkata', to: 'Darjeeling' },
];

const BUDGET_SLIDER_MIN = 5000;
const BUDGET_SLIDER_MAX = 200000;
const BUDGET_CHIPS = [12000, 25000, 45000, 75000, 120000];

export function TripWizard({
  value,
  onChange,
  onSubmit,
  isLoading,
  onCancel,
  submitLabel = 'Build my itinerary',
  initialStep = 1,
  serverError = null,
  onRetry,
  isDark = false,
}: TripWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [direction, setDirection] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const isCustomFoodInitial =
    value.foodPreference !== '' &&
    !FOOD_PREFERENCE_OPTIONS.includes(value.foodPreference);
  const [showCustomFood, setShowCustomFood] = useState(isCustomFoodInitial);

  const distanceKm = useMemo(() => {
    if (!value.startingCity.trim() || !value.destination.trim()) return 0;
    const a = resolveCityCoords(value.startingCity, [19.076, 72.8777]);
    const b = resolveCityCoords(value.destination, [15.2993, 74.124]);
    return estimateDistanceKm(a, b);
  }, [value.startingCity, value.destination]);

  const updateField = <K extends keyof TripInput>(key: K, fieldValue: TripInput[K]) => {
    setError(null);
    onChange({ ...value, [key]: fieldValue });
  };

  const handleStepCount = (key: 'days' | 'travellers', delta: number, min: number, max: number) => {
    updateField(key, Math.min(max, Math.max(min, value[key] + delta)));
  };

  const goToStep = (nextStep: 1 | 2 | 3) => {
    if (nextStep === step) return;
    if (nextStep > 1 && (!value.startingCity.trim() || !value.destination.trim())) {
      setError('Please enter both your starting city and destination first.');
      return;
    }
    if (nextStep > 2 && (!Number.isFinite(value.budgetInr) || value.budgetInr < 500)) {
      setError('Please set a total budget of at least ₹500.');
      return;
    }
    setError(null);
    setDirection(nextStep > step ? 1 : -1);
    setStep(nextStep);
  };

  const handleNext = () => {
    if (step === 1) goToStep(2);
    else if (step === 2) goToStep(3);
  };

  const handleBack = () => {
    if (step === 3) goToStep(2);
    else if (step === 2) goToStep(1);
  };

  const handleSwapCities = () => {
    setError(null);
    onChange({
      ...value,
      startingCity: value.destination,
      destination: value.startingCity,
    });
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.startingCity.trim() || !value.destination.trim()) {
      setStep(1);
      setError('Please enter both a starting city and destination.');
      return;
    }
    if (!Number.isFinite(value.budgetInr) || value.budgetInr < 500) {
      setStep(2);
      setError('Please set a total budget of at least ₹500.');
      return;
    }
    if (!value.foodPreference.trim()) {
      setError('Please pick a food preference or add a custom note.');
      return;
    }
    setError(null);
    onSubmit({
      ...value,
      startingCity: value.startingCity.trim(),
      destination: value.destination.trim(),
      foodPreference: value.foodPreference.trim(),
    });
  };

  const perPerson = value.travellers > 0 ? value.budgetInr / value.travellers : value.budgetInr;
  const perDay = value.days > 0 ? value.budgetInr / value.days : value.budgetInr;
  const perPersonPerDay =
    value.days > 0 && value.travellers > 0
      ? value.budgetInr / (value.days * value.travellers)
      : value.budgetInr;

  const sliderClamped = Math.min(
    BUDGET_SLIDER_MAX,
    Math.max(BUDGET_SLIDER_MIN, value.budgetInr || BUDGET_SLIDER_MIN)
  );
  const sliderPct =
    ((sliderClamped - BUDGET_SLIDER_MIN) / (BUDGET_SLIDER_MAX - BUDGET_SLIDER_MIN)) * 100;
  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <form onSubmit={handleFinalSubmit} noValidate className="space-y-6">
      {/* Progress Bar & Step Indicators */}
      <div className="space-y-3">
        <div className="relative h-1.5 w-full rounded-full bg-[#1F2A2E]/12 overflow-hidden">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-[#14575C]"
            initial={false}
            animate={{ width: `${Math.max(12, progressPct)}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isComplete = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => goToStep(s.id)}
                className={`press-btn flex items-center justify-center sm:justify-start gap-2 min-h-[38px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? 'bg-[#CFDCCF] text-[#14575C] border-[#14575C]/30'
                    : isComplete
                      ? 'text-[#14575C] hover:bg-[#EDE3D2] border-transparent'
                      : 'text-[#1F2A2E]/52 hover:text-[#1F2A2E]/82 border-transparent'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    isActive
                      ? 'bg-[#14575C] text-[#F6F0E4]'
                      : isComplete
                        ? 'bg-[#14575C]/18 text-[#14575C]'
                        : 'bg-[#1F2A2E]/12 text-[#1F2A2E]/58'
                  }`}
                >
                  {isComplete ? <Check className="w-3 h-3" /> : s.id}
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Body */}
      <div className="min-h-[250px] overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: direction * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 20 }}
              transition={{ duration: 0.24 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E] leading-tight">
                  Where are we headed?
                </h2>
                <p className="text-sm text-[#1F2A2E]/70 mt-1">
                  Enter two cities to see the route drawn on the globe.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                <div>
                  <label
                    htmlFor="nomado-start"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#14575C] mb-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Starting city
                  </label>
                  <input
                    id="nomado-start"
                    list="nomado-cities-list"
                    type="text"
                    value={value.startingCity}
                    onChange={(e) => updateField('startingCity', e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-[15px] font-medium focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15 transition-colors"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSwapCities}
                  aria-label="Swap starting city and destination"
                  className="press-btn self-center sm:self-end min-h-[46px] min-w-[46px] rounded-xl bg-[#EDE3D2] hover:bg-[#CFDCCF] border border-[#1F2A2E]/16 text-[#C4653F] flex items-center justify-center cursor-pointer mx-auto"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>

                <div>
                  <label
                    htmlFor="nomado-dest"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#C4653F] mb-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Destination
                  </label>
                  <input
                    id="nomado-dest"
                    list="nomado-cities-list"
                    type="text"
                    value={value.destination}
                    onChange={(e) => updateField('destination', e.target.value)}
                    placeholder="e.g. Goa, Jaipur, Leh"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-[15px] font-medium focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15 transition-colors"
                  />
                </div>

                <datalist id="nomado-cities-list">
                  {POPULAR_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              {distanceKm > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#CFDCCF]/65 border border-[#14575C]/16 text-xs sm:text-sm text-[#1F2A2E]/85">
                  <span>
                    Approx. air corridor:{' '}
                    <strong className="text-[#1F2A2E] font-semibold tabular-nums">
                      ~{distanceKm.toLocaleString('en-IN')} km
                    </strong>
                  </span>
                  <span className="text-[#14575C] font-semibold">
                    {value.startingCity} → {value.destination}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#1F2A2E]/62">Quick picks</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_ROUTES.map((r) => {
                    const active =
                      value.startingCity.toLowerCase() === r.from.toLowerCase() &&
                      value.destination.toLowerCase() === r.to.toLowerCase();
                    return (
                      <button
                        key={`${r.from}-${r.to}`}
                        type="button"
                        onClick={() => {
                          setError(null);
                          onChange({ ...value, startingCity: r.from, destination: r.to });
                        }}
                        className={`press-btn min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#14575C] border-transparent text-[#F6F0E4]'
                            : 'bg-[#EDE3D2] border-[#1F2A2E]/14 text-[#1F2A2E]/84 hover:bg-[#CFDCCF]'
                        }`}
                      >
                        {r.from} → {r.to}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: direction * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 20 }}
              transition={{ duration: 0.24 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E] leading-tight">
                  Who’s going &amp; what’s the budget?
                </h2>
                <p className="text-sm text-[#1F2A2E]/70 mt-1">
                  Set your total target budget in INR for everyone combined.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/14 p-3.5">
                  <span className="block text-xs font-medium text-[#1F2A2E]/68 mb-2">
                    Number of days
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleStepCount('days', -1, 1, 10)}
                      disabled={value.days <= 1}
                      aria-label="Decrease days"
                      className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/14 disabled:opacity-35 text-[#1F2A2E] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-display text-2xl font-bold text-[#1F2A2E] tabular-nums">
                      {value.days}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStepCount('days', 1, 1, 10)}
                      disabled={value.days >= 10}
                      aria-label="Increase days"
                      className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/14 disabled:opacity-35 text-[#1F2A2E] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/14 p-3.5">
                  <span className="block text-xs font-medium text-[#1F2A2E]/68 mb-2">
                    Travellers
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleStepCount('travellers', -1, 1, 20)}
                      disabled={value.travellers <= 1}
                      aria-label="Decrease travellers"
                      className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/14 disabled:opacity-35 text-[#1F2A2E] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-display text-2xl font-bold text-[#1F2A2E] tabular-nums">
                      {value.travellers}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStepCount('travellers', 1, 1, 20)}
                      disabled={value.travellers >= 20}
                      aria-label="Increase travellers"
                      className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/14 disabled:opacity-35 text-[#1F2A2E] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/14 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <label htmlFor="nomado-budget-num" className="block text-xs font-medium text-[#1F2A2E]/68">
                      Total budget (INR)
                    </label>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-[#14575C] font-display text-2xl font-bold">₹</span>
                      <input
                        id="nomado-budget-num"
                        type="number"
                        inputMode="numeric"
                        min={500}
                        step={500}
                        value={value.budgetInr || ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          updateField('budgetInr', raw === '' ? 0 : Math.max(0, Math.round(Number(raw))));
                        }}
                        className="w-36 bg-transparent font-display text-3xl sm:text-4xl font-bold text-[#1F2A2E] tabular-nums focus:outline-none focus:border-b focus:border-[#14575C]"
                      />
                    </div>
                  </div>
                  <div className="text-left sm:text-right space-y-0.5 tabular-nums">
                    <div className="text-sm font-semibold text-[#14575C]">
                      {formatInr(perPerson)} / person
                    </div>
                    <div className="text-xs text-[#1F2A2E]/65">
                      {formatInr(perDay)} / day · {formatInr(perPersonPerDay)} / person / day
                    </div>
                  </div>
                </div>

                <div>
                  <input
                    type="range"
                    aria-label="Total trip budget in INR"
                    min={BUDGET_SLIDER_MIN}
                    max={BUDGET_SLIDER_MAX}
                    step={1000}
                    value={sliderClamped}
                    onChange={(e) => updateField('budgetInr', Number(e.target.value))}
                    style={{
                      background: `linear-gradient(90deg, ${isDark ? '#4FA3A5' : '#14575C'} ${sliderPct}%, ${isDark ? 'rgba(237,227,210,0.18)' : 'rgba(31,42,46,0.16)'} ${sliderPct}%)`,
                    }}
                    className="nomado-slider w-full"
                  />
                  <div className="flex justify-between text-[11px] text-[#1F2A2E]/58 tabular-nums mt-1.5">
                    <span>₹5,000</span>
                    <span>₹1,00,000</span>
                    <span>₹2,00,000+</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {BUDGET_CHIPS.map((amt) => {
                    const active = value.budgetInr === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => updateField('budgetInr', amt)}
                        className={`press-btn min-h-[34px] px-3 rounded-xl text-xs font-semibold tabular-nums border cursor-pointer ${
                          active
                            ? 'bg-[#14575C] text-[#F6F0E4] border-transparent'
                            : 'bg-[#F6F0E4] border-[#1F2A2E]/14 text-[#1F2A2E]/84 hover:bg-[#CFDCCF]'
                        }`}
                      >
                        {formatInr(amt)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: direction * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 20 }}
              transition={{ duration: 0.24 }}
              className="space-y-6"
            >
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E] leading-tight">
                  Pick your travel style &amp; food
                </h2>
                <p className="text-sm text-[#1F2A2E]/70 mt-1">
                  Tunes the daily pacing, activities, and local meal picks.
                </p>
              </div>

              {/* Travel Style Cards with Real Photographs */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#1F2A2E]/78">
                  Travel style
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {TRAVEL_STYLE_OPTIONS.map((option) => {
                    const selected = value.travelStyle === option.value;
                    return (
                      <div
                        key={option.value}
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected}
                        onClick={() => updateField('travelStyle', option.value as TravelStyle)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            updateField('travelStyle', option.value as TravelStyle);
                          }
                        }}
                        className={`group relative w-full text-left rounded-2xl overflow-hidden border transition-all cursor-pointer bg-[#EDE3D2] ${
                          selected
                            ? 'border-[#14575C] ring-2 ring-[#14575C]/30'
                            : 'border-[#1F2A2E]/14 hover:border-[#14575C]/45'
                        }`}
                      >
                        <div className="relative">
                          <DestinationPhoto
                            destination={option.photoPlace}
                            query={option.photoQuery}
                            aspectClass="aspect-[16/9]"
                          />
                          {selected && (
                            <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#14575C] text-[#F6F0E4] flex items-center justify-center shadow z-10">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="p-3 bg-[#F6F0E4]">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-base font-bold text-[#1F2A2E]">
                              {option.label}
                            </span>
                            <span className="text-[11px] font-semibold text-[#C4653F]">
                              {option.tagline}
                            </span>
                          </div>
                          <p className="text-xs text-[#1F2A2E]/70 leading-relaxed mt-0.5">
                            {option.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Food Preference Cards */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-xs font-semibold text-[#1F2A2E]/78">
                    Food preference
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showCustomFood;
                      setShowCustomFood(next);
                      if (!next && !FOOD_PREFERENCE_OPTIONS.includes(value.foodPreference)) {
                        updateField('foodPreference', FOOD_PREFERENCE_OPTIONS[0]);
                      }
                    }}
                    className="text-xs font-semibold text-[#14575C] hover:underline cursor-pointer"
                  >
                    {showCustomFood ? 'Choose from cards' : 'Add custom note'}
                  </button>
                </div>

                {showCustomFood ? (
                  <input
                    type="text"
                    value={value.foodPreference}
                    onChange={(e) => updateField('foodPreference', e.target.value)}
                    placeholder="e.g. Pure veg, no onion or garlic, gluten-free"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-sm focus:outline-none focus:border-[#14575C]"
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {FOOD_PREFERENCE_CARDS.map((card) => {
                      const selected = value.foodPreference === card.value;
                      return (
                        <button
                          key={card.value}
                          type="button"
                          onClick={() => updateField('foodPreference', card.value)}
                          aria-pressed={selected}
                          className={`press-btn text-left rounded-xl p-3 border ${card.bgClass} flex items-center gap-3 min-h-[68px] cursor-pointer ${
                            selected
                              ? 'border-[#14575C] ring-2 ring-[#14575C]/25'
                              : 'border-[#1F2A2E]/12 hover:border-[#14575C]/35'
                          }`}
                        >
                          <FoodIllustration iconKey={card.iconKey} />
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-sm font-bold text-[#1F2A2E] leading-snug">
                              {card.label}
                            </div>
                            <div className="text-[11px] text-[#1F2A2E]/68 leading-snug mt-0.5">
                              {card.subtitle}
                            </div>
                          </div>
                          {selected && (
                            <span className="w-5 h-5 rounded-full bg-[#14575C] text-[#F6F0E4] flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(error || serverError) && (
        <div
          role="alert"
          className="text-sm font-medium text-[#1F2A2E] bg-[#EFE0D5] border border-[#C4653F]/45 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error || serverError}</span>
          {!error && serverError && onRetry && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onRetry}
              className="press-btn self-start sm:self-auto min-h-[36px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1F2A2E]/12">
        {step > 1 ? (
          <button
            type="button"
            onClick={handleBack}
            disabled={isLoading}
            className="press-btn min-h-[46px] px-4 rounded-xl bg-[#EDE3D2] hover:bg-[#CFDCCF] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="press-btn min-h-[46px] px-4 rounded-xl bg-[#EDE3D2] hover:bg-[#CFDCCF] border border-[#1F2A2E]/16 text-[#1F2A2E]/85 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNext}
            className="press-btn min-h-[46px] px-6 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={isLoading}
            className="press-btn min-h-[48px] px-6 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-70 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Building itinerary...</span>
              </>
            ) : (
              <>
                <span>{submitLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
