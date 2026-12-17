import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { METHOD_EFFICIENCY, decideIrrigation, grossForMethod } from '../lib/engine';
import { METHODS, type Method } from '../lib/types';
import { Card, Field, NumberEl, SelectEl, WaterBar } from '../components/ui';

export default function WaterOptimizer() {
  const { inputs, setInputs, weather } = useApp();
  const [available, setAvailable] = useState(inputs.availableWater);
  const [method, setMethod] = useState<Method>(inputs.method);

  const decision = useMemo(() => decideIrrigation(inputs, weather), [inputs, weather]);
  const gross = grossForMethod(decision.litres, method);
  const diff = available - gross; // >0 surplus, <0 shortage
  const coverPct = gross > 0 ? Math.min(100, (available / gross) * 100) : 100;

  function allocationPlan(): { lines: string[] } {
    const lines: string[] = [];
    if (diff >= 0) {
      lines.push(`Your ${available.toLocaleString()} L covers the full ${gross.toLocaleString()} L needed with ${method} (~${Math.round(METHOD_EFFICIENCY[method] * 100)}% efficient).`);
      lines.push(`Surplus of ${diff.toLocaleString()} L can be kept for the next cycle, but re-check the forecast before storing plans.`);
      lines.push('Irrigate at the suggested time to keep evaporation losses low.');
    } else {
      const shortfall = -diff;
      lines.push(`Shortfall: you have ${available.toLocaleString()} L but about ${gross.toLocaleString()} L is needed — a ${shortfall.toLocaleString()} L gap (${coverPct.toFixed(0)}% of demand can be met).`);
      lines.push(`Prioritise the most sensitive zone: if the crop is at the Flowering stage, water that area first; young and mature plants tolerate a short delay better.`);
      lines.push(`Switching to Drip (~90% efficient) would need about ${grossForMethod(decision.litres, 'Drip').toLocaleString()} L instead — less water for the same coverage.`);
      lines.push('Irrigate in the early morning to make every litre count. Do not skip irrigation for flowering crops unless rain is expected.');
    }
    return { lines };
  }

  const plan = allocationPlan();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Water Optimizer</h2>
        <p className="text-sm text-gray-500">Compare the water you have against what this irrigation event needs.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your Situation">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Available water (litres)">
              <NumberEl value={available} onChange={setAvailable} min={0} step={100} />
            </Field>
            <Field label="Irrigation method">
              <SelectEl value={method} onChange={(v) => setMethod(v as Method)} options={METHODS} />
            </Field>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Changing these here does not change your saved farm settings; use Smart Irrigation to update those.
          </p>
        </Card>

        <Card title="Balance">
          <div className="flex items-center gap-3">
            {diff >= 0 ? (
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            )}
            <div>
              <p className="text-lg font-bold text-gray-900">
                {diff >= 0 ? `Surplus: ${diff.toLocaleString()} L` : `Shortage: ${(-diff).toLocaleString()} L`}
              </p>
              <p className="text-sm text-gray-500">
                Demand {gross.toLocaleString()} L gross ({decision.litres.toLocaleString()} L net) · You can meet {coverPct.toFixed(0)}% of demand
              </p>
            </div>
          </div>
          <div className="mt-4">
            <WaterBar used={Math.min(available, gross)} total={gross} label="Available vs demand" />
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
            {diff >= 0 ? <TrendingUp className="w-4 h-4 text-green-600" /> : <TrendingDown className="w-4 h-4 text-amber-600" />}
            {diff >= 0 ? 'Water supply is adequate for this event.' : 'Water supply is short for this event.'}
          </div>
        </Card>
      </div>

      <Card title="Practical Allocation Plan">
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          {plan.lines.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
        <p className="mt-3 text-xs text-gray-500">
          These are planning aids based on typical efficiencies and your inputs — not a guarantee of yields. The system
          never claims to reduce what your crop actually needs; it helps you use available water wisely.
        </p>
      </Card>
    </div>
  );
}
