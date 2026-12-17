import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { dbConfigured } from '../lib/supabase';
import { deleteRecord, getRecords } from '../lib/records';
import type { SavedRecord } from '../lib/types';
import { Card, LoadingBox, inputClass } from '../components/ui';

export default function History() {
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  async function load(f?: string, t?: string) {
    setLoading(true);
    setError(null);
    const { data, error } = await getRecords(f || undefined, t || undefined);
    setRecords(data);
    setError(error);
    setLoading(false);
  }

  useEffect(() => {
    if (dbConfigured) load();
    else setLoading(false);
  }, []);

  if (!dbConfigured) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">History</h2>
        <Card>
          <p className="text-sm text-gray-600">
            The database is not configured in this deployment, so history cannot be stored or shown. Everything else in
            the app still works — predictions just won't be saved.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">History</h2>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="block text-gray-700 font-medium mb-1">From</span>
            <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="block text-gray-700 font-medium mb-1">To</span>
            <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button
            onClick={() => load(from, to)}
            className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
          >
            Apply filter
          </button>
          <button
            onClick={() => { setFrom(''); setTo(''); load(); }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Clear
          </button>
        </div>
      </Card>

      {loading && <LoadingBox text="Loading history…" />}
      {error && <p className="text-sm text-red-700">Could not load history: {error}</p>}
      {!loading && !error && records.length === 0 && (
        <p className="text-sm text-gray-500">No saved predictions yet. Save one from Smart Irrigation or Crop Management.</p>
      )}

      {records.length > 0 && (
        <Card title={`${records.length} saved reading${records.length === 1 ? '' : 's'}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase border-b border-gray-200">
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Crop / Stage</th>
                  <th className="py-2 pr-4">Moisture</th>
                  <th className="py-2 pr-4">Weather</th>
                  <th className="py-2 pr-4">Decision</th>
                  <th className="py-2 pr-4">Rule / ML (L)</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 align-top">
                    <td className="py-2 pr-4 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="py-2 pr-4">{r.crop}<br /><span className="text-xs text-gray-500">{r.growth_stage}, {r.soil_type}, {r.farm_area} ac</span></td>
                    <td className="py-2 pr-4">{r.soil_moisture}%</td>
                    <td className="py-2 pr-4">
                      {r.temperature !== null ? `${Number(r.temperature).toFixed(0)}°C, ${Number(r.humidity).toFixed(0)}%` : '—'}
                      {r.forecast_rain_7d_mm !== null && <span className="block text-xs text-gray-500">7d rain {Number(r.forecast_rain_7d_mm).toFixed(0)} mm</span>}
                    </td>
                    <td className="py-2 pr-4">
                      <span className={r.irrigation_required ? 'text-red-700 font-medium' : 'text-green-700 font-medium'}>
                        {r.irrigation_required ? 'Irrigate' : 'Skip'}
                      </span>
                      <span className="block text-xs text-gray-500">{r.urgency}</span>
                    </td>
                    <td className="py-2 pr-4">{Number(r.rule_based_litres).toLocaleString()} / {Number(r.ml_litres).toLocaleString()}</td>
                    <td className="py-2 pr-4">
                      <button
                        onClick={async () => {
                          const { error } = await deleteRecord(r.id);
                          if (!error) setRecords((p) => p.filter((x) => x.id !== r.id));
                          else setError(error);
                        }}
                        className="p-1.5 text-gray-400 hover:text-red-600"
                        title="Delete reading"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
