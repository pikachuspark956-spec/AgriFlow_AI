import {
  createContext, useContext, useEffect, useState, useCallback, type ReactNode,
} from 'react';
import type { FarmInputs, LocationInfo, WeatherData } from './types';
import { fetchWeather, getGpsLocation, placeName } from './weather';

export const defaultInputs: FarmInputs = {
  crop: 'Wheat',
  growthStage: 'Vegetative',
  soilType: 'Loamy',
  soilMoisture: 22,
  farmArea: 1,
  availableWater: 50000,
  method: 'Surface/Flood',
};

interface AppState {
  inputs: FarmInputs;
  setInputs: (f: Partial<FarmInputs>) => void;
  location: LocationInfo | null;
  locationLabel: string;
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  lastUpdated: Date | null;
  useGps: () => void;
  setManualLocation: (lat: number, lon: number, label: string) => void;
  refreshWeather: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputsState] = useState<FarmInputs>(defaultInputs);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [locationLabel, setLocationLabel] = useState('Location not set');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const setInputs = useCallback((f: Partial<FarmInputs>) => {
    setInputsState((p) => ({ ...p, ...f }));
  }, []);

  const loadWeather = useCallback(async (loc: LocationInfo) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const w = await fetchWeather(loc);
      setWeather(w);
      setLastUpdated(new Date());
    } catch (e) {
      setWeather(null);
      setWeatherError(e instanceof Error ? e.message : 'Could not load weather data');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const useGps = useCallback(() => {
    setWeatherError(null);
    getGpsLocation()
      .then(async (loc) => {
        setLocation(loc);
        setLocationLabel(loc.label);
        const name = await placeName(loc.latitude, loc.longitude);
        if (name) setLocationLabel(name);
        await loadWeather(loc);
      })
      .catch((e) => setWeatherError(e instanceof Error ? e.message : 'Location failed'));
  }, [loadWeather]);

  const setManualLocation = useCallback(
    (lat: number, lon: number, label: string) => {
      const loc: LocationInfo = { latitude: lat, longitude: lon, label, source: 'manual' };
      setLocation(loc);
      setLocationLabel(label);
      loadWeather(loc);
    },
    [loadWeather]
  );

  const refreshWeather = useCallback(() => {
    if (location) loadWeather(location);
    else setWeatherError('Set a location first (use GPS or manual entry).');
  }, [location, loadWeather]);

  // Try GPS once on first load; silent if denied.
  useEffect(() => {
    getGpsLocation()
      .then(async (loc) => {
        setLocation(loc);
        setLocationLabel(loc.label);
        const name = await placeName(loc.latitude, loc.longitude);
        if (name) setLocationLabel(name);
        await loadWeather(loc);
      })
      .catch(() => {
        /* GPS denied or unavailable — manual entry still works */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Ctx.Provider
      value={{
        inputs, setInputs, location, locationLabel, weather, weatherLoading,
        weatherError, lastUpdated, useGps, setManualLocation, refreshWeather,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
