import { clamp, createRng, gaussianRandom, linspace } from './mathUtils';

export type HplcPresetId = 'analgesics' | 'parabens' | 'btex' | 'catechins';

export interface HplcAnalyteSpec {
  name: string;
  kw: number; // retention factor extrapolated to 0% organic modifier
  S: number; // LSS solvent strength slope
  areaPerUnit: number; // mAU*min sensitivity
  concentrationMgL: number;
  tauMin: number; // EMG tailing time constant
  sigma0Min: number; // base peak sigma
}

export interface HplcPreset {
  id: HplcPresetId;
  name: string;
  column: string;
  wavelengthNm: number;
  deadVolumeMl: number;
  defaultOrganicPct: number;
  defaultFlowMlMin: number;
  analytes: HplcAnalyteSpec[];
}

export const HPLC_PRESETS: Record<HplcPresetId, HplcPreset> = {
  analgesics: {
    id: 'analgesics',
    name: 'Analgesic Tablet Assay (RP-C18)',
    column: 'Zorbax Eclipse C18 (150 x 4.6 mm, 5 um)',
    wavelengthNm: 254,
    deadVolumeMl: 1.5,
    defaultOrganicPct: 35,
    defaultFlowMlMin: 1.0,
    analytes: [
      { name: 'Uracil (t0)', kw: 0.0, S: 0.0, areaPerUnit: 12, concentrationMgL: 10, tauMin: 0.03, sigma0Min: 0.06 },
      { name: 'Acetaminophen', kw: 4.8, S: 3.1, areaPerUnit: 24, concentrationMgL: 45, tauMin: 0.06, sigma0Min: 0.08 },
      { name: 'Caffeine', kw: 9.2, S: 3.4, areaPerUnit: 30, concentrationMgL: 25, tauMin: 0.05, sigma0Min: 0.09 },
      { name: 'Aspirin', kw: 16.5, S: 3.7, areaPerUnit: 18, concentrationMgL: 40, tauMin: 0.09, sigma0Min: 0.11 },
      { name: 'Ibuprofen', kw: 48.0, S: 4.4, areaPerUnit: 20, concentrationMgL: 35, tauMin: 0.11, sigma0Min: 0.13 },
    ],
  },
  parabens: {
    id: 'parabens',
    name: 'Cosmetic Preservatives (Parabens)',
    column: 'Phenomenex Luna C18 (150 x 4.6 mm, 5 um)',
    wavelengthNm: 256,
    deadVolumeMl: 1.45,
    defaultOrganicPct: 48,
    defaultFlowMlMin: 1.0,
    analytes: [
      { name: 'Uracil (t0)', kw: 0.0, S: 0.0, areaPerUnit: 10, concentrationMgL: 10, tauMin: 0.03, sigma0Min: 0.06 },
      { name: 'Methylparaben', kw: 12.0, S: 3.3, areaPerUnit: 26, concentrationMgL: 30, tauMin: 0.05, sigma0Min: 0.09 },
      { name: 'Ethylparaben', kw: 22.0, S: 3.6, areaPerUnit: 24, concentrationMgL: 28, tauMin: 0.06, sigma0Min: 0.1 },
      { name: 'Propylparaben', kw: 42.0, S: 3.9, areaPerUnit: 22, concentrationMgL: 25, tauMin: 0.07, sigma0Min: 0.11 },
      { name: 'Butylparaben', kw: 78.0, S: 4.2, areaPerUnit: 20, concentrationMgL: 22, tauMin: 0.08, sigma0Min: 0.12 },
    ],
  },
  btex: {
    id: 'btex',
    name: 'BTEX Aromatic Volatiles',
    column: 'Hypersil ODS C18 (250 x 4.6 mm, 5 um)',
    wavelengthNm: 210,
    deadVolumeMl: 2.1,
    defaultOrganicPct: 62,
    defaultFlowMlMin: 1.2,
    analytes: [
      { name: 'Nitrate (t0)', kw: 0.0, S: 0.0, areaPerUnit: 9, concentrationMgL: 10, tauMin: 0.03, sigma0Min: 0.06 },
      { name: 'Benzene', kw: 28.0, S: 3.5, areaPerUnit: 22, concentrationMgL: 30, tauMin: 0.05, sigma0Min: 0.09 },
      { name: 'Toluene', kw: 55.0, S: 3.8, areaPerUnit: 24, concentrationMgL: 32, tauMin: 0.06, sigma0Min: 0.1 },
      { name: 'Ethylbenzene', kw: 98.0, S: 4.1, areaPerUnit: 21, concentrationMgL: 25, tauMin: 0.07, sigma0Min: 0.11 },
      { name: 'p-Xylene', kw: 122.0, S: 4.2, areaPerUnit: 20, concentrationMgL: 24, tauMin: 0.07, sigma0Min: 0.12 },
    ],
  },
  catechins: {
    id: 'catechins',
    name: 'Green Tea Polyphenols',
    column: 'Waters Symmetry C18 (150 x 4.6 mm, 3.5 um)',
    wavelengthNm: 278,
    deadVolumeMl: 1.4,
    defaultOrganicPct: 22,
    defaultFlowMlMin: 0.9,
    analytes: [
      { name: 'Solvent Front (t0)', kw: 0.0, S: 0.0, areaPerUnit: 11, concentrationMgL: 10, tauMin: 0.03, sigma0Min: 0.05 },
      { name: 'Gallic Acid', kw: 3.8, S: 2.9, areaPerUnit: 25, concentrationMgL: 35, tauMin: 0.05, sigma0Min: 0.08 },
      { name: 'Catechin', kw: 7.5, S: 3.3, areaPerUnit: 22, concentrationMgL: 28, tauMin: 0.06, sigma0Min: 0.09 },
      { name: 'Caffeine', kw: 12.2, S: 3.6, areaPerUnit: 29, concentrationMgL: 32, tauMin: 0.06, sigma0Min: 0.1 },
      { name: 'EGCG', kw: 20.5, S: 4.0, areaPerUnit: 24, concentrationMgL: 40, tauMin: 0.08, sigma0Min: 0.11 },
    ],
  },
};

