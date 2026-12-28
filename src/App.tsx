import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { TARANGINI_RAW_DATA } from './data/tarangini';
import { analyzeCompanyFilings } from './lib/filings/engine';
import type { AnalysisResult } from './types/filings';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { DossierPage } from './pages/DossierPage';
import { AnalyzerPage } from './pages/AnalyzerPage';

const DEFAULT_JSON = JSON.stringify(TARANGINI_RAW_DATA, null, 2);

function MakeSureShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [editorText, setEditorText] = useState<string>(DEFAULT_JSON);
  const [analysis, setAnalysis] = useState<AnalysisResult>(() => analyzeCompanyFilings(DEFAULT_JSON));
  const [isAuditing, setIsAuditing] = useState(false);
  const [pendingMeta, setPendingMeta] = useState<{ companyName?: string; recordCount?: number }>({});
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const runAnalysisWithTransition = (rawText: string) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setEditorText(rawText);

    // Run real engine synchronously on the uploaded/pasted payload so AuditLoader shows actual company & record count
    const computed = analyzeCompanyFilings(rawText);
    if (computed.status === 'ok') {
      setPendingMeta({ companyName: computed.company, recordCount: computed.rawCount });
    } else {
      setPendingMeta({ companyName: computed.company, recordCount: undefined });
    }

    setIsAuditing(true);
    navigate('/dossier');

    timerRef.current = window.setTimeout(() => {
      setAnalysis(computed);
      setIsAuditing(false);
      timerRef.current = null;
    }, 1250);
  };

  const handleResetTarangini = () => {
    runAnalysisWithTransition(DEFAULT_JSON);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header isLoading={isAuditing} />

      <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-6 pb-16">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                onOpenTarangini={handleResetTarangini}
                onOpenAnalyzer={() => navigate('/analyze')}
              />
            }
          />
          <Route
            path="/dossier"
            element={
              <DossierPage
                analysis={analysis}
                isAuditing={isAuditing}
                pendingMeta={pendingMeta}
                onBackHome={() => navigate('/')}
                onOpenAnalyzer={() => navigate('/analyze')}
                onResetTarangini={handleResetTarangini}
              />
            }
          />
          <Route
            path="/analyze"
            element={
              <AnalyzerPage
                editorText={editorText}
                onChangeText={setEditorText}
                onRunAnalysis={runAnalysisWithTransition}
                onBackToStory={() => navigate('/dossier')}
                onBackHome={() => navigate('/')}
              />
            }
          />
          <Route
            path="*"
            element={
              <HomePage
                onOpenTarangini={handleResetTarangini}
                onOpenAnalyzer={() => navigate('/analyze')}
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MakeSureShell />
    </BrowserRouter>
  );
}
