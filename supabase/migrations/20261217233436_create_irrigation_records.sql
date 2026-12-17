/*
# Create irrigation_records table (single-tenant, no auth)

1. New Tables
- `irrigation_records`: one saved prediction per row.
  - `id` (uuid, primary key)
  - `crop` (text) - Wheat, Rice, Maize, Cotton, Sugarcane, Other
  - `growth_stage` (text) - Sowing, Vegetative, Flowering, Maturity
  - `soil_type` (text)
  - `irrigation_method` (text) - current method used by the farmer
  - `farm_area` (numeric) - farm size in acres
  - `soil_moisture` (numeric, %) - manually entered moisture
  - `available_water` (numeric, litres) - water the farmer has available
  - `latitude`, `longitude` (numeric) - location used for the reading
  - `temperature` (numeric, C), `humidity` (numeric, %), `rainfall_mm` (numeric, mm), `wind_speed` (numeric, km/h) - weather at prediction time
  - `forecast_rain_7d_mm` (numeric) - summed forecast rainfall used in the decision
  - `irrigation_required` (boolean) - rule-based decision
  - `urgency` (text) - Low / Medium / High / Critical
  - `rule_based_litres` (numeric) - rule engine estimate
  - `ml_litres` (numeric) - Ridge regression estimate
  - `recommended_method` (text) - method the system recommends
  - `explanation` (text) - plain-language reason
  - `created_at` (timestamptz)

2. Security
- Enable RLS on `irrigation_records`.
- Grant SELECT, INSERT, DELETE to anon + authenticated (no sign-in in this app, data is intentionally shared on this single device/project).
- Four separate policies (select, insert, delete) scoped TO anon, authenticated.
*/

CREATE TABLE IF NOT EXISTS irrigation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  crop text NOT NULL,
  growth_stage text NOT NULL,
  soil_type text NOT NULL,
  irrigation_method text NOT NULL,
  farm_area numeric NOT NULL,
  soil_moisture numeric NOT NULL,
  available_water numeric NOT NULL,
  latitude numeric,
  longitude numeric,
  temperature numeric,
  humidity numeric,
  rainfall_mm numeric,
  wind_speed numeric,
  forecast_rain_7d_mm numeric,
  irrigation_required boolean NOT NULL,
  urgency text NOT NULL,
  rule_based_litres numeric NOT NULL,
  ml_litres numeric NOT NULL,
  recommended_method text NOT NULL,
  explanation text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE irrigation_records ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON irrigation_records TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view irrigation records" ON irrigation_records;
CREATE POLICY "Anyone can view irrigation records" ON irrigation_records
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can create irrigation records" ON irrigation_records;
CREATE POLICY "Anyone can create irrigation records" ON irrigation_records
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete irrigation records" ON irrigation_records;
CREATE POLICY "Anyone can delete irrigation records" ON irrigation_records
FOR DELETE TO anon, authenticated USING (true);
