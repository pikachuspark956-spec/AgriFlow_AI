import { useState } from 'react';
import { CloudRain, Droplets, MapPin, Navigation, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { geocodePlace } from '../lib/weather';
import { Card, LoadingBox, WeatherErrorBox, inputClass } from '../components/ui';

export default function Weather() {
  const { weather, weatherLoading, weatherError, locationLabel, useGps, setManualLocation, refreshWeather, location } = useApp();
  const [manual, setManual] = useState('');
  const [manualErr, setManualErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitManual() {
    if (!manual.trim()) return;
    setBusy(true);
    setManualErr(null);
    try {
      const loc = await geocodePlace(manual.trim());
      setManualLocation(loc.latitude, loc.longitude, loc.label);
    } catch (e) {
      setManualErr(e instanceof Error ? e.message : 'Lookup failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Weather</h2>

      <Card title="Location">
        <div className="flex flex-wrap items-center gap-2">
          <MapPin className="w-4 h-4 text-green-700" />
          <span className="text-sm text-gray-800">
            {location ? `${locationLabel} (${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}, ${location.source === 'gps' ? 'GPS' : 'manual'})` : 'No location set yet'}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 items-end">
          <button
            onClick={useGps}
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
          >
            <Navigation className="w-4 h-4" /> Use my GPS location
          </button>
          <div className="flex gap-2 flex-1 min-w-[240px]">
            <input
              className={inputClass}
              placeholder="Enter a town or village name…"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitManual()}
            />
            <button
              onClick={submitManual}
              disabled={busy || !manual.trim()}
              className="rounded-lg border border-green-700 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 disabled:opacity-50 whitespace-nowrap"
            >
              Set manually
            </button>
          </div>
        </div>
        {manualErr && <p className="mt-2 text-sm text-red-700">{manualErr}</p>}
        <p className="mt-2 text-xs text-gray-500">
          If you deny the GPS permission, nothing breaks — enter your location manually instead.
        </p>
      </Card>

      {weatherLoading && <LoadingBox text="Loading weather from Open-Meteo…" />}
      {weatherError && <WeatherErrorBox error={weatherError} onRefresh={refreshWeather} busy={weatherLoading} />}

      {weather && (
        <>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Card><div className="flex items-center gap-3"><Thermometer className="w-6 h-6 text-amber-500" /><div><p className="text-xs text-gray-500">Temperature</p><p className="text-xl font-bold">{weather.temperature.toFixed(1)}°C</p></div></div></Card>
            <Card><div className="flex items-center gap-3"><Droplets className="w-6 h-6 text-blue-500" /><div><p className="text-xs text-gray-500">Humidity</p><p className="text-xl font-bold">{Math.round(weather.humidity)}%</p></div></div></Card>
            <Card><div className="flex items-center gap-3"><CloudRain className="w-6 h-6 text-blue-600" /><div><p className="text-xs text-gray-500">Rain (now)</p><p className="text-xl font-bold">{weather.rainfall} mm</p></div></div></Card>
            <Card><div className="flex items-center gap-3"><Wind className="w-6 h-6 text-gray-500" /><div><p className="text-xs text-gray-500">Wind speed</p><p className="text-xl font-bold">{weather.windSpeed.toFixed(0)} km/h</p></div></div></Card>
          </div>

          <Card title="7-Day Forecast">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase border-b border-gray-200">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Min</th>
                    <th className="py-2 pr-4">Max</th>
                    <th className="py-2 pr-4">Expected rain</th>
                  </tr>
                </thead>
                <tbody>
                  {weather.forecast.map((f) => (
                    <tr key={f.date} className="border-b border-gray-100">
                      <td className="py-2 pr-4 font-medium">{new Date(f.date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                      <td className="py-2 pr-4">{f.minTemp.toFixed(0)}°C</td>
                      <td className="py-2 pr-4">{f.maxTemp.toFixed(0)}°C</td>
                      <td className="py-2 pr-4">{f.rainMm.toFixed(1)} mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              Data from Open-Meteo. Forecasts are uncertain, especially beyond 2–3 days — treat rain and temperature
              values as estimates, not guarantees.
            </p>
          </Card>
        </>
      )}

      {!weather && !weatherLoading && !weatherError && (
        <p className="text-sm text-gray-500">Set a location above to load live weather.</p>
      )}

      {weather && (
        <button
          onClick={refreshWeather}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} /> Refresh weather
        </button>
      )}
    </div>
  );
}
