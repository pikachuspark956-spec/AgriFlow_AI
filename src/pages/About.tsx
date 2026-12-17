import { Card } from '../components/ui';
import { ridgeInfo, logisticInfo } from '../lib/ml';

export default function About() {
  return (
    <div className="space-y-6 max-w-3xl">
      <h2 className="text-2xl font-bold text-gray-900">About AgriFlow AI</h2>

      <Card title="What this system does">
        <p className="text-sm text-gray-600 leading-relaxed">
          AgriFlow AI is a decision-support prototype for irrigation planning. It combines live weather from Open-Meteo,
          your crop and soil inputs, a transparent rule-based engine, and two small machine-learning models to estimate
          whether to irrigate, how much water is needed, and which irrigation method fits best. It is aimed at being an
          explainable assistant — every recommendation comes with the reasons behind it.
        </p>
      </Card>

      <Card title="How the two estimates work">
        <div className="text-sm text-gray-600 space-y-3">
          <p>
            <span className="font-medium text-gray-800">Rule-based engine:</span> a transparent calculation using crop
            water-need tables, growth-stage factors, soil-type factors, your entered soil moisture, and live temperature,
            humidity, wind, and forecast rain. It shows its reasoning on every recommendation.
          </p>
          <p>
            <span className="font-medium text-gray-800">{ridgeInfo.name}:</span> {ridgeInfo.trainedOn}. {ridgeInfo.note}
          </p>
          <p>
            <span className="font-medium text-gray-800">{logisticInfo.name}:</span> {logisticInfo.trainedOn}. It was
            checked and works, so it is integrated as a secondary "likelihood of irrigation" signal. {logisticInfo.note}
          </p>
        </div>
      </Card>

      <Card title="Data limitations — please read">
        <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5">
          <li>
            Both ML models are trained on <span className="font-medium">synthetic data</span> (generated value ranges,
            not field measurements). They demonstrate the workflow but do <span className="font-medium">not</span> prove
            real-world agricultural accuracy.
          </li>
          <li>Soil moisture is entered by hand. Without a physical sensor, values are estimates and the recommendation is only as good as that estimate.</li>
          <li>Weather forecasts are inherently uncertain, especially beyond 2–3 days.</li>
          <li>Irrigation method efficiencies (drip ≈ 90%, sprinkler ≈ 75%, flood ≈ 50%) are typical assumptions, not measurements from your field.</li>
          <li>Water amounts are planning estimates. Do not use this system as the sole basis for irrigation decisions on commercial farms without local validation.</li>
        </ul>
      </Card>

      <Card title="Future: physical sensors">
        <p className="text-sm text-gray-600">
          The current version keeps soil moisture as a manual input by design. When a physical soil-moisture sensor is
          integrated, its readings can replace the manual entry directly — the calculation engine already accepts any
          moisture value, so no redesign is needed, and predictions will become far more reliable.
        </p>
      </Card>

      <Card title="Privacy">
        <p className="text-sm text-gray-600">
          Location is only used to fetch weather and is stored with your saved predictions. Weather data comes from the
          free Open-Meteo service. No secret keys are placed in the app's front-end code.
        </p>
      </Card>
    </div>
  );
}
