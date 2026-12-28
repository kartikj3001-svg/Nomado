import React, { Suspense, lazy, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Compass,
  Globe2,
  MapPin,
  Navigation,
  Users,
} from 'lucide-react';
import type { TravelStyle, TripPreset } from '../types';
import { TRAVEL_STYLE_OPTIONS, TRIP_PRESETS } from '../data/tripConfig';
import { POPULAR_CITIES } from '../data/cityCoords';
import { getDefaultTripDates } from '../lib/dates';
import type { UiCopy } from '../lib/preferences';
import { DestinationPhoto } from './DestinationPhoto';
import { DateRangePicker } from './DateRangePicker';
import { TiltCard } from './TiltCard';

const GlobeScene = lazy(() => import('./GlobeScene'));

interface HomePageProps {
  copy: UiCopy;
  reduceMotion?: boolean;
  isDark?: boolean;
  onQuickSearch: (params: {
    startingCity: string;
    destination: string;
    days: number;
    travellers: number;
    startDate: string;
    endDate: string;
  }) => void;
  onSelectPreset: (preset: TripPreset) => void;
  onSelectStyle: (style: TravelStyle) => void;
  onOpenRoutes: () => void;
  onOpenPlanner: () => void;
}

export function HomePage({
  copy,
  reduceMotion = false,
  isDark = false,
  onQuickSearch,
  onSelectPreset,
  onSelectStyle,
  onOpenRoutes,
  onOpenPlanner,
}: HomePageProps) {
  const defaultDates = getDefaultTripDates(4);
  const [fromCity, setFromCity] = useState('Mumbai');
  const [toCity, setToCity] = useState('Goa');
  const [startDate, setStartDate] = useState(defaultDates.startDate);
  const [endDate, setEndDate] = useState(defaultDates.endDate);
  const [days, setDays] = useState(4);
  const [travellers, setTravellers] = useState(2);

  const searchSectionRef = useRef<HTMLElement | null>(null);
  const routeLineRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: routeScroll } = useScroll({
    target: routeLineRef,
    offset: ['start 0.85', 'end 0.55'],
  });
  const routeDrawProgress = useTransform(routeScroll, [0, 1], [0.05, 1]);

  const scrollToSearch = () => {
    searchSectionRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch({
      startingCity: fromCity.trim() || 'Mumbai',
      destination: toCity.trim() || 'Goa',
      days: Math.min(10, Math.max(1, days)),
      travellers: Math.min(20, Math.max(1, travellers)),
      startDate,
      endDate,
    });
  };

  // Asymmetric editorial collage layout for the 6 curated real-photo destinations
  const collageSpans = [
    'md:col-span-7 md:row-span-2 aspect-[4/3] md:aspect-auto md:min-h-[420px]',
    'md:col-span-5 aspect-[16/10] md:min-h-[200px]',
    'md:col-span-5 aspect-[16/10] md:min-h-[200px]',
    'md:col-span-4 aspect-[4/3]',
    'md:col-span-4 aspect-[4/3]',
    'md:col-span-4 aspect-[4/3]',
  ];

  return (
    <div className="w-full overflow-x-clip">
      {/* SECTION 1 — EDITORIAL HERO: Only headline, 3D globe, and "Start planning" button */}
      <section className="relative bg-[#EFE4CF] text-[#1E2A24] pt-4 sm:pt-8 pb-12 sm:pb-16 lg:pb-20 min-h-[calc(100svh-5rem)] flex items-center">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6 text-center lg:text-left"
            >
              <h1 className="font-display text-[44px] sm:text-[62px] lg:text-[74px] leading-[1.02] tracking-[-0.015em] text-[#1E2A24] text-balance">
                {copy.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-[#1E2A24]/74 max-w-md mx-auto lg:mx-0">
                {copy.heroSubtitle}
              </p>
              <div className="pt-1 flex justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={scrollToSearch}
                  className="press-btn min-h-[52px] px-7 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm sm:text-base font-semibold inline-flex items-center gap-2.5 shadow-md cursor-pointer"
                >
                  <span>Start planning</span>
                  <ArrowDown className="w-4 h-4 keep-light" />
                </button>
              </div>
            </motion.div>

            {/* Right: Interactive 3D Globe */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <div className="w-full max-w-[330px] sm:max-w-[430px] lg:max-w-[480px] aspect-square mx-auto">
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <Globe2 className="w-24 h-24 text-[#5A1E24]/25" />
                    </div>
                  }
                >
                  <GlobeScene
                    startingCity={fromCity || 'Mumbai'}
                    destination={toCity || 'Goa'}
                    mode="hero"
                    reduceMotion={reduceMotion}
                    isDark={isDark}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — FULL-WIDTH TRIP SEARCH DIRECTLY BELOW HERO */}
      <section
        id="trip-search"
        ref={searchSectionRef}
        className="scroll-mt-24 bg-[#A8B89A] text-[#1E2A24] py-10 sm:py-14 border-y border-[#1E2A24]/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-2xl sm:text-3xl text-[#1E2A24]">
              Where are you heading?
            </h2>
            <span className="text-xs sm:text-sm font-medium text-[#1E2A24]/75">
              Pick cities and dates to begin.
            </span>
          </div>

          <form
            onSubmit={handleSubmit}
            className="card-surface-strong rounded-3xl p-4 sm:p-5 bg-[#F6EFE0]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.15fr_1.15fr_1.25fr_0.65fr_auto] gap-3 items-end">
              <div>
                <label
                  htmlFor="home-from"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#1E2A24]/75 mb-1.5"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#5A1E24]" />
                  <span>From</span>
                </label>
                <input
                  id="home-from"
                  list="home-city-list"
                  type="text"
                  value={fromCity}
                  onChange={(e) => setFromCity(e.target.value)}
                  placeholder="Starting city"
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/16 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm font-medium focus:outline-none focus:border-[#5A1E24]"
                />
              </div>

              <div>
                <label
                  htmlFor="home-to"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#1E2A24]/75 mb-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#5A1E24]" />
                  <span>Destination</span>
                </label>
                <input
                  id="home-to"
                  list="home-city-list"
                  type="text"
                  value={toCity}
                  onChange={(e) => setToCity(e.target.value)}
                  placeholder="Where to?"
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/16 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm font-medium focus:outline-none focus:border-[#5A1E24]"
                />
              </div>

              <DateRangePicker
                id="home-dates"
                label="Dates"
                startDate={startDate}
                endDate={endDate}
                onChange={({ startDate: s, endDate: e, days: d }) => {
                  setStartDate(s);
                  setEndDate(e);
                  setDays(d);
                }}
              />

              <div>
                <label
                  htmlFor="home-travellers"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#1E2A24]/75 mb-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-[#5A1E24]" />
                  <span>Travellers</span>
                </label>
                <select
                  id="home-travellers"
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/16 text-[#1E2A24] text-sm font-medium focus:outline-none focus:border-[#5A1E24] cursor-pointer"
                >
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="press-btn sm:col-span-2 lg:col-span-1 min-h-[48px] px-6 rounded-xl bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{copy.planCta}</span>
                <ArrowRight className="w-4 h-4 keep-light" />
              </button>
            </div>

            <datalist id="home-city-list">
              {POPULAR_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </form>
        </div>
      </section>

      {/* SECTION 3 — EDITORIAL DESTINATION COLLAGE (Real Wikimedia Photos) */}
      <section className="bg-[#EFE4CF] text-[#1E2A24] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-3xl sm:text-4xl text-[#1E2A24]">
                Places calling right now
              </h2>
              <p className="text-sm text-[#1E2A24]/70">
                Real photographs. Tap any place to fill the planner.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRoutes}
              className="press-btn min-h-[42px] px-5 rounded-full bg-[#F6EFE0] hover:bg-[#E2D4B8] border border-[#1E2A24]/16 text-[#5A1E24] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>100 popular routes</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4">
            {TRIP_PRESETS.slice(0, 6).map((preset, idx) => (
              <motion.div
                key={preset.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className={`group relative rounded-2xl overflow-hidden cursor-pointer border border-[#1E2A24]/12 ${collageSpans[idx]}`}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPreset(preset)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPreset(preset);
                  }
                }}
              >
                <DestinationPhoto
                  destination={preset.destination}
                  query={preset.photoQuery}
                  aspectClass="h-full w-full"
                  eager={idx < 3}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121815]/88 via-[#121815]/18 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-2 z-10 pointer-events-none">
                  <div>
                    <p className="text-[11px] font-semibold text-[#F0BC4D]">
                      {preset.startingCity} → {preset.destination}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl text-[#EFE4CF] leading-tight">
                      {preset.label}
                    </h3>
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-[#EFE4CF] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — ROUTE LINE THAT DRAWS ON SCROLL (Oxblood Band) */}
      <section
        ref={routeLineRef}
        className="bg-[#5A1E24] text-[#EFE4CF] py-16 sm:py-22"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-1">
            <h2 className="font-display text-3xl sm:text-4xl text-[#EFE4CF]">
              Three steps to go
            </h2>
            <p className="text-sm text-[#EFE4CF]/80">
              From idea to day-by-day plan in under a minute.
            </p>
          </div>

          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 56"
              preserveAspectRatio="none"
              className="hidden md:block w-full h-12 mb-3 overflow-visible"
            >
              <path
                d="M 70 28 C 250 4, 360 52, 500 28 C 640 4, 750 52, 930 28"
                fill="none"
                stroke="rgba(239, 228, 207, 0.24)"
                strokeWidth="2.5"
                strokeDasharray="7 7"
              />
              <motion.path
                d="M 70 28 C 250 4, 360 52, 500 28 C 640 4, 750 52, 930 28"
                fill="none"
                stroke="#E3A21A"
                strokeWidth="3.5"
                strokeLinecap="round"
                style={{ pathLength: reduceMotion ? 1 : routeDrawProgress }}
              />
              <circle cx="70" cy="28" r="6" fill="#A8B89A" />
              <circle cx="500" cy="28" r="6" fill="#EFE4CF" />
              <circle cx="930" cy="28" r="6" fill="#E3A21A" />
            </svg>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: '01',
                  Icon: MapPin,
                  title: 'Pick cities',
                  desc: 'Watch the route arc appear live.',
                },
                {
                  step: '02',
                  Icon: CalendarDays,
                  title: 'Set dates & budget',
                  desc: 'Days calculate automatically in INR.',
                },
                {
                  step: '03',
                  Icon: Compass,
                  title: 'Tweak & book',
                  desc: 'Swap any day and book direct.',
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.36, delay: idx * 0.08 }}
                  className="rounded-2xl bg-[#3D1318]/75 border border-[#EFE4CF]/16 p-6 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[#E3A21A]">
                    <span className="font-display text-lg tabular-nums">{item.step}</span>
                    <item.Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl text-[#EFE4CF]">{item.title}</h3>
                  <p className="text-sm text-[#EFE4CF]/80">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — TRAVEL STYLES + COMPACT CTA */}
      <section className="bg-[#EFE4CF] text-[#1E2A24] py-14 sm:py-20 space-y-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          <div className="space-y-1">
            <h2 className="font-display text-3xl sm:text-4xl text-[#1E2A24]">
              Choose your pace
            </h2>
            <p className="text-sm text-[#1E2A24]/70">
              Four moods for your next itinerary.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TRAVEL_STYLE_OPTIONS.map((style) => (
              <TiltCard key={style.value} disabled={reduceMotion} maxTilt={4} className="h-full">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectStyle(style.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectStyle(style.value);
                    }
                  }}
                  className="group h-full card-surface rounded-2xl overflow-hidden flex flex-col cursor-pointer hover:border-[#5A1E24]/45"
                >
                  <DestinationPhoto
                    destination={style.photoPlace}
                    query={style.photoQuery}
                    aspectClass="aspect-[16/10]"
                  />
                  <div className="p-4 flex items-baseline justify-between gap-2 bg-[#F6EFE0] flex-1">
                    <h3 className="font-display text-xl text-[#1E2A24]">{style.label}</h3>
                    <span className="text-xs font-semibold text-[#5A1E24]">{style.tagline}</span>
                  </div>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>

        {/* Compact Editorial CTA */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="dark-keep-panel rounded-3xl bg-[#5A1E24] text-[#EFE4CF] px-7 py-9 sm:px-11 sm:py-11 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl sm:text-4xl text-[#EFE4CF]">
                Ready for the road?
              </h2>
              <p className="text-sm text-[#EFE4CF]/80">
                Free to plan. No account needed.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenPlanner}
                className="press-btn min-h-[48px] px-6 rounded-full bg-[#E3A21A] hover:bg-[#F0BC4D] text-[#1E2A24] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Open planner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenRoutes}
                className="press-btn min-h-[48px] px-5 rounded-full border border-[#EFE4CF]/40 hover:bg-[#3D1318]/60 text-[#EFE4CF] text-sm font-semibold cursor-pointer"
              >
                Browse routes
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
