import { GoogleGenAI } from '@google/genai';
import type {
  BudgetAssessment,
  CostBreakdown,
  DayPlan,
  TravelStyle,
  TripInput,
  TripItinerary,
} from '../../src/types.js';

const VALID_STYLES: TravelStyle[] = ['relaxed', 'packed', 'adventure', 'family'];

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'nomado-trip-planner' } },
  });
}

const ACTIVITY_SLOT_SCHEMA = {
  type: 'object',
  properties: {
    timeWindow: { type: 'string', description: 'e.g. 9:00 AM - 12:00 PM' },
    title: { type: 'string', description: 'Short vivid title for this part of the day' },
    description: { type: 'string', description: 'Concise practical plan in 1-2 sentences' },
    neighborhood: { type: 'string', description: 'Specific area, beach, fort, or locality' },
    estimatedCostInr: {
      type: 'number',
      description: 'Estimated total cost in INR for ALL travellers combined (tickets, rides, rentals; 0 if free)',
    },
  },
  required: ['timeWindow', 'title', 'description', 'neighborhood', 'estimatedCostInr'],
};

const FOOD_SUGGESTION_SCHEMA = {
  type: 'object',
  properties: {
    meal: {
      type: 'string',
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Local Snack'],
    },
    dishAndPlace: {
      type: 'string',
      description: 'Specific local dish and well-known eatery or cafe style matching food preference',
    },
    note: { type: 'string', description: 'One short tip about why it fits their preference' },
    estimatedCostInr: {
      type: 'number',
      description: 'Estimated total meal cost in INR for ALL travellers combined',
    },
  },
  required: ['meal', 'dishAndPlace', 'note', 'estimatedCostInr'],
};

const DAY_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    day: { type: 'integer' },
    title: { type: 'string', description: 'Memorable 3-6 word theme title for the day' },
    summary: { type: 'string', description: 'One crisp sentence summarizing the day flow' },
    morning: ACTIVITY_SLOT_SCHEMA,
    afternoon: ACTIVITY_SLOT_SCHEMA,
    evening: ACTIVITY_SLOT_SCHEMA,
    foodSuggestions: {
      type: 'array',
      items: FOOD_SUGGESTION_SCHEMA,
      description: 'Exactly 3-4 food suggestions covering Breakfast, Lunch, Dinner, and optionally Local Snack',
    },
    estimatedActivitiesCostInr: {
      type: 'number',
      description: 'Sum of morning + afternoon + evening estimated costs for ALL travellers in INR',
    },
    estimatedFoodCostInr: {
      type: 'number',
      description: 'Sum of all food suggestion estimated costs for ALL travellers in INR',
    },
    localTransportNote: {
      type: 'string',
      description: 'Practical local commute tip (e.g. scooter rental, metro, cab, auto)',
    },
    localTransportCostInr: {
      type: 'number',
      description: 'Estimated local commuting cost for the whole day for ALL travellers in INR',
    },
    dayTip: { type: 'string', description: 'One actionable local tip for timing, crowds, or comfort' },
  },
  required: [
    'day',
    'title',
    'summary',
    'morning',
    'afternoon',
    'evening',
    'foodSuggestions',
    'estimatedActivitiesCostInr',
    'estimatedFoodCostInr',
    'localTransportNote',
    'localTransportCostInr',
    'dayTip',
  ],
};

const ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    tripTitle: { type: 'string', description: 'Short engaging trip title' },
    overview: { type: 'string', description: '2 concise sentences summarizing the itinerary vibe and logistics' },
    bestTimeNote: { type: 'string', description: 'Brief note on ideal season or weather tip' },
    suggestedTransportMode: {
      type: 'string',
      description: 'Realistic intercity mode between starting city and destination (e.g. Overnight train, Direct flight, Scenic drive)',
    },
    days: {
      type: 'array',
      items: DAY_PLAN_SCHEMA,
    },
    costBreakdown: {
      type: 'object',
      properties: {
        travelInr: {
          type: 'number',
          description: 'Round-trip intercity travel PLUS total local transit for ALL travellers in INR',
        },
        travelNote: { type: 'string', description: 'Short basis for travel estimate (mode & round-trip)' },
        stayInr: {
          type: 'number',
          description: 'Total accommodation estimate for ALL nights and ALL travellers in INR',
        },
        stayNote: { type: 'string', description: 'Short basis for stay estimate (hotel/homestay tier & rooms)' },
        foodInr: {
          type: 'number',
          description: 'Total food estimate for ALL days and ALL travellers in INR',
        },
        foodNote: { type: 'string', description: 'Short basis for food estimate' },
        activitiesInr: {
          type: 'number',
          description: 'Total entry tickets, guides, and activities for ALL days and ALL travellers in INR',
        },
        activitiesNote: { type: 'string', description: 'Short basis for activities estimate' },
      },
      required: [
        'travelInr',
        'travelNote',
        'stayInr',
        'stayNote',
        'foodInr',
        'foodNote',
        'activitiesInr',
        'activitiesNote',
      ],
    },
    budgetAdvice: {
      type: 'object',
      properties: {
        headline: { type: 'string', description: 'Brief budget assessment sentence' },
        explanation: { type: 'string', description: '1-2 sentences explaining how the budget compares to realistic costs' },
        savingTips: {
          type: 'array',
          items: { type: 'string' },
          description: '3 practical money-saving or budget-optimization tips tailored to this exact route',
        },
      },
      required: ['headline', 'explanation', 'savingTips'],
    },
  },
  required: [
    'tripTitle',
    'overview',
    'bestTimeNote',
    'suggestedTransportMode',
    'days',
    'costBreakdown',
    'budgetAdvice',
  ],
};

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateTripInput(
  raw: unknown
): { ok: true; data: TripInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Please provide valid trip details.' };
  }
  const obj = raw as Record<string, unknown>;
  const startingCity = sanitizeText(obj.startingCity, 80);
  const destination = sanitizeText(obj.destination, 80);
  const foodPreference = sanitizeText(obj.foodPreference, 80) || 'No Preference (Mix)';
  const travelStyleRaw = sanitizeText(obj.travelStyle, 20).toLowerCase() as TravelStyle;
  const days = Math.round(Number(obj.days));
  const travellers = Math.round(Number(obj.travellers));
  const budgetInr = Math.round(Number(obj.budgetInr));

  if (!startingCity) return { ok: false, error: 'Please enter a starting city.' };
  if (!destination) return { ok: false, error: 'Please enter a destination.' };
  if (!Number.isFinite(days) || days < 1 || days > 10) {
    return { ok: false, error: 'Trip length must be between 1 and 10 days.' };
  }
  if (!Number.isFinite(travellers) || travellers < 1 || travellers > 20) {
    return { ok: false, error: 'Travellers must be between 1 and 20.' };
  }
  if (!Number.isFinite(budgetInr) || budgetInr < 500 || budgetInr > 5000000) {
    return { ok: false, error: 'Please enter a valid total budget in INR (₹500 – ₹50,00,000).' };
  }
  if (!VALID_STYLES.includes(travelStyleRaw)) {
    return { ok: false, error: 'Please pick a valid travel style.' };
  }

  return {
    ok: true,
    data: {
      startingCity,
      destination,
      days,
      travellers,
      budgetInr,
      travelStyle: travelStyleRaw,
      foodPreference,
    },
  };
}

