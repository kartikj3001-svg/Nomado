import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import type { Request, Response } from 'express';
import type {
  BudgetAssessment,
  CostBreakdown,
  DayPlan,
  TravelStyle,
  TripInput,
  TripItinerary,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const VALID_STYLES: TravelStyle[] = ['relaxed', 'packed', 'adventure', 'family'];

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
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

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateTripInput(raw: unknown): { ok: true; data: TripInput } | { ok: false; error: string } {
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
    day: Number.isInteger(rawDay.day) && (rawDay.day as number) > 0 ? (rawDay.day as number) : fallbackDayNumber,
    title: sanitizeText(rawDay.title, 80) || `Day ${fallbackDayNumber} Highlights`,
    summary: sanitizeText(rawDay.summary, 200) || 'A balanced day of sightseeing, local food, and easy pacing.',
    morning,
    afternoon,
    evening,
    foodSuggestions,
    estimatedActivitiesCostInr: activitiesSum,
    estimatedFoodCostInr: foodSum,
    localTransportNote: sanitizeText(rawDay.localTransportNote, 160) || 'Use local cabs, autos, or rentals between stops.',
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

function handleGeminiError(res: Response, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(500).json({
      error: 'Trip planner service key is not configured. Please check Settings > Secrets.',
    });
    return;
  }

  const lower = message.toLowerCase();
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    res.status(403).json({
      error: 'The API key could not be validated. Please check Settings > Secrets.',
    });
    return;
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    res.status(429).json({
      error: 'The planning service is temporarily busy (rate limit reached). Your inputs are saved — please wait a moment and tap Retry.',
    });
    return;
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    res.status(504).json({
      error: 'Generating the plan took too long. Your inputs are saved — please tap Retry.',
    });
    return;
  }

  console.error('Gemini API error:', message);
  res.status(502).json({
    error: 'Could not generate the trip plan right now. Your inputs are saved — please tap Retry.',
  });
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
      console.warn(`[itinerary] ${plan.model} failed in ${Date.now() - started}ms:`, msg.slice(0, 220));
      // Fail immediately on auth/missing-key errors
      if (lower.includes('403') || lower.includes('api_key_invalid') || lower.includes('missing')) {
        throw err;
      }
      // On 429/timeout/404/parse error, fall straight through to the next model
    }
  }

  throw lastError;
}

const app = express();
app.use(express.json({ limit: '256kb' }));

