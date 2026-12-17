import { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { METHOD_EFFICIENCY, decideIrrigation, grossForMethod, recommendMethod } from '../lib/engine';
import type { Method } from '../lib/types';
import { METHODS } from '../lib/types';
import { Badge, Card } from '../components/ui';

const METHOD_INFO: Record<Method, { pros: string[]; cons: string[] }> = {
  Drip: {
    pros: ['Highest efficiency (~90%)', 'Least evaporation loss', 'Great for wide-spaced crops & sandy soil'],
    cons: ['Higher installation cost', 'Emitters can clog', 'Unsuitable for paddy rice'],
  },
  Sprinkler: {
    pros: ['Good coverage (~75% efficient)', 'Works for most crops & soils', 'Moderate cost'],
    cons: ['Wind drifts droplets', 'More evaporation than drip', 'Not ideal for rice'],
  },
  'Surface/Flood': {
    pros: ['Cheapest, no equipment', 'Traditional & familiar', 'Suits paddy rice'],
    cons: ['Lowest efficiency (~50%)', 'Large water losses to runoff & seepage', 'Can waterlog and leach nutrients'],
  },
};

export default function MethodComparison() {
  const { inputs, weather } = useApp();
  const decision = useMemo(() => decideIrrigation(inputs, weather), [inputs, weather]);
  const rec = useMemo(() => recommendMethod(inputs, inputs.availableWater, decision.litres), [inputs, decision.litres]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Method Comparison</h2>
        <p className="text-sm text-gray-500">
          For this event your rule-based net need is {decision.litres.toLocaleString()} L. Gross amounts below add each
          method's losses.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {METHODS.map((m) => {
          const eff = METHOD_EFFICIENCY[m];
          const gross = grossForMethod(decision.litres, m);
          const loss = gross - decision.litres;
          const isRec = m === rec.method;
          return (
            <Card key={m} className={isRec ? 'ring-2 ring-green-600' : ''}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">{m}</h3>
                {isRec && <Badge tone="green"><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Recommended</Badge>}
              </div>
              <p className="text-xs text-gray-500 mt-1">Field efficiency ≈ {Math.round(eff * 100)}%</p>
              <dl className="mt-3 text-sm space-y-1.5">
                <div className="flex justify-between"><dt className="text-gray-500">Gross water</dt><dd className="font-semibold">{gross.toLocaleString()} L</dd></div>
                <div className="flex justify-between"><dt className="text-gray-500">Estimated loss</dt><dd className="font-semibold text-red-700">{loss.toLocaleString()} L</dd></div>
              </dl>
              <p className="mt-3 text-xs font-medium text-gray-700 uppercase tracking-wide">Advantages</p>
              <ul className="mt-1 text-sm text-gray-600 list-disc pl-4 space-y-0.5">
                {METHOD_INFO[m].pros.map((p) => <li key={p}>{p}</li>)}
              </ul>
              <p className="mt-3 text-xs font-medium text-gray-700 uppercase tracking-wide">Limitations</p>
              <ul className="mt-1 text-sm text-gray-600 list-disc pl-4 space-y-0.5">
                {METHOD_INFO[m].cons.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card title="Why {rec.method} for your farm">
        <p className="text-sm text-gray-600">{rec.why} Adjust the crop, soil, or available water on the Smart Irrigation
          page and this recommendation updates with it. Efficiency figures are configurable assumptions you can tune for
          your own system — they are typical ranges, not measured values for your field.</p>
      </Card>
    </div>
  );
}
