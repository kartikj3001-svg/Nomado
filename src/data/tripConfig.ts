import type { DayPlan, TravelStyle, TripPreset } from '../types';

export function formatInr(amount: number): string {
  const rounded = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function getDayTotalEstimate(day: DayPlan): number {
  const activities = Number.isFinite(day.estimatedActivitiesCostInr)
    ? day.estimatedActivitiesCostInr
    : (day.morning?.estimatedCostInr || 0) +
      (day.afternoon?.estimatedCostInr || 0) +
      (day.evening?.estimatedCostInr || 0);
  const food = Number.isFinite(day.estimatedFoodCostInr)
    ? day.estimatedFoodCostInr
    : day.foodSuggestions.reduce((sum, item) => sum + (item.estimatedCostInr || 0), 0);
  const transport = Number.isFinite(day.localTransportCostInr) ? day.localTransportCostInr : 0;
  return Math.max(0, Math.round(activities + food + transport));
}

export interface TravelStyleCardOption {
  value: TravelStyle;
  label: string;
  tagline: string;
  description: string;
  photoPlace: string;
  photoQuery: string;
  accentHex: string;
}

export const TRAVEL_STYLE_OPTIONS: TravelStyleCardOption[] = [
  {
    value: 'relaxed',
    label: 'Relaxed',
    tagline: 'Slow & scenic',
    description: 'Easy mornings and unhurried sunsets',
    photoPlace: 'Alleppey',
    photoQuery: 'Kerala backwaters',
    accentHex: '#4A5F46',
  },
  {
    value: 'packed',
    label: 'Packed',
    tagline: 'See it all',
    description: 'Iconic sights from dawn to dusk',
    photoPlace: 'Varanasi',
    photoQuery: 'Varanasi',
    accentHex: '#5A1E24',
  },
  {
    value: 'adventure',
    label: 'Adventure',
    tagline: 'Outdoors',
    description: 'Trails, rides, and high passes',
    photoPlace: 'Leh Ladakh',
    photoQuery: 'Pangong Tso',
    accentHex: '#1E2A24',
  },
  {
    value: 'family',
    label: 'Family',
    tagline: 'Easy for all',
    description: 'Comfortable stops for every age',
    photoPlace: 'Udaipur',
    photoQuery: 'City Palace, Udaipur',
    accentHex: '#B07708',
  },
];

export type FoodIconKey = 'veg' | 'seafood' | 'vegan' | 'jain' | 'egg' | 'mix';

export interface FoodPreferenceCardOption {
  value: string;
  label: string;
  subtitle: string;
  iconKey: FoodIconKey;
  bgClass: string;
}

export const FOOD_PREFERENCE_CARDS: FoodPreferenceCardOption[] = [
  {
    value: 'Vegetarian',
    label: 'Vegetarian',
    subtitle: 'Thalis & veg classics',
    iconKey: 'veg',
    bgClass: 'bg-[#A8B89A]/35',
  },
  {
    value: 'Non-Veg & Local Seafood',
    label: 'Non-Veg & Seafood',
    subtitle: 'Curries, grills & catch',
    iconKey: 'seafood',
    bgClass: 'bg-[#EFE0DC]',
  },
  {
    value: 'Vegan / Plant-based',
    label: 'Vegan',
    subtitle: 'Dairy-free bowls & spice',
    iconKey: 'vegan',
    bgClass: 'bg-[#A8B89A]/45',
  },
  {
    value: 'Jain Vegetarian',
    label: 'Jain Vegetarian',
    subtitle: 'No onion or garlic',
    iconKey: 'jain',
    bgClass: 'bg-[#F3EAD4]',
  },
  {
    value: 'Eggitarian',
    label: 'Eggitarian',
    subtitle: 'Veg plus egg specials',
    iconKey: 'egg',
    bgClass: 'bg-[#F3EAD4]',
  },
  {
    value: 'No Preference (Mix)',
    label: 'Mix of Everything',
    subtitle: 'Open to all local food',
    iconKey: 'mix',
    bgClass: 'bg-[#E2D4B8]',
  },
];

export const FOOD_PREFERENCE_OPTIONS = FOOD_PREFERENCE_CARDS.map((c) => c.value);

export interface DayColorTheme {
  name: string;
  accentHex: string;
  headerBg: string;
  textAccent: string;
  softBadgeBg: string;
}

export const DAY_COLOR_THEMES: DayColorTheme[] = [
  {
    name: 'Oxblood',
    accentHex: '#5A1E24',
    headerBg: 'bg-[#EFE0DC]',
    textAccent: 'text-[#5A1E24]',
    softBadgeBg: 'bg-[#5A1E24]/12',
  },
  {
    name: 'Marigold',
    accentHex: '#B07708',
    headerBg: 'bg-[#F3EAD4]',
    textAccent: 'text-[#8F6309]',
    softBadgeBg: 'bg-[#E3A21A]/18',
  },
  {
    name: 'Sage',
    accentHex: '#4A5F46',
    headerBg: 'bg-[#A8B89A]/45',
    textAccent: 'text-[#3C5038]',
    softBadgeBg: 'bg-[#A8B89A]/25',
  },
  {
    name: 'Ink',
    accentHex: '#1E2A24',
    headerBg: 'bg-[#E2D4B8]',
    textAccent: 'text-[#1E2A24]',
    softBadgeBg: 'bg-[#1E2A24]/12',
  },
];

export function getDayTheme(dayNumber: number): DayColorTheme {
  return DAY_COLOR_THEMES[(Math.max(1, dayNumber) - 1) % DAY_COLOR_THEMES.length];
}

export const TRIP_PRESETS: TripPreset[] = [
  {
    id: 'jaipur',
    label: 'Jaipur Heritage',
    startingCity: 'Delhi',
    destination: 'Jaipur',
    photoQuery: 'Hawa Mahal',
    days: 3,
    travellers: 2,
    budgetInr: 22000,
    travelStyle: 'family',
    foodPreference: 'Vegetarian',
    tag: '3 days · Est. ₹22k',
  },
  {
    id: 'goa',
    label: 'South Goa Escape',
    startingCity: 'Mumbai',
    destination: 'Goa',
    photoQuery: 'Palolem Beach',
    days: 4,
    travellers: 2,
    budgetInr: 36000,
    travelStyle: 'relaxed',
    foodPreference: 'Non-Veg & Local Seafood',
    tag: '4 days · Est. ₹36k',
  },
  {
    id: 'coorg',
    label: 'Coorg Coffee Hills',
    startingCity: 'Bengaluru',
    destination: 'Coorg',
    photoQuery: 'Coorg',
    days: 3,
    travellers: 4,
    budgetInr: 28000,
    travelStyle: 'adventure',
    foodPreference: 'No Preference (Mix)',
    tag: '3 days · Est. ₹28k',
  },
  {
    id: 'darjeeling',
    label: 'Darjeeling Tea Trails',
    startingCity: 'Kolkata',
    destination: 'Darjeeling',
    photoQuery: 'Darjeeling',
    days: 4,
    travellers: 2,
    budgetInr: 30000,
    travelStyle: 'relaxed',
    foodPreference: 'Vegetarian',
    tag: '4 days · Est. ₹30k',
  },
  {
    id: 'udaipur',
    label: 'Udaipur Lakes',
    startingCity: 'Ahmedabad',
    destination: 'Udaipur',
    photoQuery: 'Udaipur',
    days: 3,
    travellers: 2,
    budgetInr: 24000,
    travelStyle: 'relaxed',
    foodPreference: 'Vegetarian',
    tag: '3 days · Est. ₹24k',
  },
  {
    id: 'munnar',
    label: 'Munnar Mist Hills',
    startingCity: 'Kochi',
    destination: 'Munnar',
    photoQuery: 'Munnar',
    days: 3,
    travellers: 2,
    budgetInr: 19000,
    travelStyle: 'relaxed',
    foodPreference: 'Vegetarian',
    tag: '3 days · Est. ₹19k',
  },
];