/** Approximate erfc(x) for Exponentially Modified Gaussian (EMG) peak shape */
function erfcApprox(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t *
                                  (1.48851587 +
                                    t * (-0.82215223 + t * 0.17087277))))))))
    );
  return x >= 0 ? ans : 2 - ans;
}

function emgPdf(t: number, mu: number, sigma: number, tau: number): number {
  if (tau <= 1e-4) {
    const z = (t - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }
  const lambda = 1 / tau;
  const arg = 0.5 * lambda * (2 * mu + lambda * sigma * sigma - 2 * t);
  // Prevent overflow in exp(arg)
  if (arg > 60) return 0;
  const erfcArg = (mu + lambda * sigma * sigma - t) / (Math.SQRT2 * sigma);
  return 0.5 * lambda * Math.exp(arg) * erfcApprox(erfcArg);
}

export interface HplcChromatogram {
  timeMin: number[];
  signalMau: number[];
  t0Min: number;
  expectedLabels: { name: string; expectedRt: number }[];
}

export function simulateHplcChromatogram(
  presetId: HplcPresetId,
  options: {
    organicPct?: number;
    flowRateMlMin?: number;
    efficiencyScale?: number; // 0.5..1.8 (plate count multiplier)
    noiseMau?: number;
    baselineDriftMau?: number;
    seed?: number;
  } = {}
): HplcChromatogram {
  const preset = HPLC_PRESETS[presetId];
  const flow = clamp(options.flowRateMlMin ?? preset.defaultFlowMlMin, 0.3, 2.5);
  const phi = clamp((options.organicPct ?? preset.defaultOrganicPct) / 100, 0.1, 0.9);
  const eff = clamp(options.efficiencyScale ?? 1.0, 0.4, 2.0);
  const noise = clamp(options.noiseMau ?? 0.35, 0, 5);
  const drift = clamp(options.baselineDriftMau ?? 1.5, 0, 15);
  const rng = createRng(options.seed ?? 404);

  const t0 = preset.deadVolumeMl / flow;
  const expectedLabels = preset.analytes.map((a) => {
    const k = a.kw <= 0 ? 0 : a.kw * Math.exp(-a.S * phi);
    const rt = t0 * (1 + k);
    return { name: a.name, expectedRt: rt, spec: a };
  });

  const maxRt = Math.max(12, ...expectedLabels.map((e) => e.expectedRt + 2.5));
  const tEnd = clamp(Math.ceil(maxRt), 10, 40);
  const nPts = Math.min(1800, Math.max(800, Math.round(tEnd * 80)));
  const timeMin = linspace(0, tEnd, nPts);
  const signalMau = new Array<number>(nPts);

  for (let i = 0; i < nPts; i++) {
    const t = timeMin[i];
    let sig = drift * (t / tEnd);
    for (const item of expectedLabels) {
      const a = item.spec;
      const sigma = (0.52 * a.sigma0Min * (1 + 0.08 * item.expectedRt) * (1 / flow)) / Math.sqrt(eff);
      const tau = (0.55 * a.tauMin) / Math.sqrt(eff);
      const area = a.areaPerUnit * a.concentrationMgL;
      sig += area * emgPdf(t, item.expectedRt, Math.max(0.02, sigma), tau);
    }
    sig += noise * gaussianRandom(rng);
    signalMau[i] = Math.max(-2, sig);
  }

  return {
    timeMin,
    signalMau,
    t0Min: t0,
    expectedLabels: expectedLabels.map(({ name, expectedRt }) => ({ name, expectedRt })),
  };
}

export interface HplcPeakMetrics {
  peakNumber: number;
  label: string;
  retentionTimeMin: number;
  heightMau: number;
  areaMauMin: number;
  areaPercent: number;
  wHalfMin: number;
  capacityFactorK: number;
  theoreticalPlatesN: number;
  tailingFactorUsp: number;
  resolutionPrev: number | null;
  selectivityPrev: number | null;
  suitabilityPass: boolean;
}

export function analyzeChromatogram(
  timeMin: readonly number[],
  signalMau: readonly number[],
  t0Min: number,
  expectedLabels: readonly { name: string; expectedRt: number }[] = [],
  minHeightMau = 5
): HplcPeakMetrics[] {
  const n = Math.min(timeMin.length, signalMau.length);
  if (n < 10) return [];

  // Estimate linear baseline from first and last 3% of points
  const nEdge = Math.max(3, Math.floor(n * 0.03));
  const yStart = signalMau.slice(0, nEdge).reduce((a, b) => a + b, 0) / nEdge;
  const yEnd = signalMau.slice(n - nEdge).reduce((a, b) => a + b, 0) / nEdge;
  const t0Grid = timeMin[0];
  const tSpan = Math.max(1e-6, timeMin[n - 1] - t0Grid);

  const corr = signalMau.map((y, i) => {
    const base = yStart + ((timeMin[i] - t0Grid) / tSpan) * (yEnd - yStart);
    return Math.max(0, y - base);
  });

  // Find local maxima above minHeightMau
  const rawIndices: number[] = [];
  for (let i = 2; i < n - 2; i++) {
    if (
      corr[i] > minHeightMau &&
      corr[i] >= corr[i - 1] &&
      corr[i] > corr[i + 1]
    ) {
      if (rawIndices.length === 0 || timeMin[i] - timeMin[rawIndices[rawIndices.length - 1]] > 0.18) {
        rawIndices.push(i);
      } else if (corr[i] > corr[rawIndices[rawIndices.length - 1]]) {
        rawIndices[rawIndices.length - 1] = i;
      }
    }
  }

  const results: Omit<HplcPeakMetrics, 'areaPercent' | 'suitabilityPass'>[] = [];
  for (let idx = 0; idx < rawIndices.length; idx++) {
    const pIdx = rawIndices[idx];
    const rt = timeMin[pIdx];
    const height = corr[pIdx];

    // Left boundary (valley or baseline)
    let left = pIdx;
    const prevPeakIdx = idx > 0 ? rawIndices[idx - 1] : 0;
    while (left > prevPeakIdx && corr[left - 1] > 0.015 * height && corr[left - 1] <= corr[left]) {
      left--;
    }
    // Right boundary
    let right = pIdx;
    const nextPeakIdx = idx < rawIndices.length - 1 ? rawIndices[idx + 1] : n - 1;
    while (right < nextPeakIdx && corr[right + 1] > 0.015 * height && corr[right + 1] <= corr[right]) {
      right++;
    }

    // Trapezoidal peak area
    let area = 0;
    for (let k = left; k < right; k++) {
      area += 0.5 * (corr[k] + corr[k + 1]) * (timeMin[k + 1] - timeMin[k]);
    }

    // Width at 50% height (W_0.5)
    const halfH = 0.5 * height;
    let tL50 = timeMin[left];
    for (let k = pIdx; k > left; k--) {
      if (corr[k - 1] <= halfH) {
        const f = (halfH - corr[k - 1]) / Math.max(1e-9, corr[k] - corr[k - 1]);
        tL50 = timeMin[k - 1] + f * (timeMin[k] - timeMin[k - 1]);
        break;
      }
    }
    let tR50 = timeMin[right];
    for (let k = pIdx; k < right; k++) {
      if (corr[k + 1] <= halfH) {
        const f = (halfH - corr[k + 1]) / Math.max(1e-9, corr[k] - corr[k + 1]);
        tR50 = timeMin[k + 1] - f * (timeMin[k + 1] - timeMin[k]);
        break;
      }
    }
    const wHalf = Math.max(0.01, tR50 - tL50);

    // Width at 5% height for USP tailing factor T = W_0.05 / (2*f)
    const h05 = 0.05 * height;
    let tL05 = timeMin[left];
    for (let k = pIdx; k > left; k--) {
      if (corr[k - 1] <= h05) {
        const f = (h05 - corr[k - 1]) / Math.max(1e-9, corr[k] - corr[k - 1]);
        tL05 = timeMin[k - 1] + f * (timeMin[k] - timeMin[k - 1]);
        break;
      }
    }
    let tR05 = timeMin[right];
    for (let k = pIdx; k < right; k++) {
      if (corr[k + 1] <= h05) {
        const f = (h05 - corr[k + 1]) / Math.max(1e-9, corr[k] - corr[k + 1]);
        tR05 = timeMin[k + 1] - f * (timeMin[k + 1] - timeMin[k]);
        break;
      }
    }
    const frontHalf = Math.max(0.005, rt - tL05);
    const w05 = Math.max(0.01, tR05 - tL05);
    const tailing = w05 / (2 * frontHalf);

    const kPrime = t0Min > 1e-4 ? Math.max(0, (rt - t0Min) / t0Min) : 0;
    const platesN = 5.54 * Math.pow(rt / wHalf, 2);

    // Match label
    let matchedLabel = `Peak ${idx + 1}`;
    let bestDist = 0.45;
    for (const exp of expectedLabels) {
      const d = Math.abs(exp.expectedRt - rt);
      if (d < bestDist) {
        bestDist = d;
        matchedLabel = exp.name;
      }
    }

    const prev = idx > 0 ? results[idx - 1] : null;
    const resPrev = prev
      ? (1.18 * (rt - prev.retentionTimeMin)) / Math.max(0.01, wHalf + prev.wHalfMin)
      : null;
    const alphaPrev =
      prev && prev.capacityFactorK > 0.05 && kPrime > 0.05
        ? kPrime / prev.capacityFactorK
        : null;

    results.push({
      peakNumber: idx + 1,
      label: matchedLabel,
      retentionTimeMin: rt,
      heightMau: height,
      areaMauMin: area,
      wHalfMin: wHalf,
      capacityFactorK: kPrime,
      theoreticalPlatesN: platesN,
      tailingFactorUsp: tailing,
      resolutionPrev: resPrev,
      selectivityPrev: alphaPrev,
    });
  }

  const totalArea = Math.max(1e-9, results.reduce((acc, r) => acc + r.areaMauMin, 0));
  return results.map((r) => ({
    ...r,
    areaPercent: (r.areaMauMin / totalArea) * 100,
    suitabilityPass:
      r.tailingFactorUsp <= 2.0 &&
      (r.resolutionPrev === null || r.capacityFactorK < 0.1 || r.resolutionPrev >= 2.0),
  }));
}
