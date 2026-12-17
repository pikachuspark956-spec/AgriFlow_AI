import { useMemo, useState } from 'react';
import { CheckCircle2, Save, XCircle } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { decideIrrigation, grossForMethod, recommendMethod, METHOD_EFFICIENCY } from '../lib/engine';
import { ridgePredictLitres, logisticIrrigationProbability, ridgeInfo, logisticInfo } from '../lib/ml';
import { saveRecord } from '../lib/records';
import { CROPS, GROWTH_STAGES, SOIL_TYPES, METHODS, type Method } from '../lib/types';
import {
  Badge, Card, Field, LoadingBox, NumberEl, SelectEl, UrgencyBadge, WaterBar, WeatherErrorBox, inputClass,
} from '../components/ui';

export default function SmartIrrigation() {
  const { inputs, setInputs, weather, weatherLoading, weatherError, locationLabel, refreshWeather, location } = useApp();
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const decision = useMemo(() => decideIrrigation(inputs, weather), [inputs, weather]);
  const mlLitres = useMemo(
    () =>
      ridgePredictLitres(
        inputs.soilMoisture,
        weather?.temperature ?? 25,
        weather?.rainfall ?? 0,
        inputs.crop,
        inputs.soilType,
        inputs.farmArea
      ),
    [inputs, weather]
  );
  const rec = useMemo(() => recommendMethod(inputs, inputs.availableWater, decision.litres), [inputs, decision.litres]);
  const logisticP = useMemo(
    () => logisticIrrigationProbability(inputs.soilMoisture, weather?.temperature ?? 25, weather?.rainfall ?? 0, inputs.crop),
    [inputs, weather]
  );

  const grossCurrent = grossForMethod(decision.litres, inputs.method);
  const coverPct = inputs.availableWater > 0 ? Math.min(100, (grossCurrent / inputs.availableWater) * 100) : 0;

  async function onSave() {
    setSaving(true);
    setSaveMsg(null);
    const { error } = await saveRecord(inputs, weather, location, decision, mlLitres, rec.method);
    setSaving(false);
    setSaveMsg(error ? `Could not save: ${error}` : 'Prediction saved to history.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Smart Irrigation</h2>
          <p className="text-sm text-gray-500">{locationLabel}</p>
        </div>
        <Badge tone={weather ? 'green' : 'amber'}>
          {weather ? 'Live weather in use' : 'No live weather — estimates use averages'}
        </Badge>
      </div>

      {weatherLoading && <LoadingBox text="Loading latest weather…" />}
      {weatherError && <WeatherErrorBox error={weatherError} onRefresh={refreshWeather} busy={weatherLoading} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Farm Inputs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Crop">
              <SelectEl value={inputs.crop} onChange={(v) => setInputs({ crop: v as typeof inputs.crop })} options={CROPS} />
            </Field>
            <Field label="Growth stage">
              <SelectEl value={inputs.growthStage} onChange={(v) => setInputs({ growthStage: v as typeof inputs.growthStage })} options={GROWTH_STAGES} />
            </Field>
            <Field label="Soil type">
              <SelectEl value={inputs.soilType} onChange={(v) => setInputs({ soilType: v as typeof inputs.soilType })} options={SOIL_TYPES} />
            </Field>
            <Field label="Current irrigation method">
              <SelectEl value={inputs.method} onChange={(v) => setInputs({ method: v as Method })} options={METHODS} />
            </Field>
            <Field label="Soil moisture (%) — entered manually, no sensor yet">
              <NumberEl value={inputs.soilMoisture} onChange={(v) => setInputs({ soilMoisture: v })} min={0} max={60} step={0.5} />
            </Field>
            <Field label="Farm area (acres)">
              <NumberEl value={inputs.farmArea} onChange={(v) => setInputs({ farmArea: v })} min={0.1} step={0.1} />
            </Field>
            <Field label="Available water (litres)">
              <NumberEl value={inputs.availableWater} onChange={(v) => setInputs({ availableWater: v })} min={0} step={100} />
            </Field>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Recommendation">
            <div className="flex items-start gap-3">
              {decision.required ? (
                <XCircle className="w-8 h-8 text-red-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-green-600 shrink-0" />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-lg font-bold text-gray-900">
                    {decision.required ? `Irrigation required — ${decision.litres.toLocaleString()} L net` : 'No irrigation required'}
                  </span>
                  <UrgencyBadge urgency={decision.urgency} />
                </div>
                <p className="text-sm text-gray-600 mt-2">{decision.explanation}</p>
                <p className="text-sm text-gray-700 mt-2">
                  <span className="font-medium">Suggested time:</span> {decision.suggestedTime}
                </p>
                <p className="text-sm text-gray-700 mt-1">
                  <span className="font-medium">Recommended method:</span> {rec.method} — {rec.why}
                </p>
              </div>
            </div>
          </Card>

          <Card title="Water Estimates (rule-based vs ML)">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 uppercase">Rule-based (net)</p>
                <p className="text-xl font-bold text-green-700">{decision.litres.toLocaleString()} L</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 uppercase">ML Ridge model (net)</p>
                <p className="text-xl font-bold text-blue-700">{mlLitres.toLocaleString()} L</p>
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-500 space-y-1">
              <p>Gross for your current method ({inputs.method}, ~{Math.round(METHOD_EFFICIENCY[inputs.method] * 100)}% efficient): <span className="font-semibold text-gray-800">{grossCurrent.toLocaleString()} L</span></p>
              <p>ML logistic likelihood that irrigation is needed: <span className="font-semibold text-gray-800">{(logisticP * 100).toFixed(0)}%</span></p>
              <p>{ridgeInfo.note} {logisticInfo.note}</p>
            </div>
            <div className="mt-4">
              <WaterBar used={grossCurrent} total={inputs.availableWater} label="Available water vs demand" />
              <p className="text-xs text-gray-500 mt-1">
                {coverPct >= 100
                  ? 'Your available water covers this irrigation event.'
                  : `You have about ${coverPct.toFixed(0)}% of the water needed.`}
              </p>
            </div>
            <button
              onClick={onSave}
              disabled={saving}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save prediction to history'}
            </button>
            {saveMsg && <p className="mt-2 text-sm text-gray-600">{saveMsg}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
