import { useMemo } from 'react';
import { CloudRain, Droplets, MapPin, Sprout, Sun, Wind, Gauge } from 'lucide-react';
import { useApp } from '../lib/app-state';
import { decideIrrigation, recommendMethod, grossForMethod } from '../lib/engine';
import { ridgePredictLitres, logisticIrrigationProbability } from '../lib/ml';
import { Card, Stat, UrgencyBadge, WaterBar, WeatherErrorBox, LoadingBox, Badge } from '../components/ui';

export default function Dashboard({ onNavigate }: { onNavigate: (p: string) => void }) {
  const {
    inputs, weather, weatherLoading, weatherError, locationLabel, refreshWeather, lastUpdated,
  } = useApp();

  const decision = useMemo(() => decideIrrigation(inputs, weather), [inputs, weather]);
  const mlLitres = useMemo(
    () => ridgePredictLitres(inputs.soilMoisture, weather?.temperature ?? 25, weather?.rainfall ?? 0, inputs.crop, inputs.soilType, inputs.farmArea),
    [inputs, weather]
  );
  const rec = useMemo(() => recommendMethod(inputs, inputs.availableWater, decision.litres), [inputs, decision.litres]);
  const logisticP = useMemo(
    () => logisticIrrigationProbability(inputs.soilMoisture, weather?.temperature ?? 25, weather?.rainfall ?? 0, inputs.crop),
    [inputs, weather]
  );
  const rain7 = weather ? weather.forecast.reduce((a, f) => a + f.rainMm, 0) : null;
  const gross = grossForMethod(decision.litres, rec.method);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="w-4 h-4" /> {locationLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && <span className="text-xs text-gray-400">Updated {lastUpdated.toLocaleTimeString()}</span>}
          <Badge tone={weather ? 'green' : 'amber'}>{weather ? 'Live weather' : 'Weather unavailable'}</Badge>
        </div>
      </div>

      {weatherLoading && <LoadingBox text="Fetching live weather…" />}
      {weatherError && <WeatherErrorBox error={weatherError} onRefresh={refreshWeather} busy={weatherLoading} />}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat label="Irrigation status" value={decision.required ? 'Required' : 'Not required'} sub={`Urgency: ${decision.urgency}`} tone={decision.required ? 'red' : 'green'} />
        <Stat label="Rule-based estimate" value={`${decision.litres.toLocaleString()} L`} sub="net, whole farm" />
        <Stat label="ML estimate (Ridge)" value={`${mlLitres.toLocaleString()} L`} sub="synthetic-trained model" />
        <Stat label="Recommended method" value={rec.method} sub={`${gross.toLocaleString()} L gross`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Current Weather" icon={<Sun className="w-4 h-4 text-green-700" />}>
          {weather ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2"><Sun className="w-5 h-5 text-amber-500" />{weather.temperature.toFixed(1)}°C</div>
              <div className="flex items-center gap-2"><Gauge className="w-5 h-5 text-blue-500" />{Math.round(weather.humidity)}% humidity</div>
              <div className="flex items-center gap-2"><CloudRain className="w-5 h-5 text-blue-600" />{weather.rainfall} mm now</div>
              <div className="flex items-center gap-2"><Wind className="w-5 h-5 text-gray-500" />{weather.windSpeed.toFixed(0)} km/h</div>
              <div className="col-span-2 flex items-center gap-2 text-gray-600">
                <CloudRain className="w-5 h-5 text-blue-600" />
                Next 7 days: {rain7 !== null ? `${rain7.toFixed(1)} mm rain expected` : 'forecast unavailable'}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Weather not loaded. Set your location on the Weather page.</p>
          )}
        </Card>

        <Card title="Your Farm" icon={<Sprout className="w-4 h-4 text-green-700" />}>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between"><dt className="text-gray-500">Crop</dt><dd className="font-medium">{inputs.crop}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Growth stage</dt><dd className="font-medium">{inputs.growthStage}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Soil</dt><dd className="font-medium">{inputs.soilType}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Area</dt><dd className="font-medium">{inputs.farmArea} acres</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Soil moisture (manual)</dt><dd className="font-medium">{inputs.soilMoisture}%</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Available water</dt><dd className="font-medium">{inputs.availableWater.toLocaleString()} L</dd></div>
          </dl>
          <button onClick={() => onNavigate('crop')} className="mt-3 text-sm font-medium text-green-700 hover:underline">
            Edit farm details →
          </button>
        </Card>

        <Card title="Water Snapshot" icon={<Droplets className="w-4 h-4 text-green-700" />}>
          <WaterBar used={gross} total={inputs.availableWater} label="Demand vs available water" />
          <p className="text-xs text-gray-500 mt-2">
            This irrigation event needs about {gross.toLocaleString()} L gross using {rec.method}.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <UrgencyBadge urgency={decision.urgency} />
            <span className="text-xs text-gray-500">ML likelihood: {(logisticP * 100).toFixed(0)}%</span>
          </div>
          <button onClick={() => onNavigate('optimizer')} className="mt-3 text-sm font-medium text-green-700 hover:underline">
            Open Water Optimizer →
          </button>
        </Card>
      </div>

      <Card title="Why this recommendation?">
        <p className="text-sm text-gray-600">{decision.explanation}</p>
      </Card>
    </div>
  );
}
