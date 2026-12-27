import React, { Suspense, lazy, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe2,
  MapPin,
  Navigation,
  Plane,
} from 'lucide-react';
import type { TravelStyle, TripPreset } from '../types';
import { TRAVEL_STYLE_OPTIONS, TRIP_PRESETS } from '../data/tripConfig';
import { POPULAR_CITIES } from '../data/cityCoords';
import type { UiCopy } from '../lib/preferences';
import { DestinationPhoto } from './DestinationPhoto';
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
  const [fromCity, setFromCity] = useState('Mumbai');
  const [toCity, setToCity] = useState('Goa');
  const [days, setDays] = useState(4);
  const [travellers, setTravellers] = useState(2);
  const [carouselIdx, setCarouselIdx] = useState(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const howItWorksRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const cloudLeftY = useTransform(heroScroll, [0, 1], [0, reduceMotion ? 0 : -46]);
  const cloudRightY = useTransform(heroScroll, [0, 1], [0, reduceMotion ? 0 : 42]);
  const parallaxPlaneX = useTransform(heroScroll, [0, 1], [0, reduceMotion ? 0 : 90]);
  const parallaxPlaneY = useTransform(heroScroll, [0, 1], [0, reduceMotion ? 0 : -28]);

  const { scrollYProgress: routeScroll } = useScroll({
    target: howItWorksRef,
    offset: ['start 0.85', 'end 0.55'],
  });
  const routeDrawProgress = useTransform(routeScroll, [0, 1], [0.06, 1]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch({
      startingCity: fromCity.trim() || 'Mumbai',
      destination: toCity.trim() || 'Goa',
      days: Math.min(10, Math.max(1, days)),
      travellers: Math.min(20, Math.max(1, travellers)),
    });
  };

  const totalPresets = TRIP_PRESETS.length;
  const goPrev = () => setCarouselIdx((i) => (i - 1 + totalPresets) % totalPresets);
  const goNext = () => setCarouselIdx((i) => (i + 1) % totalPresets);

  return (
    <div className="w-full overflow-x-clip">
      {/* SECTION 1 (Warm Sand #EDE3D2): Layered Parallax Hero + Globe beside headline on desktop, below search on phones */}
      <section
        ref={heroRef}
        className="relative bg-[#EDE3D2] text-[#1F2A2E] overflow-hidden border-b border-[#1F2A2E]/8"
      >
        {/* Subtle layered parallax clouds & plane (strictly pointer-events-none) */}
        <motion.div
          aria-hidden="true"
          style={{ y: cloudLeftY }}
          className="pointer-events-none hidden sm:block absolute top-10 -left-16 w-64 h-24 rounded-full bg-[#F6F0E4]/75 dark:bg-[#172A2D]/55 blur-[1px]"
        />
        <motion.div
          aria-hidden="true"
          style={{ y: cloudRightY }}
          className="pointer-events-none hidden md:block absolute bottom-12 right-[38%] w-72 h-20 rounded-full bg-[#CFDCCF]/65 dark:bg-[#1F373A]/45"
        />
        <motion.div
          aria-hidden="true"
          style={{ x: parallaxPlaneX, y: parallaxPlaneY }}
          className="pointer-events-none hidden lg:flex items-center gap-2 absolute top-16 right-[42%] text-[#C4653F]/55"
        >
          <span className="w-16 h-px border-t border-dashed border-[#C4653F]/50" />
          <Plane className="w-4 h-4 rotate-12" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Left column: Headline + Quick Trip Search */}
            <div className="lg:col-span-7 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="space-y-3.5"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#14575C]">
                  <Compass className="w-4 h-4 text-[#C4653F]" />
                  <span>Calm India trip planner · Estimate-first budgets</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.06] text-[#1F2A2E] text-balance">
                  {copy.heroTitle}
                </h1>
                <p className="text-base sm:text-lg text-[#1F2A2E]/78 leading-relaxed max-w-xl">
                  {copy.heroSubtitle}
                </p>
              </motion.div>

              {/* Quick Trip Search Form (light cream #F6F0E4, never pure white) */}
              <motion.form
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 }}
                className="card-surface-strong rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="home-from"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#14575C] mb-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      From
                    </label>
                    <input
                      id="home-from"
                      list="home-city-list"
                      type="text"
                      value={fromCity}
                      onChange={(e) => setFromCity(e.target.value)}
                      placeholder="Starting city"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-sm font-medium focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="home-to"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#C4653F] mb-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Destination
                    </label>
                    <input
                      id="home-to"
                      list="home-city-list"
                      type="text"
                      value={toCity}
                      onChange={(e) => setToCity(e.target.value)}
                      placeholder="Where to?"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/45 text-sm font-medium focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-[0.8fr_0.8fr_1.4fr] gap-3 items-end">
                  <div>
                    <label
                      htmlFor="home-days"
                      className="block text-xs font-semibold text-[#1F2A2E]/72 mb-1.5"
                    >
                      Days
                    </label>
                    <select
                      id="home-days"
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="w-full min-h-[46px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-medium focus:outline-none focus:border-[#14575C] cursor-pointer"
                    >
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {d} day{d > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="home-travellers"
                      className="block text-xs font-semibold text-[#1F2A2E]/72 mb-1.5"
                    >
                      Travellers
                    </label>
                    <select
                      id="home-travellers"
                      value={travellers}
                      onChange={(e) => setTravellers(Number(e.target.value))}
                      className="w-full min-h-[46px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-medium focus:outline-none focus:border-[#14575C] cursor-pointer"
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
                    className="press-btn col-span-2 sm:col-span-1 min-h-[46px] px-6 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>{copy.planCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <datalist id="home-city-list">
                  {POPULAR_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </motion.form>
            </div>

            {/* Right column on desktop / Below search box on phones: Interactive 3D Globe */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[360px] sm:max-w-[420px] lg:max-w-[460px] aspect-square mx-auto">
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <Globe2 className="w-24 h-24 text-[#14575C]/25" />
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
              <div className="text-center space-y-0.5 mt-1">
                <p className="text-sm font-semibold text-[#1F2A2E]">
                  <span className="text-[#14575C]">{fromCity || 'Origin'}</span>{' '}
                  <span className="text-[#C4653F]">→</span>{' '}
                  <span className="text-[#C4653F]">{toCity || 'Destination'}</span>
                </p>
                <p className="text-xs text-[#1F2A2E]/62">
                  Drag to rotate · Route and plane update as you type
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 (Sage #CFDCCF): Popular Destinations in a 3D Carousel */}
      <section className="bg-[#CFDCCF] text-[#1F2A2E] py-14 sm:py-20 border-b border-[#1F2A2E]/8 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E]">
                Popular destinations
              </h2>
              <p className="text-sm text-[#1F2A2E]/75">
                Real photographs of Indian destinations. Spin the carousel or pick any route to start.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous destination"
                className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#14575C] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next destination"
                className="press-btn min-h-[40px] min-w-[40px] rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#14575C] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onOpenRoutes}
                className="press-btn min-h-[40px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span className="hidden sm:inline">Browse 100 routes</span>
                <span className="sm:hidden">100 routes</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive 3D Perspective Carousel */}
          <div
            className="relative h-[370px] sm:h-[400px] flex items-center justify-center"
            style={{ perspective: '1200px' }}
          >
            {TRIP_PRESETS.map((preset, idx) => {
              let offset = idx - carouselIdx;
              if (offset > totalPresets / 2) offset -= totalPresets;
              if (offset < -totalPresets / 2) offset += totalPresets;

              const absOff = Math.abs(offset);
              const isVisible = absOff <= 2;
              const isCenter = offset === 0;

              const translateX = offset * (absOff === 1 ? 235 : 390);
              const translateZ = isCenter ? 0 : absOff === 1 ? -110 : -220;
              const rotateY = offset * -18;
              const scale = isCenter ? 1 : absOff === 1 ? 0.88 : 0.76;
              const opacity = !isVisible ? 0 : isCenter ? 1 : absOff === 1 ? 0.82 : 0.45;
              const zIndex = 30 - absOff * 10;

              return (
                <div
                  key={preset.id}
                  style={{
                    transform: reduceMotion
                      ? `translateX(${offset * 320}px)`
                      : `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    transition: reduceMotion
                      ? 'opacity 200ms ease'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease',
                    pointerEvents: isVisible ? 'auto' : 'none',
                  }}
                  className="absolute w-[280px] sm:w-[320px] md:w-[340px]"
                >
                  <TiltCard disabled={!isCenter || reduceMotion} maxTilt={5}>
                    <div
                      role="button"
                      tabIndex={isVisible ? 0 : -1}
                      onClick={() => (isCenter ? onSelectPreset(preset) : setCarouselIdx(idx))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (isCenter) onSelectPreset(preset);
                          else setCarouselIdx(idx);
                        }
                      }}
                      className={`text-left card-surface-strong rounded-2xl overflow-hidden cursor-pointer transition-colors ${
                        isCenter ? 'border-[#14575C]/45' : 'border-[#1F2A2E]/12'
                      }`}
                    >
                      <DestinationPhoto
                        destination={preset.destination}
                        query={preset.photoQuery}
                        aspectClass="aspect-[4/3]"
                        eager={absOff <= 1}
                      />
                      <div className="p-4 flex items-start justify-between gap-2 bg-[#F6F0E4]">
                        <div>
                          <p className="text-xs font-semibold text-[#C4653F]">
                            {preset.startingCity} → {preset.destination}
                          </p>
                          <h3 className="font-display text-lg font-bold text-[#1F2A2E] mt-0.5 leading-snug">
                            {preset.label}
                          </h3>
                          <p className="text-xs text-[#1F2A2E]/68 mt-1 tabular-nums">
                            {preset.tag} ·{' '}
                            {preset.travelStyle.charAt(0).toUpperCase() +
                              preset.travelStyle.slice(1)}
                          </p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#14575C] shrink-0 mt-1" />
                      </div>
                    </div>
                  </TiltCard>
                </div>
              );
            })}
          </div>

          {/* Carousel Dots */}
          <div className="flex items-center justify-center gap-2">
            {TRIP_PRESETS.map((preset, idx) => {
              const active = idx === carouselIdx;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCarouselIdx(idx)}
                  aria-label={`Focus ${preset.label}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    active ? 'w-7 bg-[#14575C]' : 'w-2.5 bg-[#14575C]/30 hover:bg-[#14575C]/55'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 (Deep Teal #14575C with cream text): How Nomado Works with Scroll-Drawn Route Line */}
      <section
        ref={howItWorksRef}
        className="bg-[#14575C] text-[#F6F0E4] py-16 sm:py-22 border-b border-[#0E3B3F]/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.4 }}
            className="max-w-xl space-y-2"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F0E4]">
              How Nomado works
            </h2>
            <p className="text-sm sm:text-base text-[#F6F0E4]/82">
              Three straightforward steps from an idea to a ready-to-book schedule.
            </p>
          </motion.div>

          {/* Animated Route Line Drawn on Scroll */}
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 60"
              preserveAspectRatio="none"
              className="hidden md:block w-full h-14 mb-2 overflow-visible"
            >
              <path
                d="M 80 30 C 260 6, 360 54, 500 30 C 640 6, 740 54, 920 30"
                fill="none"
                stroke="rgba(246, 240, 228, 0.22)"
                strokeWidth="3"
                strokeDasharray="8 8"
              />
              <motion.path
                d="M 80 30 C 260 6, 360 54, 500 30 C 640 6, 740 54, 920 30"
                fill="none"
                stroke="#DF9576"
                strokeWidth="3.5"
                strokeLinecap="round"
                style={{ pathLength: reduceMotion ? 1 : routeDrawProgress }}
              />
              <circle cx="80" cy="30" r="7" fill="#CFDCCF" />
              <circle cx="500" cy="30" r="7" fill="#F6F0E4" />
              <circle cx="920" cy="30" r="7" fill="#C4653F" />
            </svg>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'Choose your cities',
                  desc: 'Enter your starting city and destination, then watch the corridor arc appear on the interactive globe.',
                },
                {
                  step: '02',
                  title: 'Set budget and style',
                  desc: 'Pick days, travellers, total budget in INR, pace, and food preferences for realistic approximate estimates.',
                },
                {
                  step: '03',
                  title: 'Adjust any day & book',
                  desc: 'Unfold each day like a travel map, swap any day in one tap, check budget alerts, and open official booking sites.',
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                >
                  <TiltCard maxTilt={4} disabled={reduceMotion}>
                    <div className="h-full rounded-2xl bg-[#0E3B3F]/65 border border-[#F6F0E4]/16 p-6 space-y-2.5">
                      <span className="font-display text-sm font-bold text-[#DF9576] tabular-nums">
                        Step {item.step}
                      </span>
                      <h3 className="font-display text-xl font-bold text-[#F6F0E4]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#F6F0E4]/82 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </TiltCard>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 (Warm Sand #EDE3D2): Travel Style Cards with Real Photos */}
      <section className="bg-[#EDE3D2] text-[#1F2A2E] py-16 sm:py-20 border-b border-[#1F2A2E]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E]">
              Plan by travel style
            </h2>
            <p className="text-sm text-[#1F2A2E]/72">
              Choose a pace that fits how you like to travel. Every card features a real credited photograph.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TRAVEL_STYLE_OPTIONS.map((style, idx) => (
              <motion.div
                key={style.value}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.36, delay: idx * 0.05 }}
              >
                <TiltCard disabled={reduceMotion} maxTilt={5} className="h-full">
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
                    className="group h-full text-left card-surface rounded-2xl overflow-hidden hover:border-[#14575C]/45 transition-colors flex flex-col cursor-pointer"
                  >
                    <DestinationPhoto
                      destination={style.photoPlace}
                      query={style.photoQuery}
                      aspectClass="aspect-[16/10]"
                    />
                    <div className="p-4 space-y-1 flex-1 bg-[#F6F0E4]">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#1F2A2E]">
                          {style.label}
                        </h3>
                        <span className="text-[11px] font-semibold text-[#14575C]">
                          {style.tagline}
                        </span>
                      </div>
                      <p className="text-xs text-[#1F2A2E]/72 leading-relaxed">
                        {style.description}
                      </p>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 (Sage #CFDCCF): Call to Action */}
      <section className="bg-[#CFDCCF] text-[#1F2A2E] py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.38 }}
            className="dark-keep-panel rounded-3xl bg-[#14575C] text-[#F6F0E4] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#0E3B3F]/40"
          >
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#CFDCCF]">
                <Compass className="w-4 h-4" />
                <span>Free to plan, no account required</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[#F6F0E4]">
                Ready to sketch your next trip?
              </h2>
              <p className="text-sm sm:text-base text-[#F6F0E4]/85 leading-relaxed">
                Create an itinerary in under a minute, review approximate INR estimates, and save it only if you want to keep it in My Trips.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenPlanner}
                className="press-btn min-h-[48px] px-6 rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] text-[#14575C] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Open trip planner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenRoutes}
                className="press-btn min-h-[48px] px-5 rounded-xl bg-transparent hover:bg-[#0E3B3F]/50 border border-[#F6F0E4]/45 text-[#F6F0E4] text-sm font-semibold cursor-pointer"
              >
                Explore routes
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
