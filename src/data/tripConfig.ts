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
    description: 'Easy mornings, waterfront cafes, unhurried sunsets',
    photoPlace: 'Alleppey',
    photoQuery: 'Alleppey backwaters Kerala',
    accentHex: '#14575C',
  },
  {
    value: 'packed',
    label: 'Packed',
    tagline: 'See it all',
    description: 'Iconic landmarks, bustling lanes, sunrise to night',
    photoPlace: 'Varanasi',
    photoQuery: 'Varanasi ghats',
    accentHex: '#C4653F',
  },
  {
    value: 'adventure',
    label: 'Adventure',
    tagline: 'Active & outdoors',
    description: 'Mountain trails, coastal sports, scenic viewpoints',
    photoPlace: 'Leh Ladakh',
    photoQuery: 'Pangong Tso Ladakh',
    accentHex: '#4E6E5D',
  },
  {
    value: 'family',
    label: 'Family',
    tagline: 'Easy for all',
    description: 'Comfortable rides, scenic pauses, kid-friendly stops',
    photoPlace: 'Udaipur',
    photoQuery: 'Udaipur City Palace Lake Pichola',
    accentHex: '#8E6734',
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
    subtitle: 'Local thalis, cafes & veg classics',
    iconKey: 'veg',
    bgClass: 'bg-[#E9EFE6]',
  },
  {
    value: 'Non-Veg & Local Seafood',
    label: 'Non-Veg & Seafood',
    subtitle: 'Regional curries, grills & fresh catch',
    iconKey: 'seafood',
    bgClass: 'bg-[#F0E2D8]',
  },
  {
    value: 'Vegan / Plant-based',
    label: 'Vegan',
    subtitle: 'Dairy-free bowls, fruits & spice plates',
    iconKey: 'vegan',
    bgClass: 'bg-[#E2ECE1]',
  },
  {
    value: 'Jain Vegetarian',
    label: 'Jain Vegetarian',
    subtitle: 'Satvik dishes, no onion or garlic',
    iconKey: 'jain',
    bgClass: 'bg-[#EFE8D8]',
  },
  {
    value: 'Eggitarian',
    label: 'Eggitarian',
    subtitle: 'Veg mains plus breakfast & egg specials',
    iconKey: 'egg',
    bgClass: 'bg-[#EFE9DA]',
  },
  {
    value: 'No Preference (Mix)',
    label: 'Mix of Everything',
    subtitle: 'Well-loved local dishes, zero limits',
    iconKey: 'mix',
    bgClass: 'bg-[#EAE3D5]',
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
    name: 'Deep Teal',
    accentHex: '#14575C',
    headerBg: 'bg-[#DFEAE8]',
    textAccent: 'text-[#14575C]',
    softBadgeBg: 'bg-[#14575C]/12',
  },
  {
    name: 'Terracotta',
    accentHex: '#C4653F',
    headerBg: 'bg-[#EFE0D5]',
    textAccent: 'text-[#A8502E]',
    softBadgeBg: 'bg-[#C4653F]/14',
  },
  {
    name: 'Sage',
    accentHex: '#4E6E5D',
    headerBg: 'bg-[#CFDCCF]',
    textAccent: 'text-[#2D4D3D]',
    softBadgeBg: 'bg-[#4E6E5D]/14',
  },
  {
    name: 'Warm Ochre',
    accentHex: '#8E6734',
    headerBg: 'bg-[#EAE0CE]',
    textAccent: 'text-[#755326]',
    softBadgeBg: 'bg-[#8E6734]/14',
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
    photoQuery: 'Hawa Mahal Jaipur',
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
    photoQuery: 'Palolem Beach Goa',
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
    photoQuery: 'Kodagu coffee plantation Karnataka',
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
    photoQuery: 'Darjeeling tea garden',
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
    photoQuery: 'Lake Pichola Udaipur',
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
    photoQuery: 'Munnar tea plantations Kerala',
    days: 3,
    travellers: 2,
    budgetInr: 19000,
    travelStyle: 'relaxed',
    foodPreference: 'Vegetarian',
    tag: '3 days · Est. ₹19k',
  },
];
