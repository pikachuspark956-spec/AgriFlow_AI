export const CROPS = ['Wheat', 'Rice', 'Maize', 'Cotton', 'Sugarcane', 'Other'] as const;
export type Crop = (typeof CROPS)[number];

export const GROWTH_STAGES = ['Sowing', 'Vegetative', 'Flowering', 'Maturity'] as const;
export type GrowthStage = (typeof GROWTH_STAGES)[number];

export const SOIL_TYPES = ['Sandy', 'Loamy', 'Clay', 'Silty'] as const;
export type SoilType = (typeof SOIL_TYPES)[number];

export const METHODS = ['Drip', 'Sprinkler', 'Surface/Flood'] as const;
export type Method = (typeof METHODS)[number];

export interface FarmInputs {
  crop: Crop;
  growthStage: GrowthStage;
  soilType: SoilType;
  soilMoisture: number; // percent
  farmArea: number; // acres
  availableWater: number; // litres
  method: Method;
}

export interface WeatherData {
  temperature: number; // °C
  humidity: number; // %
  rainfall: number; // mm last... (current precipitation mm)
  windSpeed: number; // km/h
  forecast: ForecastDay[];
}

export interface ForecastDay {
  date: string;
  maxTemp: number;
  minTemp: number;
  rainMm: number;
}

export interface LocationInfo {
  latitude: number;
  longitude: number;
  label: string; // e.g. "12.98, 77.59" or manual place name
  source: 'gps' | 'manual';
}

export type Urgency = 'Not required' | 'Low' | 'Medium' | 'High' | 'Critical';

export interface IrrigationDecision {
  required: boolean;
  litres: number; // rule-based gross water for the farm
  urgency: Urgency;
  suggestedTime: string;
  explanation: string;
}

export interface SavedRecord {
  id: string;
  created_at: string;
  crop: string;
  growth_stage: string;
  soil_type: string;
  irrigation_method: string;
  farm_area: number;
  soil_moisture: number;
  available_water: number;
  latitude: number | null;
  longitude: number | null;
  temperature: number | null;
  humidity: number | null;
  rainfall_mm: number | null;
  wind_speed: number | null;
  forecast_rain_7d_mm: number | null;
  irrigation_required: boolean;
  urgency: string;
  rule_based_litres: number;
  ml_litres: number;
  recommended_method: string;
  explanation: string;
}
