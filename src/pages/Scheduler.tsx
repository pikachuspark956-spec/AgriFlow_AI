import { useMemo } from 'react';
import { CloudRain, Droplets, TriangleAlert } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { decideIrrigation } from '../lib/engine';
import { grossForMethod } from '../lib/engine';
import { Card, LoadingBox, WeatherErrorBox, Badge } from '../components/ui';

export default function Scheduler() {
  const { inputs, weather, weatherLoading, weatherError, refreshWeather } = useApp();

  const schedule = useMemo(() => {
    if (!weather) return null;
    // Each day: re-run the engine with that day's forecast in isolation to see if irrigation makes sense.
    return weather.forecast.map((f) => {
      const dayWeather = { ...weather, temperature: (f.maxTemp + f.minTemp) / 2, rainfall: f.rainMm, forecast: [f, ...weather.forecast.slice(1)] };
      const d = decideIrrigation(inputs, dayWeather);
      const irrigate = d.required && f.rainMm < 8;
      return {
        date: f.date,
        maxTemp: f.maxTemp,
        minTemp: f.minTemp,
        rainMm: f.rainMm,
        irrigate,
        urgency: irrigate ? d.urgency : 'Skip — rain expected',
        litres: grossForMethod(d.litres, inputs.method),
      };
    });
  }, [weather, inputs]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Weather-Based Scheduler</h2>
        <p className="text-sm text-gray-500">
          A 7-day plan using the live forecast for {inputs.crop} ({inputs.growthStage}), {inputs.farmArea} acres.
        </p>
      </div>

      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-900">
        <TriangleAlert className="w-5 h-5 shrink-0 mt-0.5" />
        Forecasts are uncertain — especially after 2–3 days. Re-check daily and treat this plan as guidance, not a
        guarantee.
      </div>

      {weatherLoading && <LoadingBox text="Loading forecast…" />}
      {weatherError && <WeatherErrorBox error={weatherError} onRefresh={refreshWeather} />}

      {schedule && (
        <Card title="7-Day Irrigation Schedule">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase border-b border-gray-200">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Temps</th>
                  <th className="py-2 pr-4">Expected rain</th>
                  <th className="py-2 pr-4">Irrigate?</th>
                  <th className="py-2 pr-4">Water ({inputs.method})</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((r) => (
                  <tr key={r.date} className="border-b border-gray-100">
                    <td className="py-2 pr-4 font-medium">
                      {new Date(r.date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="py-2 pr-4">{r.minTemp.toFixed(0)}–{r.maxTemp.toFixed(0)}°C</td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex items-center gap-1">
                        <CloudRain className="w-4 h-4 text-blue-500" /> {r.rainMm.toFixed(1)} mm
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      {r.irrigate ? (
                        <Badge tone={r.urgency === 'Critical' || r.urgency === 'High' ? 'red' : 'amber'}>{r.urgency}</Badge>
                      ) : (
                        <Badge tone="gray">{r.urgency}</Badge>
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {r.irrigate ? (
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Droplets className="w-4 h-4 text-green-700" /> {r.litres.toLocaleString()} L
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Days with meaningful expected rain (≥ 8 mm) are marked to skip irrigation, since forecast rain may cover the
            crop's need. Water amounts are gross for your selected method.
          </p>
        </Card>
      )}

      {!weather && !weatherLoading && !weatherError && (
        <p className="text-sm text-gray-500">Load weather on the Weather page to build a schedule.</p>
      )}
    </div>
  );
}
