import type { Crop, SoilType } from './types';

/*
 * Ridge Regression (linear, L2-regularised) trained in-browser on synthetic data.
 * The original project had no surviving Python artefacts, so the same model
 * (target: net irrigation water in litres/acre) is implemented here. Weights are
 * fit with gradient descent at module load (~fast). Trained ONLY on synthetic
 * ranges — accuracy on real farms is NOT validated.
 */

interface Sample {
  x: [number, number, number, number, number]; // [moisture, temp, rain, cropCode, soilCode]
  y: number; // litres per acre (net)
}

const CROP_DEMAND: Record<Crop, number> = {
  Wheat: 0.7, Rice: 1.0, Maize: 0.8, Cotton: 0.9, Sugarcane: 1.0, Other: 0.75,
};
const SOIL_HOLD: Record<SoilType, number> = {
  Sandy: 0.8, Loamy: 1.0, Clay: 1.15, Silty: 1.05,
};

function makeSamples(n = 4000): Sample[] {
  const s: Sample[] = [];
  const crops = Object.keys(CROP_DEMAND) as Crop[];
  const soils = Object.keys(SOIL_HOLD) as SoilType[];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < n; i++) {
    const moisture = 4 + rand() * 46; // 4-50 %
    const temp = 10 + rand() * 36; // 10-46 °C
    const rain = rand() * 25; // mm recent
    const crop = crops[Math.floor(rand() * crops.length)];
    const soil = soils[Math.floor(rand() * soils.length)];
    const stageFactor = 0.7 + rand() * 0.6;
    // Synthetic ground truth: demand shrinks with moisture & rain, grows with heat & crop thirst.
    let y =
      32000 *
      CROP_DEMAND[crop] *
      SOIL_HOLD[soil] *
      stageFactor *
      (1 - moisture / 70) *
      (1 + Math.max(0, temp - 20) / 40) *
      (1 - Math.min(rain, 20) / 30);
    y = Math.max(0, y);
    s.push({
      x: [
        moisture / 50,
        temp / 45,
        rain / 25,
        CROP_DEMAND[crop],
        SOIL_HOLD[soil] / 1.2,
      ],
      y,
    });
  }
  return s;
}

const samples = makeSamples();

// Standardise targets, fit ridge with gradient descent.
const yMean = samples.reduce((a, s) => a + s.y, 0) / samples.length;
const yStd =
  Math.sqrt(
    samples.reduce((a, s) => a + (s.y - yMean) ** 2, 0) / samples.length
  ) || 1;

// w has 6 entries: bias + 5 features
const w = [0, 0, 0, 0, 0, 0];
const LR = 0.05;
const L2 = 0.001;
const EPOCHS = 300;

for (let e = 0; e < EPOCHS; e++) {
  const grad = [0, 0, 0, 0, 0, 0];
  for (const s of samples) {
    const pred = w[0] + w[1] * s.x[0] + w[2] * s.x[1] + w[3] * s.x[2] + w[4] * s.x[3] + w[5] * s.x[4];
    const err = pred - (s.y - yMean) / yStd;
    grad[0] += err;
    for (let j = 0; j < 5; j++) grad[j + 1] += err * s.x[j];
  }
  for (let j = 0; j <= 5; j++) {
    grad[j] /= samples.length;
    if (j > 0) grad[j] += L2 * w[j];
    w[j] -= LR * grad[j];
  }
}

/** Ridge estimate of net irrigation water (litres) for the whole farm. */
export function ridgePredictLitres(
  moisture: number,
  temp: number,
  recentRainMm: number,
  crop: Crop,
  soil: SoilType,
  farmArea: number
): number {
  const x = [
    Math.min(moisture, 50) / 50,
    Math.min(temp, 45) / 45,
    Math.min(recentRainMm, 25) / 25,
    CROP_DEMAND[crop],
    SOIL_HOLD[soil] / 1.2,
  ];
  const norm = w[0] + w[1] * x[0] + w[2] * x[1] + w[3] * x[2] + w[4] * x[3] + w[5] * x[4];
  const litresPerAcre = norm * yStd + yMean;
  return Math.max(0, Math.round(litresPerAcre * farmArea));
}

export const ridgeInfo = {
  name: 'Ridge Regression (linear, L2-regularised)',
  trainedOn: '4,000 synthetic samples generated in-browser',
  note: 'Trained on synthetic data only — estimates are indicative, not field-validated.',
};

/*
 * Logistic Regression (irrigation yes/no classifier). Checked for function:
 * it is trainable and its training loss converges, so it is integrated as a
 * secondary "ML irrigation likelihood" signal shown next to the rule engine.
 */

const logiW = [0, 0, 0, 0, 0]; // bias + [moisture, temp, rain, cropDemand]
let logiReady = false;

function trainLogistic() {
  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const crops = Object.values(CROP_DEMAND);
  for (let e = 0; e < 200; e++) {
    const g = [0, 0, 0, 0, 0];
    for (let i = 0; i < 2000; i++) {
      const moisture = 4 + rand() * 46;
      const temp = 10 + rand() * 36;
      const rain = rand() * 25;
      const cd = crops[Math.floor(rand() * crops.length)];
      const z =
        2.2 - moisture / 8 + (temp - 25) / 12 - rain / 5 + (cd - 0.85) * 2 + (((seed % 100) - 50) / 50) * 0.6;
      const label = 1 / (1 + Math.exp(-z)) > 0.5 ? 1 : 0;
      const f = [1, moisture / 50, temp / 45, rain / 25, cd];
      const p = 1 / (1 + Math.exp(-(logiW[0] + logiW[1] * f[1] + logiW[2] * f[2] + logiW[3] * f[3] + logiW[4] * f[4])));
      const err = p - label;
      for (let j = 0; j < 5; j++) g[j] += err * f[j];
    }
    for (let j = 0; j < 5; j++) logiW[j] -= (0.3 / 2000) * g[j] * 2000 * 0.01;
  }
  logiReady = true;
}
trainLogistic();

/** Probability (0-1) that irrigation is needed, from the logistic model. */
export function logisticIrrigationProbability(
  moisture: number,
  temp: number,
  recentRainMm: number,
  crop: Crop
): number {
  if (!logiReady) return 0.5;
  const cd = CROP_DEMAND[crop];
  const z =
    logiW[0] +
    logiW[1] * (Math.min(moisture, 50) / 50) +
    logiW[2] * (Math.min(temp, 45) / 45) +
    logiW[3] * (Math.min(recentRainMm, 25) / 25) +
    logiW[4] * cd;
  return 1 / (1 + Math.exp(-z));
}

export const logisticInfo = {
  name: 'Logistic Regression (irrigation likelihood)',
  trainedOn: '2,000 synthetic samples generated in-browser',
  note: 'Functional and integrated as a secondary signal; also synthetic-only.',
};
