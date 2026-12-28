export type TravelStyle = 'relaxed' | 'packed' | 'adventure' | 'family';

export interface TripInput {
  startingCity: string;
  destination: string;
  days: number;
  travellers: number;
  budgetInr: number;
  travelStyle: TravelStyle;
  foodPreference: string;
  startDate?: string;
  endDate?: string;
}

export interface ActivitySlot {
  timeWindow: string;
  title: string;
  description: string;
  neighborhood: string;
  estimatedCostInr: number;
}

export interface FoodSuggestion {
  meal: 'Breakfast' | 'Lunch' | 'Dinner' | 'Local Snack';
  dishAndPlace: string;
  note: string;
  estimatedCostInr: number;
}

export interface DayPlan {
  day: number;
  title: string;
  summary: string;
  morning: ActivitySlot;
  afternoon: ActivitySlot;
  evening: ActivitySlot;
  foodSuggestions: FoodSuggestion[];
  estimatedActivitiesCostInr: number;
  estimatedFoodCostInr: number;
  localTransportNote: string;
  localTransportCostInr: number;
  dayTip: string;
}

export interface CostBreakdown {
  travelInr: number;
  travelNote: string;
  stayInr: number;
  stayNote: string;
  foodInr: number;
  foodNote: string;
  activitiesInr: number;
  activitiesNote: string;
  totalEstimatedInr: number;
}

export interface BudgetAssessment {
  isLow: boolean;
  isTight: boolean;
  userBudgetInr: number;
  estimatedTotalInr: number;
  differenceInr: number;
  headline: string;
  explanation: string;
  savingTips: string[];
}

export interface TripItinerary {
  tripTitle: string;
  overview: string;
  bestTimeNote: string;
  suggestedTransportMode: string;
  days: DayPlan[];
  costBreakdown: CostBreakdown;
  budgetAssessment: BudgetAssessment;
  generatedAt: string;
}

export interface TripPreset {
  id: string;
  label: string;
  startingCity: string;
  destination: string;
  photoQuery: string;
  days: number;
  travellers: number;
  budgetInr: number;
  travelStyle: TravelStyle;
  foodPreference: string;
  tag: string;
}
