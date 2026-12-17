import { useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { decideIrrigation } from '../lib/engine';
import { ridgePredictLitres } from '../lib/ml';
import { saveRecord } from '../lib/records';
import { CROPS, GROWTH_STAGES, SOIL_TYPES } from '../lib/types';
import { Card, Field, NumberEl, SelectEl, inputClass } from '../components/ui';

const CROP_NOTES: Record<string, string> = {
  Wheat: 'Cool-season cereal. Critical needs during flowering; avoid water stress then.',
  Rice: 'Grown with standing water for most of the season; water demand is the highest of the supported crops.',
  Maize: 'Sensitive to moisture stress at flowering (tasselling). Drip or sprinkler suit it well.',
  Cotton: 'Deep-rooted; tolerate short dry spells but yield drops under flowering-stage stress.',
  Sugarcane: 'Long-duration crop with very high total water requirement.',
  Other: 'Generic profile — estimates use average values.',
};

export default function CropManagement() {
  const { inputs, setInputs, weather, location } = useApp();
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const decision = useMemo(() => decideIrrigation(inputs, weather), [inputs, weather]);
  const ml = useMemo(
    () => ridgePredictLitres(inputs.soilMoisture, weather?.temperature ?? 25, weather?.rainfall ?? 0, inputs.crop, inputs.soilType, inputs.farmArea),
    [inputs, weather]
  );

  async function onSave() {
    setSaving(true);
    setMsg(null);
    const { error } = await saveRecord(inputs, weather, location, decision, ml, inputs.method);
    setSaving(false);
    setMsg(error ? `Could not save: ${error}` : 'Saved to history.');
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Crop Management</h2>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Crop & Field Details">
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
            <Field label="Farm area (acres)">
              <NumberEl value={inputs.farmArea} onChange={(v) => setInputs({ farmArea: v })} min={0.1} step={0.1} />
            </Field>
            <Field label="Soil moisture (%)">
              <input
                type="range" min={0} max={60} step={0.5} value={inputs.soilMoisture}
                onChange={(e) => setInputs({ soilMoisture: Number(e.target.value) })}
                className="w-full accent-green-700"
              />
              <span className="text-sm text-gray-600">{inputs.soilMoisture}% (entered manually — sensor support planned)</span>
            </Field>
            <Field label="Available water (litres)">
              <NumberEl value={inputs.availableWater} onChange={(v) => setInputs({ availableWater: v })} min={0} step={100} />
            </Field>
          </div>
          <button
            onClick={onSave}
            disabled={saving}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save current reading'}
          </button>
          {msg && <p className="mt-2 text-sm text-gray-600">{msg}</p>}
        </Card>

        <div className="space-y-6">
          <Card title={`About ${inputs.crop}`}>
            <p className="text-sm text-gray-600">{CROP_NOTES[inputs.crop]}</p>
            <dl className="mt-4 text-sm space-y-2">
              <div className="flex justify-between"><dt className="text-gray-500">Current stage</dt><dd className="font-medium">{inputs.growthStage}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Irrigation needed now?</dt><dd className="font-medium">{decision.required ? `Yes — ${decision.urgency} urgency` : 'No'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Rule-based estimate</dt><dd className="font-medium">{decision.litres.toLocaleString()} L</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">ML estimate</dt><dd className="font-medium">{ml.toLocaleString()} L</dd></div>
            </dl>
          </Card>
          <Card title="Growth stages explained">
            <ul className="text-sm text-gray-600 space-y-1.5 list-disc pl-5">
              <li><span className="font-medium text-gray-800">Sowing:</span> seedbed needs steady, light moisture.</li>
              <li><span className="font-medium text-gray-800">Vegetative:</span> rapid growth; water demand rises.</li>
              <li><span className="font-medium text-gray-800">Flowering:</span> most sensitive stage; stress cuts yield sharply.</li>
              <li><span className="font-medium text-gray-800">Maturity:</span> demand tapers; avoid waterlogging.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
