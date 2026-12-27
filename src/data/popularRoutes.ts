import type { TravelStyle } from '../types';

export type RouteRegion = 'North' | 'South' | 'West' | 'East' | 'Northeast' | 'Central';
export type RouteType = 'beach' | 'hills' | 'heritage' | 'spiritual';

export interface PopularRoute {
  id: string;
  from: string;
  to: string;
  approxDistanceKm: number;
  approxTravelTime: string;
  bestSeason: string;
  region: RouteRegion;
  type: RouteType;
  suggestedDays: number;
  suggestedBudgetInr: number;
  suggestedStyle: TravelStyle;
}

/**
 * Editable list of 100 popular travel routes across India.
 * Listed alphabetically by region/route rather than as a ranking.
 * Distances and travel times are approximate road/rail estimates.
 */
export const POPULAR_ROUTES: PopularRoute[] = [
  // NORTH — Hills, Heritage, Spiritual (24 routes)
  { id: 'r001', from: 'Delhi', to: 'Jaipur', approxDistanceKm: 280, approxTravelTime: '5–6 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r002', from: 'Delhi', to: 'Agra', approxDistanceKm: 230, approxTravelTime: '3–4 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'packed' },
  { id: 'r003', from: 'Delhi', to: 'Manali', approxDistanceKm: 530, approxTravelTime: '11–13 hrs', bestSeason: 'Oct–Jun', region: 'North', type: 'hills', suggestedDays: 4, suggestedBudgetInr: 26000, suggestedStyle: 'adventure' },
  { id: 'r004', from: 'Delhi', to: 'Shimla', approxDistanceKm: 345, approxTravelTime: '7–8 hrs', bestSeason: 'Mar–Jun, Oct–Dec', region: 'North', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'family' },
  { id: 'r005', from: 'Delhi', to: 'Rishikesh', approxDistanceKm: 245, approxTravelTime: '5–6 hrs', bestSeason: 'Sep–Apr', region: 'North', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 15000, suggestedStyle: 'adventure' },
  { id: 'r006', from: 'Delhi', to: 'Haridwar', approxDistanceKm: 220, approxTravelTime: '4–5 hrs', bestSeason: 'Oct–Apr', region: 'North', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r007', from: 'Delhi', to: 'Varanasi', approxDistanceKm: 820, approxTravelTime: '8–12 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'packed' },
  { id: 'r008', from: 'Delhi', to: 'Amritsar', approxDistanceKm: 450, approxTravelTime: '6–8 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r009', from: 'Delhi', to: 'Udaipur', approxDistanceKm: 660, approxTravelTime: '10–12 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'heritage', suggestedDays: 4, suggestedBudgetInr: 28000, suggestedStyle: 'relaxed' },
  { id: 'r010', from: 'Delhi', to: 'Jodhpur', approxDistanceKm: 590, approxTravelTime: '9–11 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 24000, suggestedStyle: 'packed' },
  { id: 'r011', from: 'Delhi', to: 'Jaisalmer', approxDistanceKm: 790, approxTravelTime: '13–15 hrs', bestSeason: 'Nov–Feb', region: 'North', type: 'heritage', suggestedDays: 4, suggestedBudgetInr: 28000, suggestedStyle: 'adventure' },
  { id: 'r012', from: 'Delhi', to: 'Mussoorie', approxDistanceKm: 290, approxTravelTime: '6–7 hrs', bestSeason: 'Mar–Jun, Sep–Nov', region: 'North', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'relaxed' },
  { id: 'r013', from: 'Delhi', to: 'Nainital', approxDistanceKm: 300, approxTravelTime: '6–7 hrs', bestSeason: 'Mar–Jun, Oct–Nov', region: 'North', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r014', from: 'Delhi', to: 'Dharamshala', approxDistanceKm: 480, approxTravelTime: '10–11 hrs', bestSeason: 'Mar–Jun, Sep–Nov', region: 'North', type: 'hills', suggestedDays: 4, suggestedBudgetInr: 22000, suggestedStyle: 'relaxed' },
  { id: 'r015', from: 'Delhi', to: 'Kasol', approxDistanceKm: 515, approxTravelTime: '11–13 hrs', bestSeason: 'Mar–Jun, Oct–Nov', region: 'North', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'adventure' },
  { id: 'r016', from: 'Delhi', to: 'Leh', approxDistanceKm: 980, approxTravelTime: '1.5 hr flight / 2 days road', bestSeason: 'May–Sep', region: 'North', type: 'hills', suggestedDays: 6, suggestedBudgetInr: 55000, suggestedStyle: 'adventure' },
  { id: 'r017', from: 'Delhi', to: 'Srinagar', approxDistanceKm: 810, approxTravelTime: '1.5 hr flight / 16 hrs road', bestSeason: 'Apr–Oct', region: 'North', type: 'hills', suggestedDays: 5, suggestedBudgetInr: 42000, suggestedStyle: 'family' },
  { id: 'r018', from: 'Delhi', to: 'Pushkar', approxDistanceKm: 405, approxTravelTime: '7–8 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'relaxed' },
  { id: 'r019', from: 'Chandigarh', to: 'Manali', approxDistanceKm: 310, approxTravelTime: '7–8 hrs', bestSeason: 'Oct–Jun', region: 'North', type: 'hills', suggestedDays: 4, suggestedBudgetInr: 22000, suggestedStyle: 'adventure' },
  { id: 'r020', from: 'Chandigarh', to: 'Shimla', approxDistanceKm: 115, approxTravelTime: '3–4 hrs', bestSeason: 'Mar–Jun, Dec–Jan', region: 'North', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'family' },
  { id: 'r021', from: 'Chandigarh', to: 'Spiti', approxDistanceKm: 495, approxTravelTime: '13–15 hrs', bestSeason: 'Jun–Sep', region: 'North', type: 'hills', suggestedDays: 6, suggestedBudgetInr: 42000, suggestedStyle: 'adventure' },
  { id: 'r022', from: 'Chandigarh', to: 'Amritsar', approxDistanceKm: 230, approxTravelTime: '4–5 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'family' },
  { id: 'r023', from: 'Jaipur', to: 'Udaipur', approxDistanceKm: 395, approxTravelTime: '6–7 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'relaxed' },
  { id: 'r024', from: 'Lucknow', to: 'Varanasi', approxDistanceKm: 315, approxTravelTime: '5–6 hrs', bestSeason: 'Oct–Mar', region: 'North', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'packed' },

  // WEST — Beach, Hills, Heritage, Spiritual (20 routes)
  { id: 'r025', from: 'Mumbai', to: 'Goa', approxDistanceKm: 590, approxTravelTime: '9–11 hrs / 1 hr flight', bestSeason: 'Nov–Feb', region: 'West', type: 'beach', suggestedDays: 4, suggestedBudgetInr: 32000, suggestedStyle: 'relaxed' },
  { id: 'r026', from: 'Mumbai', to: 'Lonavala', approxDistanceKm: 85, approxTravelTime: '2–2.5 hrs', bestSeason: 'Jul–Feb', region: 'West', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'relaxed' },
  { id: 'r027', from: 'Mumbai', to: 'Mahabaleshwar', approxDistanceKm: 260, approxTravelTime: '5–6 hrs', bestSeason: 'Oct–Jun', region: 'West', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r028', from: 'Mumbai', to: 'Alibaug', approxDistanceKm: 95, approxTravelTime: '1 hr ferry / 3 hrs road', bestSeason: 'Nov–Feb', region: 'West', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r029', from: 'Mumbai', to: 'Udaipur', approxDistanceKm: 755, approxTravelTime: '12–14 hrs / 1.5 hr flight', bestSeason: 'Oct–Mar', region: 'West', type: 'heritage', suggestedDays: 4, suggestedBudgetInr: 34000, suggestedStyle: 'relaxed' },
  { id: 'r030', from: 'Mumbai', to: 'Jaipur', approxDistanceKm: 1140, approxTravelTime: '1.8 hr flight / 16 hrs train', bestSeason: 'Oct–Mar', region: 'West', type: 'heritage', suggestedDays: 4, suggestedBudgetInr: 36000, suggestedStyle: 'family' },
  { id: 'r031', from: 'Mumbai', to: 'Aurangabad', approxDistanceKm: 335, approxTravelTime: '6–7 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'packed' },
  { id: 'r032', from: 'Mumbai', to: 'Nashik', approxDistanceKm: 170, approxTravelTime: '3.5–4 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r033', from: 'Mumbai', to: 'Gokarna', approxDistanceKm: 710, approxTravelTime: '12–13 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'adventure' },
  { id: 'r034', from: 'Mumbai', to: 'Kutch', approxDistanceKm: 830, approxTravelTime: '14–16 hrs / 1.5 hr flight', bestSeason: 'Nov–Feb', region: 'West', type: 'heritage', suggestedDays: 4, suggestedBudgetInr: 30000, suggestedStyle: 'family' },
  { id: 'r035', from: 'Pune', to: 'Goa', approxDistanceKm: 450, approxTravelTime: '8–9 hrs', bestSeason: 'Nov–Feb', region: 'West', type: 'beach', suggestedDays: 4, suggestedBudgetInr: 26000, suggestedStyle: 'relaxed' },
  { id: 'r036', from: 'Pune', to: 'Mahabaleshwar', approxDistanceKm: 120, approxTravelTime: '3–3.5 hrs', bestSeason: 'Oct–Jun', region: 'West', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'family' },
  { id: 'r037', from: 'Pune', to: 'Lonavala', approxDistanceKm: 65, approxTravelTime: '1.5–2 hrs', bestSeason: 'Jul–Feb', region: 'West', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 9000, suggestedStyle: 'relaxed' },
  { id: 'r038', from: 'Pune', to: 'Alibaug', approxDistanceKm: 145, approxTravelTime: '3.5–4 hrs', bestSeason: 'Nov–Feb', region: 'West', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r039', from: 'Pune', to: 'Aurangabad', approxDistanceKm: 235, approxTravelTime: '4.5–5 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'packed' },
  { id: 'r040', from: 'Ahmedabad', to: 'Udaipur', approxDistanceKm: 260, approxTravelTime: '4.5–5 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r041', from: 'Ahmedabad', to: 'Kutch', approxDistanceKm: 400, approxTravelTime: '7–8 hrs', bestSeason: 'Nov–Feb', region: 'West', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'family' },
  { id: 'r042', from: 'Ahmedabad', to: 'Mount Abu', approxDistanceKm: 225, approxTravelTime: '4.5–5 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'relaxed' },
  { id: 'r043', from: 'Ahmedabad', to: 'Somnath', approxDistanceKm: 410, approxTravelTime: '7.5–8.5 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r044', from: 'Surat', to: 'Diu', approxDistanceKm: 365, approxTravelTime: '7–8 hrs', bestSeason: 'Oct–Mar', region: 'West', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'relaxed' },

  // SOUTH — Beach, Hills, Heritage, Spiritual (24 routes)
  { id: 'r045', from: 'Bengaluru', to: 'Coorg', approxDistanceKm: 255, approxTravelTime: '5.5–6.5 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'relaxed' },
  { id: 'r046', from: 'Bengaluru', to: 'Mysuru', approxDistanceKm: 145, approxTravelTime: '2.5–3 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'family' },
  { id: 'r047', from: 'Bengaluru', to: 'Ooty', approxDistanceKm: 270, approxTravelTime: '6–7 hrs', bestSeason: 'Oct–Jun', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'family' },
  { id: 'r048', from: 'Bengaluru', to: 'Chikmagalur', approxDistanceKm: 245, approxTravelTime: '4.5–5.5 hrs', bestSeason: 'Sep–Mar', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'adventure' },
  { id: 'r049', from: 'Bengaluru', to: 'Hampi', approxDistanceKm: 345, approxTravelTime: '6.5–7.5 hrs', bestSeason: 'Oct–Feb', region: 'South', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'packed' },
  { id: 'r050', from: 'Bengaluru', to: 'Gokarna', approxDistanceKm: 485, approxTravelTime: '9–10 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'adventure' },
  { id: 'r051', from: 'Bengaluru', to: 'Wayanad', approxDistanceKm: 280, approxTravelTime: '6–7 hrs', bestSeason: 'Oct–May', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'relaxed' },
  { id: 'r052', from: 'Bengaluru', to: 'Pondicherry', approxDistanceKm: 310, approxTravelTime: '6–7 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'relaxed' },
  { id: 'r053', from: 'Bengaluru', to: 'Goa', approxDistanceKm: 560, approxTravelTime: '9–11 hrs / 1 hr flight', bestSeason: 'Nov–Feb', region: 'South', type: 'beach', suggestedDays: 4, suggestedBudgetInr: 30000, suggestedStyle: 'relaxed' },
  { id: 'r054', from: 'Bengaluru', to: 'Kodaikanal', approxDistanceKm: 465, approxTravelTime: '9–10 hrs', bestSeason: 'Oct–Jun', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'relaxed' },
  { id: 'r055', from: 'Chennai', to: 'Pondicherry', approxDistanceKm: 155, approxTravelTime: '3–3.5 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r056', from: 'Chennai', to: 'Mahabalipuram', approxDistanceKm: 60, approxTravelTime: '1.5–2 hrs', bestSeason: 'Nov–Feb', region: 'South', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r057', from: 'Chennai', to: 'Madurai', approxDistanceKm: 460, approxTravelTime: '7–8 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'packed' },
  { id: 'r058', from: 'Chennai', to: 'Rameswaram', approxDistanceKm: 560, approxTravelTime: '9–10 hrs', bestSeason: 'Oct–Apr', region: 'South', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'family' },
  { id: 'r059', from: 'Chennai', to: 'Ooty', approxDistanceKm: 560, approxTravelTime: '9–11 hrs', bestSeason: 'Oct–Jun', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'family' },
  { id: 'r060', from: 'Chennai', to: 'Kodaikanal', approxDistanceKm: 530, approxTravelTime: '9–10 hrs', bestSeason: 'Oct–Jun', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'relaxed' },
  { id: 'r061', from: 'Chennai', to: 'Tirupati', approxDistanceKm: 135, approxTravelTime: '3–3.5 hrs', bestSeason: 'Sep–Mar', region: 'South', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r062', from: 'Chennai', to: 'Kanyakumari', approxDistanceKm: 705, approxTravelTime: '11–13 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'family' },
  { id: 'r063', from: 'Kochi', to: 'Munnar', approxDistanceKm: 130, approxTravelTime: '3.5–4.5 hrs', bestSeason: 'Sep–May', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'relaxed' },
  { id: 'r064', from: 'Kochi', to: 'Alleppey', approxDistanceKm: 55, approxTravelTime: '1.5–2 hrs', bestSeason: 'Nov–Feb', region: 'South', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 15000, suggestedStyle: 'relaxed' },
  { id: 'r065', from: 'Kochi', to: 'Varkala', approxDistanceKm: 165, approxTravelTime: '3.5–4.5 hrs', bestSeason: 'Nov–Mar', region: 'South', type: 'beach', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'relaxed' },
  { id: 'r066', from: 'Kochi', to: 'Thekkady', approxDistanceKm: 155, approxTravelTime: '4–5 hrs', bestSeason: 'Oct–Apr', region: 'South', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 15000, suggestedStyle: 'family' },
  { id: 'r067', from: 'Hyderabad', to: 'Hampi', approxDistanceKm: 375, approxTravelTime: '7–8 hrs', bestSeason: 'Oct–Feb', region: 'South', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'packed' },
  { id: 'r068', from: 'Hyderabad', to: 'Araku Valley', approxDistanceKm: 700, approxTravelTime: '12–14 hrs', bestSeason: 'Oct–Mar', region: 'South', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'adventure' },

  // EAST — Beach, Hills, Heritage, Spiritual (14 routes)
  { id: 'r069', from: 'Kolkata', to: 'Darjeeling', approxDistanceKm: 615, approxTravelTime: '10–12 hrs / 1 hr flight', bestSeason: 'Oct–Dec, Mar–May', region: 'East', type: 'hills', suggestedDays: 4, suggestedBudgetInr: 28000, suggestedStyle: 'relaxed' },
  { id: 'r070', from: 'Kolkata', to: 'Puri', approxDistanceKm: 500, approxTravelTime: '8–9 hrs train', bestSeason: 'Oct–Mar', region: 'East', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'family' },
  { id: 'r071', from: 'Kolkata', to: 'Digha', approxDistanceKm: 185, approxTravelTime: '4–4.5 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r072', from: 'Kolkata', to: 'Mandarmani', approxDistanceKm: 175, approxTravelTime: '4–4.5 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r073', from: 'Kolkata', to: 'Shantiniketan', approxDistanceKm: 165, approxTravelTime: '3–3.5 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 11000, suggestedStyle: 'relaxed' },
  { id: 'r074', from: 'Kolkata', to: 'Gangtok', approxDistanceKm: 675, approxTravelTime: '11–13 hrs / 1 hr flight', bestSeason: 'Oct–Dec, Mar–May', region: 'East', type: 'hills', suggestedDays: 4, suggestedBudgetInr: 32000, suggestedStyle: 'adventure' },
  { id: 'r075', from: 'Kolkata', to: 'Kalimpong', approxDistanceKm: 620, approxTravelTime: '11–12 hrs', bestSeason: 'Oct–May', region: 'East', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 24000, suggestedStyle: 'relaxed' },
  { id: 'r076', from: 'Kolkata', to: 'Andaman', approxDistanceKm: 1300, approxTravelTime: '2.2 hr flight', bestSeason: 'Nov–Apr', region: 'East', type: 'beach', suggestedDays: 5, suggestedBudgetInr: 48000, suggestedStyle: 'relaxed' },
  { id: 'r077', from: 'Kolkata', to: 'Konark', approxDistanceKm: 500, approxTravelTime: '8.5–9.5 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 17000, suggestedStyle: 'packed' },
  { id: 'r078', from: 'Kolkata', to: 'Bodh Gaya', approxDistanceKm: 475, approxTravelTime: '7–9 hrs train', bestSeason: 'Oct–Mar', region: 'East', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 14000, suggestedStyle: 'relaxed' },
  { id: 'r079', from: 'Bhubaneswar', to: 'Puri', approxDistanceKm: 65, approxTravelTime: '1.5–2 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r080', from: 'Bhubaneswar', to: 'Konark', approxDistanceKm: 65, approxTravelTime: '1.5–2 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 11000, suggestedStyle: 'packed' },
  { id: 'r081', from: 'Bhubaneswar', to: 'Gopalpur', approxDistanceKm: 175, approxTravelTime: '3.5–4 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'beach', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'relaxed' },
  { id: 'r082', from: 'Patna', to: 'Bodh Gaya', approxDistanceKm: 115, approxTravelTime: '2.5–3 hrs', bestSeason: 'Oct–Mar', region: 'East', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },

  // NORTHEAST — Hills, Heritage, Spiritual (9 routes)
  { id: 'r083', from: 'Guwahati', to: 'Shillong', approxDistanceKm: 100, approxTravelTime: '3–3.5 hrs', bestSeason: 'Oct–May', region: 'Northeast', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'relaxed' },
  { id: 'r084', from: 'Guwahati', to: 'Cherrapunji', approxDistanceKm: 150, approxTravelTime: '4–5 hrs', bestSeason: 'Sep–May', region: 'Northeast', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'adventure' },
  { id: 'r085', from: 'Guwahati', to: 'Tawang', approxDistanceKm: 510, approxTravelTime: '12–14 hrs', bestSeason: 'Mar–Oct', region: 'Northeast', type: 'spiritual', suggestedDays: 5, suggestedBudgetInr: 36000, suggestedStyle: 'adventure' },
  { id: 'r086', from: 'Guwahati', to: 'Kaziranga', approxDistanceKm: 195, approxTravelTime: '4–5 hrs', bestSeason: 'Nov–Apr', region: 'Northeast', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 22000, suggestedStyle: 'family' },
  { id: 'r087', from: 'Guwahati', to: 'Dawki', approxDistanceKm: 180, approxTravelTime: '5–5.5 hrs', bestSeason: 'Oct–Apr', region: 'Northeast', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 19000, suggestedStyle: 'adventure' },
  { id: 'r088', from: 'Guwahati', to: 'Majuli', approxDistanceKm: 345, approxTravelTime: '7–8 hrs + ferry', bestSeason: 'Oct–Mar', region: 'Northeast', type: 'spiritual', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'relaxed' },
  { id: 'r089', from: 'Shillong', to: 'Cherrapunji', approxDistanceKm: 55, approxTravelTime: '1.5–2 hrs', bestSeason: 'Sep–May', region: 'Northeast', type: 'hills', suggestedDays: 2, suggestedBudgetInr: 12000, suggestedStyle: 'adventure' },
  { id: 'r090', from: 'Gangtok', to: 'Pelling', approxDistanceKm: 115, approxTravelTime: '4–4.5 hrs', bestSeason: 'Oct–May', region: 'Northeast', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 20000, suggestedStyle: 'relaxed' },
  { id: 'r091', from: 'Gangtok', to: 'Lachung', approxDistanceKm: 115, approxTravelTime: '5–6 hrs', bestSeason: 'Mar–Jun, Oct–Dec', region: 'Northeast', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 24000, suggestedStyle: 'adventure' },

  // CENTRAL — Heritage, Spiritual, Hills (9 routes)
  { id: 'r092', from: 'Indore', to: 'Ujjain', approxDistanceKm: 55, approxTravelTime: '1.5–2 hrs', bestSeason: 'Oct–Mar', region: 'Central', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 9000, suggestedStyle: 'family' },
  { id: 'r093', from: 'Indore', to: 'Omkareshwar', approxDistanceKm: 80, approxTravelTime: '2–2.5 hrs', bestSeason: 'Oct–Mar', region: 'Central', type: 'spiritual', suggestedDays: 2, suggestedBudgetInr: 10000, suggestedStyle: 'family' },
  { id: 'r094', from: 'Indore', to: 'Mandu', approxDistanceKm: 95, approxTravelTime: '2.5–3 hrs', bestSeason: 'Aug–Mar', region: 'Central', type: 'heritage', suggestedDays: 2, suggestedBudgetInr: 11000, suggestedStyle: 'relaxed' },
  { id: 'r095', from: 'Indore', to: 'Pachmarhi', approxDistanceKm: 390, approxTravelTime: '7.5–8.5 hrs', bestSeason: 'Oct–Jun', region: 'Central', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'family' },
  { id: 'r096', from: 'Bhopal', to: 'Pachmarhi', approxDistanceKm: 210, approxTravelTime: '4.5–5.5 hrs', bestSeason: 'Oct–Jun', region: 'Central', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'family' },
  { id: 'r097', from: 'Bhopal', to: 'Sanchi', approxDistanceKm: 50, approxTravelTime: '1–1.5 hrs', bestSeason: 'Oct–Mar', region: 'Central', type: 'heritage', suggestedDays: 1, suggestedBudgetInr: 6000, suggestedStyle: 'packed' },
  { id: 'r098', from: 'Bhopal', to: 'Khajuraho', approxDistanceKm: 375, approxTravelTime: '6.5–7.5 hrs', bestSeason: 'Oct–Mar', region: 'Central', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 18000, suggestedStyle: 'packed' },
  { id: 'r099', from: 'Nagpur', to: 'Pachmarhi', approxDistanceKm: 260, approxTravelTime: '5.5–6 hrs', bestSeason: 'Oct–Jun', region: 'Central', type: 'hills', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'family' },
  { id: 'r100', from: 'Jabalpur', to: 'Khajuraho', approxDistanceKm: 255, approxTravelTime: '5–6 hrs', bestSeason: 'Oct–Mar', region: 'Central', type: 'heritage', suggestedDays: 3, suggestedBudgetInr: 16000, suggestedStyle: 'packed' },
];

export const ROUTE_REGIONS: RouteRegion[] = ['North', 'South', 'West', 'East', 'Northeast', 'Central'];
export const ROUTE_TYPES: Array<{ value: RouteType; label: string }> = [
  { value: 'beach', label: 'Beach' },
  { value: 'hills', label: 'Hills' },
  { value: 'heritage', label: 'Heritage' },
  { value: 'spiritual', label: 'Spiritual' },
];
