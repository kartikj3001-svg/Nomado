import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { Timestamp } from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type { TripInput, TripItinerary } from '../types';

export interface SavedTripRecord {
  id: string;
  ownerId: string;
  tripTitle: string;
  startingCity: string;
  destination: string;
  days: number;
  travellers: number;
  budgetInr: number;
  travelStyle: TripInput['travelStyle'];
  foodPreference: string;
  totalEstimatedInr: number;
  isBudgetLow: boolean;
  tripInput: TripInput;
  itinerary: TripItinerary;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function clampStr(v: string, max: number, fallback: string): string {
  const clean = (v || '').trim().slice(0, max);
  return clean || fallback;
}

export async function saveTripForUser(
  tripInput: TripInput,
  itinerary: TripItinerary,
  existingTripId?: string
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }
  if (!user.emailVerified) {
    throw new Error('EMAIL_NOT_VERIFIED');
  }

  const tripId =
    existingTripId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingTripId)
      ? existingTripId
      : `trip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const colPath = `users/${user.uid}/savedTrips`;
  const docPath = `${colPath}/${tripId}`;

  const cleanInput: TripInput = {
    startingCity: clampStr(tripInput.startingCity, 80, 'Origin'),
    destination: clampStr(tripInput.destination, 80, 'Destination'),
    days: Math.min(10, Math.max(1, Math.round(tripInput.days))),
    travellers: Math.min(20, Math.max(1, Math.round(tripInput.travellers))),
    budgetInr: Math.min(5000000, Math.max(500, Math.round(tripInput.budgetInr))),
    travelStyle: tripInput.travelStyle,
    foodPreference: clampStr(tripInput.foodPreference, 80, 'Vegetarian'),
    ...(tripInput.startDate && /^\d{4}-\d{2}-\d{2}$/.test(tripInput.startDate)
      ? { startDate: tripInput.startDate }
      : {}),
    ...(tripInput.endDate && /^\d{4}-\d{2}-\d{2}$/.test(tripInput.endDate)
      ? { endDate: tripInput.endDate }
      : {}),
  };

  const payload = {
    ownerId: user.uid,
    tripTitle: clampStr(itinerary.tripTitle, 120, `${cleanInput.destination} Trip`),
    startingCity: cleanInput.startingCity,
    destination: cleanInput.destination,
    days: cleanInput.days,
    travellers: cleanInput.travellers,
    budgetInr: cleanInput.budgetInr,
    travelStyle: cleanInput.travelStyle,
    foodPreference: cleanInput.foodPreference,
    totalEstimatedInr: Math.min(10000000, Math.max(0, Math.round(itinerary.costBreakdown.totalEstimatedInr))),
    isBudgetLow: Boolean(itinerary.budgetAssessment.isLow),
    tripInput: cleanInput,
    itinerary: {
      tripTitle: clampStr(itinerary.tripTitle, 120, `${cleanInput.destination} Trip`),
      overview: itinerary.overview,
      bestTimeNote: itinerary.bestTimeNote,
      suggestedTransportMode: itinerary.suggestedTransportMode,
      days: itinerary.days.slice(0, 10),
      costBreakdown: itinerary.costBreakdown,
      budgetAssessment: itinerary.budgetAssessment,
      generatedAt: itinerary.generatedAt || new Date().toISOString(),
    },
    ...(existingTripId
      ? { updatedAt: serverTimestamp() }
      : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
  };

  try {
    if (existingTripId) {
      await setDoc(doc(db, colPath, tripId), payload, { merge: true });
    } else {
      await setDoc(doc(db, colPath, tripId), payload);
    }
    return tripId;
  } catch (error) {
    handleFirestoreError(error, existingTripId ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

export async function listUserSavedTrips(): Promise<SavedTripRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];

  const colPath = `users/${user.uid}/savedTrips`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedTripRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteUserSavedTrip(tripId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('AUTH_REQUIRED');
  if (!user.emailVerified) throw new Error('EMAIL_NOT_VERIFIED');
  const colPath = `users/${user.uid}/savedTrips`;
  try {
    await deleteDoc(doc(db, colPath, tripId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colPath}/${tripId}`);
  }
}
