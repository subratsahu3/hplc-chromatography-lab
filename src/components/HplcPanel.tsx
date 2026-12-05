import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Activity, Download, Upload } from 'lucide-react';
import {
  analyzeChromatogram,
  HPLC_PRESETS,
  simulateHplcChromatogram,
  type HplcPresetId,
} from '../chem/hplc';
import { downloadTextFile, parseTwoColumnCsv } from '../utils/ioUtils';
import { ScientificPlot } from './ScientificPlot';

export function HplcPanel() {
  const [presetId, setPresetId] = useState<HplcPresetId>('analgesics');
  const [organicPct, setOrganicPct] = useState(HPLC_PRESETS.analgesics.defaultOrganicPct);
  const [flowRate, setFlowRate] = useState(HPLC_PRESETS.analgesics.defaultFlowMlMin);
  const [efficiencyScale, setEfficiencyScale] = useState(1.0);
  const [noiseMau, setNoiseMau] = useState(0.35);
  const [customChrom, setCustomChrom] = useState<{
    name: string;
    timeMin: number[];
    signalMau: number[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const preset = HPLC_PRESETS[presetId];

  const handlePresetChange = (id: HplcPresetId) => {
    setPresetId(id);
    setOrganicPct(HPLC_PRESETS[id].defaultOrganicPct);
    setFlowRate(HPLC_PRESETS[id].defaultFlowMlMin);
    setCustomChrom(null);
  };

  const chrom = useMemo(() => {
    if (customChrom) {
      return {
        timeMin: customChrom.timeMin,
        signalMau: customChrom.signalMau,
        t0Min: preset.deadVolumeMl / flowRate,
        expectedLabels: [],
      };
    }
    return simulateHplcChromatogram(presetId, {
      organicPct,
      flowRateMlMin: flowRate,
      efficiencyScale,
      noiseMau,
    });
  }, [customChrom, presetId, organicPct, flowRate, efficiencyScale, noiseMau, preset.deadVolumeMl]);

  const peaks = useMemo(
    () =>
      analyzeChromatogram(
        chrom.timeMin,
        chrom.signalMau,
        chrom.t0Min,
        chrom.expectedLabels,
        4.5
      ),
    [chrom]
  );

  const minResolution = useMemo(() => {
    const vals = peaks.map((p) => p.resolutionPrev).filter((r): r is number => r !== null);
    return vals.length > 0 ? Math.min(...vals) : null;
  }, [peaks]);

  const allSuitabilityPass = peaks.length > 0 && peaks.every((p) => p.suitabilityPass);

  const handleCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseTwoColumnCsv(String(reader.result ?? ''));
      if (parsed.x.length >= 20) {
        setCustomChrom({ name: file.name, timeMin: parsed.x, signalMau: parsed.y });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Activity size={17} />
              3. HPLC Chromatographic Analysis
            </h2>
            <p className="panel-subtitle">EMG peak integration &amp; USP/ICH Q2 system suitability</p>
          </div>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Method Preset</span>
            {customChrom && (
              <button type="button" className="btn btn-sm btn-rose" onClick={() => setCustomChrom(null)}>
                Clear CSV
              </button>
            )}
          </div>
          <select
            value={presetId}
            disabled={!!customChrom}
            onChange={(e) => handlePresetChange(e.target.value as HplcPresetId)}
          >
            {(Object.keys(HPLC_PRESETS) as HplcPresetId[]).map((id) => (
              <option key={id} value={id}>
                {HPLC_PRESETS[id].name}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Mobile Phase % Acetonitrile (φ)</span>
            <span className="control-value">{organicPct}% ACN</span>
          </div>
          <input
            type="range"
            min={15}
            max={80}
            step={1}
            value={organicPct}
            onChange={(e) => setOrganicPct(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Flow Rate</span>
            <span className="control-value">{flowRate.toFixed(2)} mL/min</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.0}
            step={0.05}
            value={flowRate}
            onChange={(e) => setFlowRate(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Column Efficiency Multiplier</span>
            <span className="control-value">{efficiencyScale.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={1.8}
            step={0.1}
            value={efficiencyScale}
            onChange={(e) => setEfficiencyScale(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Baseline Detector Noise</span>
            <span className="control-value">{noiseMau.toFixed(2)} mAU</span>
          </div>
          <input
            type="range"
            min={0}
            max={2.5}
            step={0.1}
            value={noiseMau}
            onChange={(e) => setNoiseMau(Number(e.target.value))}
          />
        </div>

        <hr className="divider" />
        <p className="panel-subtitle" style={{ marginBottom: '0.75rem' }}>
          <strong>Column:</strong> {preset.column} · λ = {preset.wavelengthNm} nm
        </p>

        <div className="btn-row">
          <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden-input" onChange={handleCsvUpload} />
          <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
            <Upload size={14} />
            Import CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const rows = ['time_min,signal_mAU'];
              for (let i = 0; i < chrom.timeMin.length; i++) {
                rows.push(`${chrom.timeMin[i].toFixed(4)},${chrom.signalMau[i].toFixed(4)}`);
              }
              downloadTextFile(`hplc_${presetId}.csv`, rows.join('\n'));
            }}
          >
            <Download size={14} />
            Export Trace
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const rows = [
                'peak,label,rt_min,area_mAU_min,area_pct,k_prime,plates_N,tailing_T,resolution_Rs,pass',
                ...peaks.map(
                  (p) =>
                    `${p.peakNumber},"${p.label}",${p.retentionTimeMin.toFixed(3)},${p.areaMauMin.toFixed(2)},${p.areaPercent.toFixed(2)},${p.capacityFactorK.toFixed(2)},${p.theoreticalPlatesN.toFixed(0)},${p.tailingFactorUsp.toFixed(2)},${p.resolutionPrev?.toFixed(2) ?? ''},${p.suitabilityPass}`
                ),
              ];
              downloadTextFile(`hplc_suitability_${presetId}.csv`, rows.join('\n'));
            }}
          >
            <Download size={14} />
            Export Table
          </button>
        </div>
      </aside>

      <div className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Integrated Peaks</div>
            <div className="kpi-value">{peaks.length}</div>
            <div className="kpi-sub">t₀ = {chrom.t0Min.toFixed(2)} min</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Min Resolution (Rs)</div>
            <div className="kpi-value" style={{ color: (minResolution ?? 9) >= 2.0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
              {minResolution !== null ? minResolution.toFixed(2) : '—'}
            </div>
            <div className="kpi-sub">USP target ≥ 2.00</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Max USP Tailing (T)</div>
            <div className="kpi-value">
              {peaks.length > 0 ? Math.max(...peaks.map((p) => p.tailingFactorUsp)).toFixed(2) : '—'}
            </div>
            <div className="kpi-sub">USP target ≤ 2.00</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">System Suitability</div>
            <div className="kpi-value">
              <span className={`badge ${allSuitabilityPass ? 'badge-ok' : 'badge-err'}`}>
                {allSuitabilityPass ? 'USP PASS' : 'CHECK METHOD'}
              </span>
            </div>
            <div className="kpi-sub">ICH Q2(R1) verification</div>
          </div>
        </div>

        <ScientificPlot
          title={`HPLC Chromatogram (${customChrom ? customChrom.name : preset.name})`}
          subtitle="Adjust % ACN to observe Linear Solvent Strength retention shifts and resolution changes"
          xLabel="Retention Time (min)"
          yLabel="UV Detector Signal (mAU)"
          series={[
            {
              label: `UV @ ${preset.wavelengthNm} nm`,
              x: chrom.timeMin,
              y: chrom.signalMau,
              color: '#38bdf8',
              mode: 'area',
            },
          ]}
          markers={peaks.map((p) => ({
            x: p.retentionTimeMin,
            y: p.heightMau,
            label: `${p.label} (${p.retentionTimeMin.toFixed(2)}m)`,
            color: p.suitabilityPass ? '#34d399' : '#fb7185',
          }))}
          exportFilename={`hplc_${presetId}.png`}
        />

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Chromatographic Integration &amp; System Suitability Table</h3>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Analyte</th>
                  <th>tR (min)</th>
                  <th>Area (mAU·min)</th>
                  <th>Area %</th>
                  <th>k&apos;</th>
                  <th>Plates (N)</th>
                  <th>Tailing (T)</th>
                  <th>Rs</th>
                  <th>USP</th>
                </tr>
              </thead>
              <tbody>
                {peaks.map((p) => (
                  <tr key={p.peakNumber}>
                    <td>{p.peakNumber}</td>
                    <td style={{ fontFamily: 'var(--font-sans)' }}>{p.label}</td>
                    <td>{p.retentionTimeMin.toFixed(3)}</td>
                    <td>{p.areaMauMin.toFixed(1)}</td>
                    <td>{p.areaPercent.toFixed(1)}%</td>
                    <td>{p.capacityFactorK.toFixed(2)}</td>
                    <td>{p.theoreticalPlatesN.toFixed(0)}</td>
                    <td>{p.tailingFactorUsp.toFixed(2)}</td>
                    <td>{p.resolutionPrev !== null ? p.resolutionPrev.toFixed(2) : '—'}</td>
                    <td>
                      <span className={`badge ${p.suitabilityPass ? 'badge-ok' : 'badge-err'}`}>
                        {p.suitabilityPass ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