app.post('/api/itinerary/generate', async (req: Request, res: Response) => {
  const validation = validateTripInput(req.body);
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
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
      res.status(502).json({ error: 'The itinerary came back empty. Please try again.' });
      return;
    }

    // Reconcile day totals with breakdown honestly
    const daysFoodSum = days.reduce((sum, d) => sum + d.estimatedFoodCostInr, 0);
    const daysActivitiesSum = days.reduce((sum, d) => sum + d.estimatedActivitiesCostInr, 0);
    const daysLocalTransportSum = days.reduce((sum, d) => sum + d.localTransportCostInr, 0);

    const modelTravel = toSafeNumber(parsed.costBreakdown?.travelInr);
    const travelInr = Math.max(modelTravel, daysLocalTransportSum);
    const stayInr = input.days === 1 ? toSafeNumber(parsed.costBreakdown?.stayInr) : toSafeNumber(parsed.costBreakdown?.stayInr);
    const foodInr = daysFoodSum > 0 ? daysFoodSum : toSafeNumber(parsed.costBreakdown?.foodInr);
    const activitiesInr = daysActivitiesSum > 0 ? daysActivitiesSum : toSafeNumber(parsed.costBreakdown?.activitiesInr);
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
      bestTimeNote: sanitizeText(parsed.bestTimeNote, 140) || 'Check seasonal weather before booking.',
      suggestedTransportMode:
        sanitizeText(parsed.suggestedTransportMode, 90) || 'Train, flight, or intercity drive',
      days,
      costBreakdown,
      budgetAssessment: buildBudgetAssessment(input.budgetInr, totalEstimatedInr, parsed.budgetAdvice),
      generatedAt: new Date().toISOString(),
    };

    res.json(itinerary);
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post('/api/itinerary/regenerate-day', async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const validation = validateTripInput(body?.tripInput);
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const input = validation.data;
  const dayNumber = Math.round(Number(body?.dayNumber));
  if (!Number.isFinite(dayNumber) || dayNumber < 1 || dayNumber > input.days) {
    res.status(400).json({ error: 'Invalid day number.' });
    return;
  }

  const currentDayTitle = sanitizeText(body?.currentDayTitle, 120);
  const otherDayTitles = Array.isArray(body?.otherDayTitles)
    ? body.otherDayTitles.map((t) => sanitizeText(t, 100)).filter(Boolean).slice(0, 10)
    : [];
  const otherActivities = Array.isArray(body?.otherActivities)
    ? body.otherActivities.map((t) => sanitizeText(t, 100)).filter(Boolean).slice(0, 24)
    : [];
  const customInstruction = sanitizeText(body?.customInstruction, 220);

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
    res.json({ day: normalized });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

interface DestinationPhotoResponse {
  url: string;
  alt: string;
  photographer: string;
  license: string;
  licenseUrl?: string;
  creditLabel: string;
  creditUrl: string;
  source: 'unsplash' | 'pexels' | 'wikimedia';
}

const photoCache = new Map<string, { data: DestinationPhotoResponse | null; expiresAt: number }>();
const PHOTO_CACHE_TTL_MS = 1000 * 60 * 60 * 6;

const AI_OR_NON_PHOTO_RE =
  /\b(ai[\s_-]?generated|artificial\s+intelligence|midjourney|dall[\s_-]?e|stable\s*diffusion|flux\.?\d*|imagen|firefly|leonardo\.ai|bing\s+image\s+creator|synthetic|cgi|3d\s*render|digital\s*art|concept\s*art|illustration|painting|drawing|sketch|cartoon|watercolor|engraving|lithograph|woodcut|map|locator|flag|coat\s+of\s+arms|seal|emblem|logo|icon|symbol|badge|diagram|chart|graph|stamp|poster|plaque|banner|postcard|collage|screenshot|vector|svg|satellite|view\s+of\s+earth|landsat|sentinel-\d|remote\s+sensing|earth\s+observation|nasa\s+johnson|topograph|relief\s+map|iss\d+)\b/i;

function stripHtml(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isCleanPhotoMetadata(text: string): boolean {
  if (!text) return true;
  return !AI_OR_NON_PHOTO_RE.test(text);
}

const COMMONS_HEADERS = {
  'User-Agent': 'NomadoTripPlanner/1.0 (https://nomado.app; hello@nomado.app)',
};

async function fetchUnsplashPhoto(query: string, apiKey: string): Promise<DestinationPhotoResponse | null> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(`${query} India`)}&orientation=landscape&per_page=5&content_filter=high`;
  const resp = await fetch(url, {
    headers: { Authorization: `Client-ID ${apiKey}`, 'Accept-Version': 'v1' },
    signal: AbortSignal.timeout(6500),
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as {
    results?: Array<{
      alt_description?: string;
      description?: string;
      urls?: { regular?: string; small?: string };
      user?: { name?: string; links?: { html?: string } };
      links?: { html?: string };
    }>;
  };
  for (const item of json.results || []) {
    const combined = `${item.alt_description || ''} ${item.description || ''}`;
    if (!isCleanPhotoMetadata(combined)) continue;
    const imgUrl = item.urls?.regular || item.urls?.small;
    if (!imgUrl) continue;
    const photographer = item.user?.name?.trim() || 'Unsplash contributor';
    return {
      url: imgUrl,
      alt: item.alt_description?.trim() || `${query}, India`,
      photographer,
      license: 'Unsplash License',
      licenseUrl: 'https://unsplash.com/license',
      creditLabel: `${photographer} · Unsplash License`,
      creditUrl:
        item.links?.html || item.user?.links?.html
          ? `${item.links?.html || item.user?.links?.html}?utm_source=nomado&utm_medium=referral`
          : 'https://unsplash.com',
      source: 'unsplash',
    };
  }
  return null;
}

async function fetchPexelsPhoto(query: string, apiKey: string): Promise<DestinationPhotoResponse | null> {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(`${query} India`)}&orientation=landscape&per_page=5`;
  const resp = await fetch(url, {
    headers: { Authorization: apiKey },
    signal: AbortSignal.timeout(6500),
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as {
    photos?: Array<{
      alt?: string;
      photographer?: string;
      photographer_url?: string;
      url?: string;
      src?: { medium?: string; large?: string; large2x?: string };
    }>;
  };
  for (const item of json.photos || []) {
    if (!isCleanPhotoMetadata(item.alt || '')) continue;
    const imgUrl = item.src?.large || item.src?.medium;
    if (!imgUrl) continue;
    const photographer = item.photographer?.trim() || 'Pexels contributor';
    return {
      url: imgUrl,
      alt: item.alt?.trim() || `${query}, India`,
      photographer,
      license: 'Pexels License',
      licenseUrl: 'https://www.pexels.com/license/',
      creditLabel: `${photographer} · Pexels License`,
      creditUrl: item.url || item.photographer_url || 'https://www.pexels.com',
      source: 'pexels',
    };
  }
  return null;
}

interface CommonsPageInfo {
  title?: string;
  imageinfo?: Array<{
    mime?: string;
    width?: number;
    height?: number;
    thumburl?: string;
    url?: string;
    descriptionurl?: string;
    extmetadata?: {
      Artist?: { value?: string };
      Credit?: { value?: string };
      LicenseShortName?: { value?: string };
      LicenseUrl?: { value?: string };
      ImageDescription?: { value?: string };
      Categories?: { value?: string };
      ObjectName?: { value?: string };
    };
  }>;
}

function buildPhotoFromCommonsPage(
  page: CommonsPageInfo,
  displayPlace: string
): DestinationPhotoResponse | null {
  const info = page.imageinfo?.[0];
  if (!info) return null;
  const mime = info.mime || '';
  if (!/^image\/(jpeg|webp)$/i.test(mime)) return null;
  if ((info.width || 0) < 500 || (info.height || 0) < 300) return null;
  const ratio = (info.width || 1) / Math.max(1, info.height || 1);
  if (ratio < 0.7 || ratio > 2.6) return null;

  const meta = info.extmetadata || {};
  const titleText = page.title || '';
  const descText = stripHtml(meta.ImageDescription?.value);
  const categoriesText = stripHtml(meta.Categories?.value);
  const creditText = stripHtml(meta.Credit?.value);
  const objName = stripHtml(meta.ObjectName?.value);
  const rawArtist = stripHtml(meta.Artist?.value);
  const combinedCheck = `${titleText} ${descText} ${categoriesText} ${creditText} ${objName} ${rawArtist}`;
  if (!isCleanPhotoMetadata(combinedCheck)) return null;

  const license = stripHtml(meta.LicenseShortName?.value);
  if (!license) return null;
  const photographer =
    rawArtist && rawArtist.length <= 64
      ? rawArtist.replace(/^by\s+/i, '').trim()
      : 'Wikimedia contributor';
  const thumbUrl = info.thumburl || info.url;
  if (!thumbUrl) return null;

  const creditUrl =
    info.descriptionurl ||
    `https://commons.wikimedia.org/wiki/${encodeURIComponent(titleText.replace(/ /g, '_'))}`;
  const licenseUrl = meta.LicenseUrl?.value?.startsWith('http')
    ? meta.LicenseUrl.value
    : creditUrl;

  return {
    url: thumbUrl,
    alt: `${displayPlace}, India`,
    photographer,
    license,
    licenseUrl,
    creditLabel: `${photographer} · ${license}`,
    creditUrl,
    source: 'wikimedia',
  };
}

async function fetchCommonsMetadataForFiles(
  fileTitles: string[],
  displayPlace: string
): Promise<DestinationPhotoResponse | null> {
  if (!fileTitles.length) return null;
  const normalizedTitles = fileTitles.slice(0, 6).map((t) => (t.startsWith('File:') ? t : `File:${t}`));
  const commonsUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
    `&titles=${encodeURIComponent(normalizedTitles.join('|'))}` +
    `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1100`;

  const resp = await fetch(commonsUrl, {
    headers: COMMONS_HEADERS,
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as { query?: { pages?: Record<string, CommonsPageInfo> } };
  const pages = Object.values(json.query?.pages || {});
  for (const title of normalizedTitles) {
    const match = pages.find((p) => p.title?.replace(/_/g, ' ').toLowerCase() === title.replace(/_/g, ' ').toLowerCase());
    if (match) {
      const built = buildPhotoFromCommonsPage(match, displayPlace);
      if (built) return built;
    }
  }
  for (const p of pages) {
    const built = buildPhotoFromCommonsPage(p, displayPlace);
    if (built) return built;
  }
  return null;
}

async function fetchWikimediaPhoto(query: string): Promise<DestinationPhotoResponse | null> {
  const stopWords = new Set(['india', 'indian', 'the', 'of', 'in', 'and', 'lake', 'beach', 'hills', 'valley', 'town', 'city', 'fort', 'palace', 'temple', 'national', 'park', 'wildlife', 'sanctuary']);
  const queryTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  const primaryToken = queryTokens[0] || '';

  // Step 1: Try Wikipedia pageimage for the exact named place, then fetch full Commons photographer + licence metadata
  const wpUrl =
    `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=search&gsrnamespace=0&gsrlimit=4&gsrsearch=${encodeURIComponent(`${query} India`)}` +
    `&prop=pageimages&piprop=name`;

  try {
    const wpResp = await fetch(wpUrl, {
      headers: COMMONS_HEADERS,
      signal: AbortSignal.timeout(6500),
    });
    if (wpResp.ok) {
      const wpJson = (await wpResp.json()) as {
        query?: {
          pages?: Record<string, { index?: number; title?: string; pageimage?: string }>;
        };
      };
      const candidates = Object.values(wpJson.query?.pages || {})
        .sort((a, b) => (a.index || 99) - (b.index || 99))
        .filter((p) => {
          if (!p.pageimage || !isCleanPhotoMetadata(p.pageimage)) return false;
          if (!primaryToken) return true;
          return (p.title || '').toLowerCase().includes(primaryToken);
        })
        .map((p) => p.pageimage as string);

      if (candidates.length > 0) {
        const photo = await fetchCommonsMetadataForFiles(candidates, query);
        if (photo) return photo;
      }
    }
  } catch {
    // Fall through to direct Commons search
  }

  // Step 2: Direct Wikimedia Commons photograph search (bitmap JPEG only, strict metadata filter)
  const commonsSearchUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=search&gsrnamespace=6&gsrlimit=8` +
    `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${query} India -map -logo -flag -ai -painting -drawing -satellite -iss`)}` +
    `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1100`;

  const searchResp = await fetch(commonsSearchUrl, {
    headers: COMMONS_HEADERS,
    signal: AbortSignal.timeout(7000),
  });
  if (!searchResp.ok) return null;
  const searchJson = (await searchResp.json()) as {
    query?: { pages?: Record<string, CommonsPageInfo & { index?: number }> };
  };
  const pages = Object.values(searchJson.query?.pages || {}).sort(
    (a, b) => (a.index || 99) - (b.index || 99)
  );
  for (const page of pages) {
    if (primaryToken) {
      const info = page.imageinfo?.[0];
      const metaText = `${page.title || ''} ${stripHtml(info?.extmetadata?.ImageDescription?.value)} ${stripHtml(info?.extmetadata?.Categories?.value)}`.toLowerCase();
      if (!metaText.includes(primaryToken)) continue;
    }
    const built = buildPhotoFromCommonsPage(page, query);
    if (built) return built;
  }
  return null;
}

app.get('/api/photos/destination', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
  const cleanQuery = sanitizeText(rawQuery, 80);
  if (!cleanQuery) {
    res.status(400).json({ error: 'Missing destination query.' });
    return;
  }

  const cacheKey = `v3:${cleanQuery.toLowerCase()}`;
  const cached = photoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json({ photo: cached.data });
    return;
  }

  try {
    let photo: DestinationPhotoResponse | null = null;
    if (process.env.UNSPLASH_ACCESS_KEY) {
      photo = await fetchUnsplashPhoto(cleanQuery, process.env.UNSPLASH_ACCESS_KEY);
    }
    if (!photo && process.env.PEXELS_API_KEY) {
      photo = await fetchPexelsPhoto(cleanQuery, process.env.PEXELS_API_KEY);
    }
    if (!photo) {
      photo = await fetchWikimediaPhoto(cleanQuery);
    }

    photoCache.set(cacheKey, { data: photo, expiresAt: Date.now() + PHOTO_CACHE_TTL_MS });
    res.json({ photo });
  } catch (err) {
    console.warn(`Photo lookup failed for "${cleanQuery}":`, err instanceof Error ? err.message : err);
    photoCache.set(cacheKey, { data: null, expiresAt: Date.now() + 1000 * 60 * 5 });
    res.json({ photo: null });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nomado server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
