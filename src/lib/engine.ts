import type {
  FarmInputs,
  IrrigationDecision,
  Method,
  SoilType,
  Urgency,
  WeatherData,
} from './types';

export const METHOD_EFFICIENCY: Record<Method, number> = {
  Drip: 0.9,
  Sprinkler: 0.75,
  'Surface/Flood': 0.5,
};

const CROP_BASE_MM: Record<string, number> = {
  Wheat: 5.0, Rice: 8.0, Maize: 6.0, Cotton: 6.5, Sugarcane: 8.5, Other: 5.5,
};
const STAGE_FACTOR: Record<string, number> = {
  Sowing: 0.7, Vegetative: 1.2, Flowering: 1.3, Maturity: 0.8,
};
const SOIL_FACTOR: Record<SoilType, number> = {
  Sandy: 1.2, Loamy: 1.0, Clay: 0.85, Silty: 0.95,
};
// soil moisture % below which the crop is stressed
const MOISTURE_THRESHOLD: Record<string, number> = {
  Wheat: 25, Rice: 35, Maize: 27, Cotton: 26, Sugarcane: 32, Other: 28,
};
const STAGE_THRESHOLD_BONUS: Record<string, number> = {
  Sowing: 5, Vegetative: 0, Flowering: -3, Maturity: 5,
};

const ACRES_TO_M2 = 4046.86;

/** Rule-based net crop water need (litres) for the whole farm. */
export function ruleBasedLitres(inputs: FarmInputs, weather: WeatherData | null): number {
  const base = CROP_BASE_MM[inputs.crop] ?? 5.5;
  const stage = STAGE_FACTOR[inputs.growthStage] ?? 1;
  const soil = SOIL_FACTOR[inputs.soilType];
  const temp = weather ? weather.temperature : 25;
  const heat = 1 + Math.max(0, temp - 25) / 50;
  const hum = weather ? 1 + (50 - Math.min(weather.humidity, 50)) / 200 : 1;
  const wind = weather ? 1 + Math.min(weather.windSpeed, 40) / 200 : 1;

  const mmPerDay = base * stage * soil * heat * hum * wind;
  const litresPerDay = mmPerDay * inputs.farmArea * ACRES_TO_M2; // 1 mm over 1 m² = 1 L
  // deficit: how far below the crop's comfort point the soil is
  const threshold = MOISTURE_THRESHOLD[inputs.crop] + STAGE_THRESHOLD_BONUS[inputs.growthStage];
  const deficit = Math.max(0, threshold - inputs.soilMoisture);
  // cover 2 days of demand, scaled by deficit severity, minus expected rain in forecast
  const rainRelief = weather ? Math.min(weather.forecast.reduce((a, f) => a + f.rainMm, 0), 20) / 20 : 0;
  const demandLitres = litresPerDay * 2 * (0.5 + (deficit / threshold) * 0.8) * (1 - rainRelief * 0.4);
  return Math.max(0, Math.round(demandLitres));
}

export function decideIrrigation(inputs: FarmInputs, weather: WeatherData | null): IrrigationDecision {
  const threshold = MOISTURE_THRESHOLD[inputs.crop] + STAGE_THRESHOLD_BONUS[inputs.growthStage];
  const forecastRain = weather ? weather.forecast.reduce((a, f) => a + f.rainMm, 0) : 0;
  const litres = ruleBasedLitres(inputs, weather);
  const reasons: string[] = [];

  let score = 0;
  if (inputs.soilMoisture < threshold) {
    score += (threshold - inputs.soilMoisture) / threshold;
    reasons.push(
      `soil moisture (${inputs.soilMoisture}%) is below the ${threshold}% comfort point for ${inputs.crop} at the ${inputs.growthStage} stage`
    );
  } else {
    reasons.push(`soil moisture (${inputs.soilMoisture}%) is at or above the ${threshold}% comfort point for ${inputs.crop}`);
  }
  if (weather) {
    if (weather.temperature > 32) {
      score += 0.3;
      reasons.push(`temperature is high (${Math.round(weather.temperature)}°C), increasing water loss`);
    }
    if (forecastRain > 10) {
      score -= 0.4;
      reasons.push(`${Math.round(forecastRain)} mm of rain is expected in the next 7 days`);
    } else {
      reasons.push('little or no rain is expected in the 7-day forecast');
    }
  } else {
    reasons.push('live weather is unavailable, so the estimate uses average conditions');
  }

  const required = inputs.soilMoisture < threshold && !(forecastRain > 15 && inputs.soilMoisture > threshold - 6);
  let urgency: Urgency = 'Not required';
  if (required) {
    if (inputs.soilMoisture < threshold * 0.5 || (weather && weather.temperature > 38 && inputs.soilMoisture < threshold * 0.7)) urgency = 'Critical';
    else if (inputs.soilMoisture < threshold * 0.7) urgency = 'High';
    else if (inputs.soilMoisture < threshold * 0.9) urgency = 'Medium';
    else urgency = 'Low';
  }

  const suggestedTime = weather && weather.temperature > 32
    ? 'Early morning (5–8 AM) or evening (after 5 PM) to reduce evaporation'
    : 'Early morning (5–9 AM) for best absorption';

  const efficiency = METHOD_EFFICIENCY[inputs.method];
  const gross = Math.round(litres / efficiency);

  return {
    required,
    litres,
    urgency,
    suggestedTime,
    explanation: `${required ? 'Irrigation recommended because' : 'No irrigation needed because'} ${reasons.join('; ')}. Estimated net need is ${litres.toLocaleString()} L; using ${inputs.method} (~${Math.round(efficiency * 100)}% efficient) apply about ${gross.toLocaleString()} L.`,
  };
}

/** Gross litres when switching to a given method (net need / efficiency). */
export function grossForMethod(netLitres: number, m: Method): number {
  return Math.round(netLitres / METHOD_EFFICIENCY[m]);
}

export function recommendMethod(inputs: FarmInputs, availableWater: number, netLitres: number): { method: Method; why: string } {
  if (inputs.crop === 'Rice') {
    return { method: 'Surface/Flood', why: 'Rice is conventionally grown under flooded conditions; drip is unsuitable.' };
  }
  if (inputs.soilType === 'Sandy') {
    return { method: 'Drip', why: 'Sandy soil drains fast — drip delivers small, frequent doses with least loss.' };
  }
  if (availableWater > 0 && availableWater < netLitres * 0.8) {
    return { method: 'Drip', why: 'Available water is limited; drip (≈90% efficient) stretches it furthest.' };
  }
  if (inputs.soilType === 'Clay') {
    return { method: 'Sprinkler', why: 'Clay holds water well and absorbs slowly — sprinklers avoid runoff better than flood.' };
  }
  return { method: 'Sprinkler', why: 'A balanced choice for this soil and crop: good coverage with moderate efficiency.' };
}