function toSafeNumber(val: unknown): number {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function normalizeDayPlan(rawDay: Partial<DayPlan>, fallbackDayNumber: number): DayPlan {
  const morning = {
    timeWindow: sanitizeText(rawDay.morning?.timeWindow, 40) || '9:00 AM – 12:00 PM',
    title: sanitizeText(rawDay.morning?.title, 90) || 'Morning exploration',
    description: sanitizeText(rawDay.morning?.description, 280) || 'Start your day exploring key local landmarks.',
    neighborhood: sanitizeText(rawDay.morning?.neighborhood, 80) || 'Central area',
    estimatedCostInr: toSafeNumber(rawDay.morning?.estimatedCostInr),
  };
  const afternoon = {
    timeWindow: sanitizeText(rawDay.afternoon?.timeWindow, 40) || '1:30 PM – 4:30 PM',
    title: sanitizeText(rawDay.afternoon?.title, 90) || 'Afternoon sights',
    description: sanitizeText(rawDay.afternoon?.description, 280) || 'Enjoy local culture and scenic views.',
    neighborhood: sanitizeText(rawDay.afternoon?.neighborhood, 80) || 'Old town',
    estimatedCostInr: toSafeNumber(rawDay.afternoon?.estimatedCostInr),
  };
  const evening = {
    timeWindow: sanitizeText(rawDay.evening?.timeWindow, 40) || '5:30 PM – 8:30 PM',
    title: sanitizeText(rawDay.evening?.title, 90) || 'Evening leisure',
    description: sanitizeText(rawDay.evening?.description, 280) || 'Unwind with sunset views and a local stroll.',
    neighborhood: sanitizeText(rawDay.evening?.neighborhood, 80) || 'Promenade',
    estimatedCostInr: toSafeNumber(rawDay.evening?.estimatedCostInr),
  };

  const validMeals = ['Breakfast', 'Lunch', 'Dinner', 'Local Snack'] as const;
  const rawFoods = Array.isArray(rawDay.foodSuggestions) ? rawDay.foodSuggestions : [];
  const foodSuggestions = rawFoods.slice(0, 4).map((f, idx) => {
    const mealCandidate = sanitizeText(f?.meal, 20);
    const meal = (validMeals as readonly string[]).includes(mealCandidate)
      ? (mealCandidate as DayPlan['foodSuggestions'][number]['meal'])
      : validMeals[Math.min(idx, validMeals.length - 1)];
    return {
      meal,
      dishAndPlace: sanitizeText(f?.dishAndPlace, 120) || 'Local favourite eatery',
      note: sanitizeText(f?.note, 160) || 'Matches your food preference.',
      estimatedCostInr: toSafeNumber(f?.estimatedCostInr),
    };
  });

  const activitiesSum = morning.estimatedCostInr + afternoon.estimatedCostInr + evening.estimatedCostInr;
  const foodSum = foodSuggestions.reduce((acc, item) => acc + item.estimatedCostInr, 0);

  return {
    day:
      Number.isInteger(rawDay.day) && (rawDay.day as number) > 0
        ? (rawDay.day as number)
        : fallbackDayNumber,
    title: sanitizeText(rawDay.title, 80) || `Day ${fallbackDayNumber} Highlights`,
    summary:
      sanitizeText(rawDay.summary, 200) ||
      'A balanced day of sightseeing, local food, and easy pacing.',
    morning,
    afternoon,
    evening,
    foodSuggestions,
    estimatedActivitiesCostInr: activitiesSum,
    estimatedFoodCostInr: foodSum,
    localTransportNote:
      sanitizeText(rawDay.localTransportNote, 160) ||
      'Use local cabs, autos, or rentals between stops.',
    localTransportCostInr: toSafeNumber(rawDay.localTransportCostInr),
    dayTip: sanitizeText(rawDay.dayTip, 180) || 'Keep water and comfortable shoes handy.',
  };
}

function formatInrServer(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function buildBudgetAssessment(
  userBudgetInr: number,
  estimatedTotalInr: number,
  advice?: { headline?: string; explanation?: string; savingTips?: string[] }
): BudgetAssessment {
  const differenceInr = userBudgetInr - estimatedTotalInr;
  const isLow = estimatedTotalInr > userBudgetInr;
  const isTight = !isLow && estimatedTotalInr > userBudgetInr * 0.9;

  const tips = Array.isArray(advice?.savingTips)
    ? advice.savingTips.map((t) => sanitizeText(t, 160)).filter(Boolean).slice(0, 3)
    : [];

  if (isLow) {
    const shortfall = Math.abs(differenceInr);
    return {
      isLow: true,
      isTight: false,
      userBudgetInr,
      estimatedTotalInr,
      differenceInr,
      headline: `Budget looks too low by about ${formatInrServer(shortfall)}`,
      explanation:
        sanitizeText(advice?.explanation, 280) ||
        `A realistic estimate for this trip comes to roughly ${formatInrServer(estimatedTotalInr)}, which is above your ${formatInrServer(userBudgetInr)} budget. Consider the tips below or increase your budget for a comfortable trip.`,
      savingTips:
        tips.length > 0
          ? tips
          : [
              'Switch to overnight sleeper/AC trains or buses instead of flights.',
              'Choose well-rated homestays, hostels, or guesthouses a little outside the main hub.',
              'Pick local thalis and street cafes for lunches and reserve splurge meals for one evening.',
            ],
    };
  }

  if (isTight) {
    return {
      isLow: false,
      isTight: true,
      userBudgetInr,
      estimatedTotalInr,
      differenceInr,
      headline: `Budget is tight with ${formatInrServer(differenceInr)} buffer`,
      explanation:
        sanitizeText(advice?.explanation, 280) ||
        `Your ${formatInrServer(userBudgetInr)} budget covers the estimated ${formatInrServer(estimatedTotalInr)}, leaving a slim cushion for shopping or price surges.`,
      savingTips: tips,
    };
  }

  return {
    isLow: false,
    isTight: false,
    userBudgetInr,
    estimatedTotalInr,
    differenceInr,
    headline: `Budget looks comfortable (${formatInrServer(differenceInr)} buffer)`,
    explanation:
      sanitizeText(advice?.explanation, 280) ||
      `Your ${formatInrServer(userBudgetInr)} budget comfortably covers the estimated ${formatInrServer(estimatedTotalInr)} for travel, stay, food, and activities.`,
    savingTips: tips,
  };
}

function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function mapGeminiError(err: unknown): { status: number; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      error:
        'Trip planner service key is not configured on the server. Please set GEMINI_API_KEY in your environment variables.',
    };
  }

  const lower = message.toLowerCase();
  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid')
  ) {
    return {
      status: 403,
      error: 'The API key could not be validated. Please check GEMINI_API_KEY in your environment variables.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      error:
        'The planning service is temporarily busy (rate limit reached). Your inputs are saved — please wait a moment and tap Retry.',
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      error: 'Generating the plan took too long. Your inputs are saved — please tap Retry.',
    };
  }

  console.error('Gemini API error:', message);
  return {
    status: 502,
    error: 'Could not generate the trip plan right now. Your inputs are saved — please tap Retry.',
  };
}

