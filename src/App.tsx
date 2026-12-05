import { useState } from 'react';
import { Activity } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HplcPanel } from './components/HplcPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary moduleName="HPLC Chromatographic Data Analysis" onReset={() => setResetCounter((c) => c + 1)}>
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <Activity size={21} />
              </div>
              <div>
                <h1 className="brand-title">HPLC Chromatographic Data Analysis</h1>
                <p className="brand-subtitle">EMG peak integration, retention modeling & USP/ICH Q2(R1) system suitability</p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="HPLC Chromatographic Data Analysis"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <HplcPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          HPLC Chromatographic Data Analysis · Deployed on GitHub Pages · 100% Client-Side Numerical &amp; Analytical Workbench
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
