import { describe, expect, it } from 'vitest';
import { analyzeChromatogram, simulateHplcChromatogram } from './hplc';

describe('HPLC Chromatographic Analysis', () => {
  it('detects all 5 analgesic peaks with valid plate counts', () => {
    const chrom = simulateHplcChromatogram('analgesics', { noiseMau: 0.1 });
    const peaks = analyzeChromatogram(chrom.timeMin, chrom.signalMau, chrom.t0Min, chrom.expectedLabels, 4);
    expect(peaks.length).toBe(5);
    expect(peaks.slice(1).every((p) => p.theoreticalPlatesN > 1000)).toBe(true);
  });
});