async function callGeminiJson<T>(
  systemInstruction: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getAiClient();
  const modelPlan: Array<{ model: string; thinking: 'low' | 'minimal'; timeoutMs: number }> = [
    { model: 'gemini-helium', thinking: 'low', timeoutMs: 16000 },
    { model: 'gemini-3.5-flash-lite', thinking: 'minimal', timeoutMs: 28000 },
  ];

  let lastError: unknown;

  for (const plan of modelPlan) {
    const started = Date.now();
    try {
      const interaction = await ai.interactions.create(
        {
          model: plan.model,
          input: prompt,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: plan.thinking },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
        },
        { timeout: plan.timeoutMs, maxRetries: 0 }
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error(`Empty response from ${plan.model}`);
      }
      const cleaned = extractJsonPayload(text);
      const parsed = JSON.parse(cleaned) as T;
      console.log(`[itinerary] ${plan.model} succeeded in ${Date.now() - started}ms`);
      return parsed;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      console.warn(
        `[itinerary] ${plan.model} failed in ${Date.now() - started}ms:`,
        msg.slice(0, 220)
      );
      if (lower.includes('403') || lower.includes('api_key_invalid') || lower.includes('missing')) {
        throw err;
      }
    }
  }

  throw lastError;
}

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export async function generateItineraryData(rawBody: unknown): Promise<ServiceResult<TripItinerary>> {
  const validation = validateTripInput(rawBody);
  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const input = validation.data;
  const systemInstruction = `You are Nomado, an experienced Indian travel planner who gives realistic, HONEST cost estimates in Indian Rupees (INR).
Rules:
- Be truthful about real-world costs in India (trains, buses, flights, stays, autos/cabs, entry tickets, meals). NEVER artificially shrink costs to squeeze an unrealistically low budget! If the user's budget is too low for the route, nights, and travellers, STILL give realistic market-rate estimates so the app can warn them clearly.
- All monetary estimates inside every activity, food suggestion, transport cost, and costBreakdown must be TOTALS for ALL ${input.travellers} traveller(s) combined, in whole INR numbers.
- Respect the requested food preference strictly (${input.foodPreference}). Recommend authentic local dishes and realistic eateries/styles.
- Match the travel style (${input.travelStyle}) in pacing, number of stops, and daily energy.
- Make each day geographically logical so travellers don't zigzag across town.
- Mention arrival on Day 1 and departure pacing on Day ${input.days} naturally where appropriate.
- Keep descriptions crisp, friendly, practical, and easy to scan on a mobile screen. No markdown formatting, no asterisks, no emojis.`;

  const prompt = `Plan a ${input.days}-day trip from ${input.startingCity} to ${input.destination} for ${input.travellers} traveller(s).
Total budget (all-inclusive): ₹${input.budgetInr.toLocaleString('en-IN')} INR
Travel style: ${input.travelStyle}
Food preference: ${input.foodPreference}

Provide:
- Exactly ${input.days} days with day numbers 1 through ${input.days}.
- For each day: morning, afternoon, and evening plans (realistic time windows, neighborhoods, crisp descriptions, total INR cost for ${input.travellers} traveller(s)), 3 to 4 food suggestions (Breakfast, Lunch, Dinner, and optional Local Snack matching ${input.foodPreference}), local transport note + cost, and one practical tip.
- Realistic overall costBreakdown for the entire trip (${input.days} days, ${Math.max(1, input.days - 1)} night(s) stay unless 1-day trip which has 0 or 1 night as sensible, round-trip travel from ${input.startingCity} to ${input.destination} plus local transit, total food, and total activities) for ALL ${input.travellers} traveller(s).
- Tailored budgetAdvice with 3 concrete saving tips for this exact route.`;

  try {
    type RawResponse = {
      tripTitle?: string;
      overview?: string;
      bestTimeNote?: string;
      suggestedTransportMode?: string;
      days?: Partial<DayPlan>[];
      costBreakdown?: Partial<CostBreakdown>;
      budgetAdvice?: {
        headline?: string;
        explanation?: string;
        savingTips?: string[];
      };
    };

    const parsed = await callGeminiJson<RawResponse>(systemInstruction, prompt, ITINERARY_SCHEMA);
    const rawDays = Array.isArray(parsed.days) ? parsed.days : [];
    const days: DayPlan[] = rawDays
      .slice(0, input.days)
      .map((d, idx) => normalizeDayPlan(d, idx + 1));

    if (days.length === 0) {
      return { ok: false, status: 502, error: 'The itinerary came back empty. Please try again.' };
    }

    const daysFoodSum = days.reduce((sum, d) => sum + d.estimatedFoodCostInr, 0);
    const daysActivitiesSum = days.reduce((sum, d) => sum + d.estimatedActivitiesCostInr, 0);
    const daysLocalTransportSum = days.reduce((sum, d) => sum + d.localTransportCostInr, 0);

    const modelTravel = toSafeNumber(parsed.costBreakdown?.travelInr);
    const travelInr = Math.max(modelTravel, daysLocalTransportSum);
    const stayInr = toSafeNumber(parsed.costBreakdown?.stayInr);
    const foodInr = daysFoodSum > 0 ? daysFoodSum : toSafeNumber(parsed.costBreakdown?.foodInr);
    const activitiesInr =
      daysActivitiesSum > 0 ? daysActivitiesSum : toSafeNumber(parsed.costBreakdown?.activitiesInr);
    const totalEstimatedInr = travelInr + stayInr + foodInr + activitiesInr;

    const costBreakdown: CostBreakdown = {
      travelInr,
      travelNote:
        sanitizeText(parsed.costBreakdown?.travelNote, 140) ||
        `Round-trip ${input.startingCity}–${input.destination} & local transit`,
      stayInr,
      stayNote:
        sanitizeText(parsed.costBreakdown?.stayNote, 140) ||
        `${Math.max(0, input.days - 1)} night(s) for ${input.travellers} traveller(s)`,
      foodInr,
      foodNote:
        sanitizeText(parsed.costBreakdown?.foodNote, 140) ||
        `${input.foodPreference} meals & snacks across ${days.length} day(s)`,
      activitiesInr,
      activitiesNote:
        sanitizeText(parsed.costBreakdown?.activitiesNote, 140) ||
        `Entry fees, tours & experiences across ${days.length} day(s)`,
      totalEstimatedInr,
    };

    const itinerary: TripItinerary = {
      tripTitle: sanitizeText(parsed.tripTitle, 100) || `${input.destination} Trip`,
      overview:
        sanitizeText(parsed.overview, 320) ||
        `A ${input.travelStyle} ${days.length}-day itinerary from ${input.startingCity} to ${input.destination}.`,
      bestTimeNote:
        sanitizeText(parsed.bestTimeNote, 140) || 'Check seasonal weather before booking.',
      suggestedTransportMode:
        sanitizeText(parsed.suggestedTransportMode, 90) || 'Train, flight, or intercity drive',
      days,
      costBreakdown,
      budgetAssessment: buildBudgetAssessment(input.budgetInr, totalEstimatedInr, parsed.budgetAdvice),
      generatedAt: new Date().toISOString(),
    };

    return { ok: true, data: itinerary };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, status: mapped.status, error: mapped.error };
  }
}

