# Project memory

## Product intent & audience

- AgriFlow AI — weather-aware AI irrigation decision-support prototype for farmers, students, and evaluators; suitable as an academic project reference.
- Core flows: live Open-Meteo weather + GPS location, manual soil moisture entry, rule-based irrigation engine, Ridge + Logistic regression (in-browser, synthetic data), method comparison, water optimization, 7-day scheduler, what-if simulator, dashboard, history with date filters, About page.
- Guiding principle: functional, honest decision-support; never fabricate live weather or claim real-world accuracy without validation. UI copy explicitly labels limitations (forecast uncertainty, synthetic training data, assumed efficiencies).

## Brand personality & voice

- Transparent, practical, educational. Explains recommendations ("why" sentences), labels uncertainty in banners/notes, avoids unsafe agricultural claims.

## Visual design & UX direction

- Professional green-and-white agricultural tech theme; clean cards, readable charts, plain HTML/CSS bars/tables (no chart library), lucide-react icons, responsive mobile-first layout.
- Navigation: Dashboard, Smart Irrigation, Weather, Crop Management, Method Comparison, Water Optimizer, Scheduler, Simulator, History, About (page-state based, no router).
- UX patterns: loading/error/retry states everywhere; graceful fallbacks (manual location on GPS denial, amber "weather unavailable" warning, notice when DB unreachable). Simulator uses its own local inputs so experiments don't overwrite saved settings.

## Decisions, constraints & rationale

- Vite + React + TypeScript; Tailwind, lucide-react, `@/` alias (per `.bolt/prompt`). No secret keys in frontend; only Supabase anon key with RLS.
- Built as an upgrade from a blank starter — no legacy code preserved.
- Rule engine (`src/lib/engine.ts`): per-day water need = cropBaseMM × stage/soil/heat/humidity/wind factors; demand scaled by moisture deficit vs crop+stage threshold and rain relief (up to 20 mm → up to 40% reduction); gross = net ÷ method efficiency; decision + urgency from deficit severity.
- Method efficiencies: Drip 0.90, Sprinkler 0.75, Flood 0.50 (configurable assumptions); rice still recommends flood.
- ML (`src/lib/ml.ts`): Ridge (5 features, 4k synthetic samples, gradient descent + L2 λ=0.001, 300 epochs) predicts litres/acre; Logistic (2k samples, sigmoid, 200 epochs) predicts irrigation-needed probability; trained in-browser at load; used as secondary signal.
- Database: single `irrigation_records` table (Supabase PostgreSQL) with full input/weather/decision columns; RLS with SELECT/INSERT/DELETE policies for anon/authenticated (no login by design); ops in `src/lib/records.ts` (save, get with date filters, limit 500, delete).
- Architecture: all computation client-side; Supabase only as DB service; Open-Meteo is the only external API (no key).

## Open questions & assumptions

- A real Python ML backend / real field data may exist outside this workspace — in-browser synthetic models are stand-ins.
- Efficiencies and thresholds are defaults, not field-verified.
- Soil-moisture sensor integration, user accounts/notifications, and real-data model training are future scope.
- User hand-testing in preview still recommended.