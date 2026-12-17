import { supabase } from './supabase';
import type { FarmInputs, IrrigationDecision, SavedRecord, WeatherData } from './types';

export async function saveRecord(
  inputs: FarmInputs,
  weather: WeatherData | null,
  loc: { latitude: number; longitude: number } | null,
  decision: IrrigationDecision,
  mlLitres: number,
  recommendedMethod: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('irrigation_records').insert({
    crop: inputs.crop,
    growth_stage: inputs.growthStage,
    soil_type: inputs.soilType,
    irrigation_method: inputs.method,
    farm_area: inputs.farmArea,
    soil_moisture: inputs.soilMoisture,
    available_water: inputs.availableWater,
    latitude: loc?.latitude ?? null,
    longitude: loc?.longitude ?? null,
    temperature: weather ? Math.round(weather.temperature * 10) / 10 : null,
    humidity: weather ? Math.round(weather.humidity) : null,
    rainfall_mm: weather ? weather.rainfall : null,
    wind_speed: weather ? Math.round(weather.windSpeed * 10) / 10 : null,
    forecast_rain_7d_mm: weather
      ? Math.round(weather.forecast.reduce((a, f) => a + f.rainMm, 0) * 10) / 10
      : null,
    irrigation_required: decision.required,
    urgency: decision.urgency,
    rule_based_litres: decision.litres,
    ml_litres: mlLitres,
    recommended_method: recommendedMethod,
    explanation: decision.explanation,
  });
  return { error: error?.message ?? null };
}

export async function getRecords(from?: string, to?: string): Promise<{ data: SavedRecord[]; error: string | null }> {
  let q = supabase
    .from('irrigation_records')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (from) q = q.gte('created_at', from);
  if (to) q = q.lte('created_at', to + 'T23:59:59Z');
  const { data, error } = await q;
  return { data: (data as SavedRecord[]) ?? [], error: error?.message ?? null };
}

export async function deleteRecord(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('irrigation_records').delete().eq('id', id);
  return { error: error?.message ?? null };
}
