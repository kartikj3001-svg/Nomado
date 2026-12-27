export interface CityCoord {
  name: string;
  lat: number;
  lon: number;
}

const CITY_DATABASE: Record<string, [number, number]> = {
  // Indian metros & hubs
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  ncr: [28.6139, 77.209],
  gurgaon: [28.4595, 77.0266],
  gurugram: [28.4595, 77.0266],
  noida: [28.5355, 77.391],
  mumbai: [19.076, 72.8777],
  bombay: [19.076, 72.8777],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  madras: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  calcutta: [22.5726, 88.3639],
  hyderabad: [17.385, 78.4867],
  pune: [18.5204, 73.8567],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  vadodara: [22.3072, 73.1812],
  chandigarh: [30.7333, 76.7794],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  lucknow: [26.8467, 80.9462],
  nagpur: [21.1458, 79.0882],
  patna: [25.5941, 85.1376],
  bhubaneswar: [20.2961, 85.8245],
  guwahati: [26.1445, 91.7362],
  visakhapatnam: [17.6868, 83.2185],
  vizag: [17.6868, 83.2185],
  coimbatore: [11.0168, 76.9558],
  nashik: [19.9975, 73.7898],
  dehradun: [30.3165, 78.0322],
  rajkot: [22.3039, 70.8022],

  // Popular Indian travel destinations
  goa: [15.2993, 74.124],
  panaji: [15.4909, 73.8278],
  'north goa': [15.5553, 73.7517],
  'south goa': [15.01, 74.0232],
  jaipur: [26.9124, 75.7873],
  udaipur: [24.5854, 73.7125],
  jodhpur: [26.2389, 73.0243],
  jaisalmer: [26.9157, 70.9083],
  pushkar: [26.4897, 74.5511],
  ranthambore: [26.0173, 76.5026],
  'mount abu': [24.5926, 72.7156],
  agra: [27.1767, 78.0081],
  varanasi: [25.3176, 82.9739],
  banaras: [25.3176, 82.9739],
  khajuraho: [24.8318, 79.9199],
  amritsar: [31.634, 74.8723],
  rishikesh: [30.0869, 78.2676],
  haridwar: [29.9457, 78.1642],
  mussoorie: [30.4598, 78.0644],
  nainital: [29.3919, 79.4542],
  'jim corbett': [29.53, 78.7747],
  manali: [32.2432, 77.1892],
  shimla: [31.1048, 77.1734],
  kasol: [32.01, 77.315],
  dharamshala: [32.219, 76.3234],
  mcleodganj: [32.2426, 76.3213],
  spiti: [32.2461, 78.0349],
  bir: [32.0434, 76.7224],
  dalhousie: [32.5387, 75.971],
  leh: [34.1526, 77.5771],
  ladakh: [34.1526, 77.5771],
  srinagar: [34.0837, 74.7973],
  kashmir: [34.0837, 74.7973],
  gulmarg: [34.0484, 74.3805],
  pahalgam: [34.0161, 75.315],
  darjeeling: [27.041, 88.2663],
  gangtok: [27.3389, 88.6065],
  sikkim: [27.3389, 88.6065],
  shillong: [25.5788, 91.8933],
  meghalaya: [25.5788, 91.8933],
  cherrapunji: [25.2702, 91.7323],
  kaziranga: [26.5775, 93.1711],
  tawang: [27.5861, 91.8594],
  puri: [19.8135, 85.8312],
  konark: [19.8876, 86.0945],
  kutch: [23.7337, 69.8597],
  bhuj: [23.242, 69.6669],
  gir: [21.1243, 70.8242],
  lonavala: [18.7557, 73.4091],
  mahabaleshwar: [17.9307, 73.6477],
  alibaug: [18.6414, 72.8722],
  aurangabad: [19.8762, 75.3433],
  ajanta: [20.5519, 75.7033],
  ellora: [20.0258, 75.178],
  hampi: [15.335, 76.46],
  gokarna: [14.5479, 74.3188],
  coorg: [12.3375, 75.8069],
  madikeri: [12.4244, 75.7382],
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  chikmagalur: [13.3161, 75.772],
  ooty: [11.4102, 76.695],
  kodaikanal: [10.2381, 77.4892],
  pondicherry: [11.9416, 79.8083],
  puducherry: [11.9416, 79.8083],
  mahabalipuram: [12.6208, 80.1945],
  madurai: [9.9252, 78.1198],
  rameswaram: [9.2876, 79.3129],
  kanyakumari: [8.0883, 77.5385],
  kochi: [9.9312, 76.2673],
  cochin: [9.9312, 76.2673],
  munnar: [10.0889, 77.0595],
  alleppey: [9.4981, 76.3388],
  alappuzha: [9.4981, 76.3388],
  thekkady: [9.6031, 77.1615],
  wayanad: [11.6854, 76.132],
  varkala: [8.7379, 76.7163],
  kovalam: [8.4004, 76.9787],
  trivandrum: [8.5241, 76.9366],
  thiruvananthapuram: [8.5241, 76.9366],
  kerala: [10.8505, 76.2711],
  andaman: [11.7401, 92.6586],
  'port blair': [11.6234, 92.7265],
  havelock: [11.9693, 92.9877],
  lakshadweep: [10.5667, 72.6417],
  dawki: [25.1846, 92.0211],
  majuli: [26.95, 94.1667],
  pelling: [27.319, 88.2414],
  lachung: [27.6889, 88.7429],
  ujjain: [23.1765, 75.7885],
  omkareshwar: [22.2456, 76.1511],
  mandu: [22.3408, 75.4027],
  pachmarhi: [22.4674, 78.4346],
  sanchi: [23.4793, 77.7399],
  gopalpur: [19.2647, 84.9065],
  'bodh gaya': [24.6961, 84.9869],
  'araku valley': [18.3273, 82.8775],
  digha: [21.6266, 87.5074],
  mandarmani: [21.6626, 87.6946],
  shantiniketan: [23.6796, 87.685],
  kalimpong: [27.0594, 88.4695],
  diu: [20.7144, 70.9874],
  somnath: [20.888, 70.4012],
  tirupati: [13.6288, 79.4192],
  jabalpur: [23.1815, 79.9864],

  // Nearby & popular global escapes
  dubai: [25.2048, 55.2708],
  'abu dhabi': [24.4539, 54.3773],
  doha: [25.2854, 51.531],
  singapore: [1.3521, 103.8198],
  bangkok: [13.7563, 100.5018],
  phuket: [7.8804, 98.3923],
  krabi: [8.0863, 98.9063],
  bali: [-8.3405, 115.092],
  vietnam: [16.0544, 108.2022],
  hanoi: [21.0285, 105.8542],
  'kuala lumpur': [3.139, 101.6869],
  maldives: [4.1755, 73.5093],
  colombo: [6.9271, 79.8612],
  'sri lanka': [7.8731, 80.7718],
  kathmandu: [27.7172, 85.324],
  nepal: [27.7172, 85.324],
  bhutan: [27.5142, 89.6393],
  paro: [27.4305, 89.4133],
  thimphu: [27.4728, 89.639],
  tokyo: [35.6762, 139.6503],
  kyoto: [35.0116, 135.7681],
  seoul: [37.5665, 126.978],
  london: [51.5072, -0.1276],
  paris: [48.8566, 2.3522],
  rome: [41.9028, 12.4964],
  zurich: [47.3769, 8.5417],
  barcelona: [41.3874, 2.1686],
  amsterdam: [52.3676, 4.9041],
  istanbul: [41.0082, 28.9784],
  cairo: [30.0444, 31.2357],
  'new york': [40.7128, -74.006],
  sydney: [-33.8688, 151.2093],
  melbourne: [-37.8136, 144.9631],
  mauritius: [-20.3484, 57.5522],
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function resolveCityCoords(rawName: string, fallback: [number, number]): CityCoord {
  const clean = rawName.trim();
  if (!clean) {
    return { name: 'India', lat: fallback[0], lon: fallback[1] };
  }
  const key = clean.toLowerCase();
  if (CITY_DATABASE[key]) {
    const [lat, lon] = CITY_DATABASE[key];
    return { name: clean, lat, lon };
  }
  // Substring match for phrases like "Jaipur, Rajasthan" or "South Goa beaches"
  for (const [cityKey, coords] of Object.entries(CITY_DATABASE)) {
    if (key.includes(cityKey) || (cityKey.length >= 4 && cityKey.includes(key))) {
      return { name: clean, lat: coords[0], lon: coords[1] };
    }
  }
  // Deterministic regional fallback so unknown destinations still animate cleanly
  const h = hashString(key);
  const lat = 9 + (h % 23); // 9°N to 31°N
  const lon = 69 + ((h >> 5) % 24); // 69°E to 92°E
  return { name: clean, lat, lon };
}

export function estimateDistanceKm(a: CityCoord, b: CityCoord): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export const POPULAR_CITIES = [
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Pune',
  'Jaipur',
  'Goa',
  'Udaipur',
  'Manali',
  'Leh',
  'Coorg',
  'Munnar',
  'Darjeeling',
  'Rishikesh',
  'Varanasi',
  'Agra',
  'Kochi',
  'Gokarna',
  'Andaman',
  'Dubai',
  'Bali',
  'Singapore',
  'Bangkok',
];
