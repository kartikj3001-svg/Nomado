import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  RotateCw,
  Route,
  Search,
  X,
} from 'lucide-react';
import {
  POPULAR_ROUTES,
  ROUTE_REGIONS,
  ROUTE_TYPES,
} from '../data/popularRoutes';
import type { PopularRoute, RouteRegion, RouteType } from '../data/popularRoutes';
import { formatInr } from '../data/tripConfig';
import { BookingLinks } from './BookingLinks';
import { DestinationPhoto } from './DestinationPhoto';
import { TiltCard } from './TiltCard';

interface PopularRoutesPageProps {
  onPlanRoute: (route: PopularRoute) => void;
  reduceMotion?: boolean;
}

const PAGE_SIZE = 12;

export function PopularRoutesPage({ onPlanRoute, reduceMotion = false }: PopularRoutesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<RouteRegion | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<RouteType | 'All'>('All');
  const [page, setPage] = useState(1);
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return POPULAR_ROUTES.filter((r) => {
      if (regionFilter !== 'All' && r.region !== regionFilter) return false;
      if (typeFilter !== 'All' && r.type !== typeFilter) return false;
      if (q) {
        return (
          r.from.toLowerCase().includes(q) ||
          r.to.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [searchQuery, regionFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const updateFilter = (fn: () => void) => {
    fn();
    setPage(1);
    setFlippedMap({});
  };

  const resetFilters = () => {
    setSearchQuery('');
    setRegionFilter('All');
    setTypeFilter('All');
    setPage(1);
    setFlippedMap({});
  };

  const toggleFlip = (id: string) => {
    setFlippedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6"
    >
      {/* Heading */}
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1F2A2E] tracking-tight">
          Popular routes
        </h1>
        <p className="text-sm sm:text-base text-[#1F2A2E]/75 max-w-2xl leading-relaxed">
          Browse {POPULAR_ROUTES.length} travel routes across India grouped by region and setting — not a ranking. Flip any card to see booking links and details. All distances and travel times are{' '}
          <strong className="text-[#1F2A2E] font-semibold">approximate</strong>.
        </p>
      </div>

      {/* Filters Panel */}
      <div className="card-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#1F2A2E]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => updateFilter(() => setSearchQuery(e.target.value))}
            placeholder="Search by starting city or destination (e.g. Jaipur, Goa, Leh)..."
            aria-label="Search popular routes"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/16 text-[#1F2A2E] placeholder:text-[#1F2A2E]/48 text-sm focus:outline-none focus:border-[#14575C]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => updateFilter(() => setSearchQuery(''))}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#1F2A2E]/55 hover:text-[#1F2A2E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Region Filter Buttons */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#1F2A2E]/70 block">Region</span>
          <div className="flex flex-wrap gap-2">
            {(['All', ...ROUTE_REGIONS] as const).map((reg) => {
              const active = regionFilter === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => updateFilter(() => setRegionFilter(reg))}
                  className={`press-btn min-h-[36px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#14575C] text-[#F6F0E4] border-transparent'
                      : 'bg-[#EDE3D2] text-[#1F2A2E]/84 border-[#1F2A2E]/14 hover:bg-[#CFDCCF]'
                  }`}
                >
                  {reg}
                </button>
              );
            })}
          </div>
        </div>

        {/* Type Filter Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#1F2A2E]/70 block">Type</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateFilter(() => setTypeFilter('All'))}
                className={`press-btn min-h-[36px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                  typeFilter === 'All'
                    ? 'bg-[#C4653F] text-[#F6F0E4] border-transparent'
                    : 'bg-[#EDE3D2] text-[#1F2A2E]/84 border-[#1F2A2E]/14 hover:border-[#C4653F]/45'
                }`}
              >
                All types
              </button>
              {ROUTE_TYPES.map((t) => {
                const active = typeFilter === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => updateFilter(() => setTypeFilter(t.value))}
                    className={`press-btn min-h-[36px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#C4653F] text-[#F6F0E4] border-transparent'
                        : 'bg-[#EDE3D2] text-[#1F2A2E]/84 border-[#1F2A2E]/14 hover:border-[#C4653F]/45'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#1F2A2E]/70 tabular-nums">
            <span>
              Showing {filtered.length === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)} of {filtered.length} routes
            </span>
            {(searchQuery || regionFilter !== 'All' || typeFilter !== 'All') && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#C4653F] font-semibold hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Routes 3D Flip Card Grid */}
      {pageItems.length === 0 ? (
        <div className="card-surface rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#1F2A2E]">
            No routes match those filters
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="press-btn min-h-[42px] px-5 rounded-xl bg-[#14575C] text-[#F6F0E4] text-sm font-semibold cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pageItems.map((route) => {
            const isFlipped = Boolean(flippedMap[route.id]);
            return (
              <motion.div
                key={route.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.28 }}
                className="h-[430px]"
              >
                <TiltCard disabled={reduceMotion || isFlipped} maxTilt={3.5} className="h-full">
                  <div className="flip-perspective w-full h-full">
                    <div className={`flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                      {/* FRONT FACE */}
                      <article className="flip-face absolute inset-0 card-surface rounded-2xl overflow-hidden flex flex-col justify-between bg-[#F6F0E4]">
                        <div>
                          <DestinationPhoto
                            destination={route.to}
                            aspectClass="aspect-[16/10]"
                          />
                          <div className="p-4 sm:p-5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs font-medium">
                              <span className="text-[#14575C] font-semibold">
                                {route.region} · {route.type.charAt(0).toUpperCase() + route.type.slice(1)}
                              </span>
                              <span className="text-[#1F2A2E]/55">Approx. figures</span>
                            </div>

                            <h2 className="font-display text-xl font-bold text-[#1F2A2E] leading-snug">
                              {route.from} <span className="text-[#C4653F]">→</span> {route.to}
                            </h2>

                            <dl className="grid grid-cols-2 gap-1.5 text-xs text-[#1F2A2E]/80">
                              <div className="flex items-center gap-1.5">
                                <Route className="w-3.5 h-3.5 text-[#C4653F] shrink-0" />
                                <dd className="tabular-nums truncate">~{route.approxDistanceKm.toLocaleString('en-IN')} km</dd>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#14575C] shrink-0" />
                                <dd className="truncate">{route.approxTravelTime}</dd>
                              </div>
                              <div className="col-span-2 flex items-center gap-1.5">
                                <CalendarDays className="w-3.5 h-3.5 text-[#4E6E5D] shrink-0" />
                                <dd className="truncate">Best season: {route.bestSeason}</dd>
                              </div>
                            </dl>
                          </div>
                        </div>

                        <div className="px-4 sm:px-5 pb-4 pt-2 flex items-center gap-2 border-t border-[#1F2A2E]/8">
                          <button
                            type="button"
                            onClick={() => onPlanRoute(route)}
                            className="press-btn flex-1 min-h-[42px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Plan this trip</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFlip(route.id)}
                            aria-label={`Flip card for ${route.from} to ${route.to} details and booking`}
                            className="press-btn min-h-[42px] px-3 rounded-xl bg-[#EDE3D2] hover:bg-[#CFDCCF] border border-[#1F2A2E]/14 text-[#14575C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Info className="w-3.5 h-3.5" />
                            <span>Book</span>
                          </button>
                        </div>
                      </article>

                      {/* BACK FACE */}
                      <article className="flip-face flip-back absolute inset-0 rounded-2xl overflow-hidden bg-[#14575C] text-[#F6F0E4] border border-[#0E3B3F] shadow-lg flex flex-col justify-between p-5">
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-xs font-semibold text-[#CFDCCF]">
                                {route.region} · {route.type.charAt(0).toUpperCase() + route.type.slice(1)}
                              </span>
                              <h3 className="font-display text-2xl font-bold text-[#F6F0E4] leading-snug mt-0.5">
                                {route.from} → {route.to}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleFlip(route.id)}
                              aria-label="Flip back to photo"
                              className="press-btn min-h-[36px] min-w-[36px] rounded-xl bg-[#0E3B3F]/75 hover:bg-[#0E3B3F] text-[#F6F0E4] flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <RotateCw className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="rounded-xl bg-[#0E3B3F]/55 p-3 border border-[#F6F0E4]/10">
                              <span className="text-[#CFDCCF] block">Suggested length</span>
                              <strong className="text-sm font-bold text-[#F6F0E4] tabular-nums">
                                {route.suggestedDays} days
                              </strong>
                            </div>
                            <div className="rounded-xl bg-[#0E3B3F]/55 p-3 border border-[#F6F0E4]/10">
                              <span className="text-[#CFDCCF] block">Starter budget</span>
                              <strong className="text-sm font-bold text-[#F6F0E4] tabular-nums">
                                Est. {formatInr(route.suggestedBudgetInr)}
                              </strong>
                            </div>
                            <div className="rounded-xl bg-[#0E3B3F]/55 p-3 border border-[#F6F0E4]/10">
                              <span className="text-[#CFDCCF] block">Best season</span>
                              <strong className="text-xs font-semibold text-[#F6F0E4]">
                                {route.bestSeason}
                              </strong>
                            </div>
                            <div className="rounded-xl bg-[#0E3B3F]/55 p-3 border border-[#F6F0E4]/10">
                              <span className="text-[#CFDCCF] block">Approx. distance</span>
                              <strong className="text-xs font-semibold text-[#F6F0E4] tabular-nums">
                                ~{route.approxDistanceKm.toLocaleString('en-IN')} km ({route.approxTravelTime})
                              </strong>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <p className="text-[11px] font-semibold text-[#CFDCCF]">
                              Official booking links (new tab)
                            </p>
                            <BookingLinks destination={route.to} compact />
                          </div>
                        </div>

                        <div className="pt-3 flex items-center gap-2 border-t border-[#F6F0E4]/15">
                          <button
                            type="button"
                            onClick={() => onPlanRoute(route)}
                            className="press-btn flex-1 min-h-[42px] px-4 rounded-xl bg-[#F6F0E4] hover:bg-[#EDE3D2] text-[#14575C] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Plan this trip</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFlip(route.id)}
                            className="press-btn min-h-[42px] px-3 rounded-xl border border-[#F6F0E4]/35 text-[#F6F0E4] text-xs font-semibold cursor-pointer hover:bg-[#0E3B3F]/50"
                          >
                            Photo
                          </button>
                        </div>
                      </article>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage(safePage - 1);
              setFlippedMap({});
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="press-btn min-h-[40px] px-3.5 rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const p = idx + 1;
              const active = p === safePage;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPage(p);
                    setFlippedMap({});
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`press-btn min-h-[38px] min-w-[38px] rounded-xl text-sm font-semibold tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[#14575C] text-[#F6F0E4]'
                      : 'bg-[#F6F0E4] text-[#1F2A2E]/82 border border-[#1F2A2E]/14 hover:bg-[#CFDCCF]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage(safePage + 1);
              setFlippedMap({});
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="press-btn min-h-[40px] px-3.5 rounded-xl bg-[#F6F0E4] hover:bg-[#CFDCCF] border border-[#1F2A2E]/16 text-[#1F2A2E] text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
