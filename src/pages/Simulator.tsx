import { useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { METHOD_EFFICIENCY, decideIrrigation, grossForMethod } from '../lib/engine';
import { ridgePredictLitres } from '../lib/ml';
import { CROPS, GROWTH_STAGES, METHODS, SOIL_TYPES, type Crop, type FarmInputs, type GrowthStage, type Method, type SoilType } from '../lib/types';
import { Card, Field, NumberEl, SelectEl, UrgencyBadge } from '../components/ui';

/** Simulator keeps its own copy of inputs so experiments never overwrite saved farm settings. */
export default function Simulator() {
  const { inputs: saved, weather } = useApp();
  const [sim, setSim] = useState<FarmInputs>({ ...saved });

  const set = (f: Partial<FarmInputs>) => setSim((p) => ({ ...p, ...f }));

  const decision = useMemo(() => decideIrrigation(sim, weather), [sim, weather]);
  const ml = useMemo(
    () => ridgePredictLitres(sim.soilMoisture, weather?.temperature ?? 25, weather?.rainfall ?? 0, sim.crop, sim.soilType, sim.farmArea),
    [sim, weather]
  );
  const gross = grossForMethod(decision.litres, sim.method);
  const diff = sim.availableWater - gross;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">What-if Simulator</h2>
        <p className="text-sm text-gray-500">
          Change any input below and the decision engine recalculates instantly. Your saved farm settings are untouched.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Scenario Inputs" icon={<FlaskConical className="w-4 h-4 text-green-700" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Crop">
              <SelectEl value={sim.crop} onChange={(v) => set({ crop: v as Crop })} options={CROPS} />
            </Field>
            <Field label="Growth stage">
              <SelectEl value={sim.growthStage} onChange={(v) => set({ growthStage: v as GrowthStage })} options={GROWTH_STAGES} />
            </Field>
            <Field label="Soil type">
              <SelectEl value={sim.soilType} onChange={(v) => set({ soilType: v as SoilType })} options={SOIL_TYPES} />
            </Field>
            <Field label="Irrigation method">
              <SelectEl value={sim.method} onChange={(v) => set({ method: v as Method })} options={METHODS} />
            </Field>
            <Field label={`Soil moisture: ${sim.soilMoisture}%`}>
              <input
                type="range" min={0} max={60} step={0.5} value={sim.soilMoisture}
                onChange={(e) => set({ soilMoisture: Number(e.target.value) })}
                className="w-full accent-green-700"
              />
            </Field>
            <Field label="Available water (L)">
              <NumberEl value={sim.availableWater} onChange={(v) => set({ availableWater: v })} min={0} step={100} />
            </Field>
            <Field label="Farm area (acres)">
              <NumberEl value={sim.farmArea} onChange={(v) => set({ farmArea: v })} min={0.1} step={0.1} />
            </Field>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Weather conditions used: {weather ? `live (${weather.temperature.toFixed(0)}°C, ${weather.rainfall} mm rain now)` : 'average assumptions (no live weather)'}. Rainfall and temperature
            sliders are not included here — change them naturally by picking a different day in the Scheduler forecast.
          </p>
        </Card>

        <Card title="Recalculated Result">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-lg font-bold text-gray-900">
              {decision.required ? `Irrigate — ${decision.litres.toLocaleString()} L net` : 'No irrigation needed'}
            </span>
            <UrgencyBadge urgency={decision.urgency} />
          </div>
          <p className="text-sm text-gray-600 mt-2">{decision.explanation}</p>
          <dl className="mt-4 text-sm space-y-1.5">
            <div className="flex justify-between"><dt className="text-gray-500">Rule-based (net)</dt><dd className="font-medium">{decision.litres.toLocaleString()} L</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">ML Ridge (net)</dt><dd className="font-medium">{ml.toLocaleString()} L</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Gross with {sim.method} (~{Math.round(METHOD_EFFICIENCY[sim.method] * 100)}%)</dt><dd className="font-medium">{gross.toLocaleString()} L</dd></div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Water balance</dt>
              <dd className={`font-medium ${diff >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {diff >= 0 ? `+${diff.toLocaleString()} L surplus` : `${(-diff).toLocaleString()} L shortage`}
              </dd>
            </div>
          </dl>
          <button
            onClick={() => setSim({ ...saved })}
            className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Reset to my saved settings
          </button>
        </Card>
      </div>
    </div>
  );
}