export async function regenerateDayData(rawBody: unknown): Promise<ServiceResult<{ day: DayPlan }>> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const validation = validateTripInput(body.tripInput);
  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const input = validation.data;
  const dayNumber = Math.round(Number(body.dayNumber));
  if (!Number.isFinite(dayNumber) || dayNumber < 1 || dayNumber > input.days) {
    return { ok: false, status: 400, error: 'Invalid day number.' };
  }

  const currentDayTitle = sanitizeText(body.currentDayTitle, 120);
  const otherDayTitles = Array.isArray(body.otherDayTitles)
    ? body.otherDayTitles.map((t) => sanitizeText(t, 100)).filter(Boolean).slice(0, 10)
    : [];
  const otherActivities = Array.isArray(body.otherActivities)
    ? body.otherActivities.map((t) => sanitizeText(t, 100)).filter(Boolean).slice(0, 24)
    : [];
  const customInstruction = sanitizeText(body.customInstruction, 220);

  const systemInstruction = `You are Nomado, an experienced Indian travel planner refreshing a SINGLE day of an existing trip.
Rules:
- Generate a genuinely FRESH and DIFFERENT plan for Day ${dayNumber} in ${input.destination} — avoid repeating the previous plan or the attractions listed from other days.
- All INR costs must be realistic totals for ALL ${input.travellers} traveller(s) combined, matching the trip style (${input.travelStyle}) and food preference (${input.foodPreference}).
- Keep descriptions crisp, practical, friendly, and easy to read on mobile. No markdown, no asterisks, no emojis.`;

  const prompt = `Regenerate ONLY Day ${dayNumber} of a ${input.days}-day ${input.travelStyle} trip from ${input.startingCity} to ${input.destination} for ${input.travellers} traveller(s).
Total trip budget reference: ₹${input.budgetInr.toLocaleString('en-IN')} INR
Food preference: ${input.foodPreference}
${currentDayTitle ? `Previous Day ${dayNumber} theme to replace: "${currentDayTitle}"` : ''}
${otherDayTitles.length > 0 ? `Other days in this trip (do NOT duplicate these): ${otherDayTitles.join('; ')}` : ''}
${otherActivities.length > 0 ? `Places already scheduled on other days (avoid repeating): ${otherActivities.join(', ')}` : ''}
${customInstruction ? `Special request for this new day: "${customInstruction}"` : 'Offer a fresh mix of sights, atmosphere, and food spots.'}

Return a complete Day ${dayNumber} plan with morning, afternoon, evening, 3-4 foodSuggestions, localTransportNote, localTransportCostInr, and dayTip.`;

  try {
    const rawDay = await callGeminiJson<Partial<DayPlan>>(systemInstruction, prompt, DAY_PLAN_SCHEMA);
    const normalized = normalizeDayPlan({ ...rawDay, day: dayNumber }, dayNumber);
    return { ok: true, data: { day: normalized } };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, status: mapped.status, error: mapped.error };
  }
}
