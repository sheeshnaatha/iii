import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { UploadZone } from './components/UploadZone';
import { SummaryCards } from './components/SummaryCards';
import { RiskTable } from './components/RiskTable';
import { LoginPage } from './components/LoginPage';
import { UserProfileMenu } from './components/UserProfileMenu';
import { RiskRecord, AppState } from './types';
import { analyzeRiskBatch } from './services/aiService';
import { DEFAULT_RISK_THRESHOLD, MAX_ROWS_TO_ANALYZE, APP_NAME } from './constants';
import { BrainCircuit, RefreshCw, Trash2, Settings2, AlertOctagon, Moon, Sun } from 'lucide-react';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  const [data, setData] = useState<RiskRecord[]>([]);
  const [threshold, setThreshold] = useState(DEFAULT_RISK_THRESHOLD);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [analysisContext, setAnalysisContext] = useState("");
  const [showConfig, setShowConfig] = useState(false);

  // Toggle Dark Mode Class on HTML element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleDataLoaded = useCallback((records: RiskRecord[]) => {
    setData(records);
    setAppState(AppState.IDLE);
  }, []);

  const handleReset = () => {
    setData([]);
    setAppState(AppState.IDLE);
    setThreshold(DEFAULT_RISK_THRESHOLD);
  };

  const runAnalysis = async () => {
    if (data.length === 0) return;
    
    setAppState(AppState.ANALYZING);
    
    // Slice data for demo performance if needed
    const recordsToAnalyze = data.slice(0, MAX_ROWS_TO_ANALYZE);
    
    try {
      const results = await analyzeRiskBatch(recordsToAnalyze, analysisContext);
      
      const resultMap = new Map(results.map(r => [r.recordId, r]));
      
      const updatedData = data.map(record => {
        const result = resultMap.get(record.id);
        if (result) {
          return { ...record, riskScore: result.score, riskReason: result.reason };
        }
        return record;
      });

      setData(updatedData);
      setAppState(AppState.COMPLETE);
    } catch (error) {
      console.error("Analysis failed", error);
      setAppState(AppState.ERROR);
    }
  };

  // Derived statistics
  const { highRiskCount, lowRiskCount } = useMemo(() => {
    let high = 0;
    let low = 0;
    data.forEach(r => {
      if (r.riskScore !== null) {
        if (r.riskScore >= threshold) high++;
        else low++;
      }
    });
    return { highRiskCount: high, lowRiskCount: low };
  }, [data, threshold]);

  const analyzedCount = data.filter(r => r.riskScore !== null).length;

  if (!isLoggedIn) {
    return (
      <>
        <div className="fixed top-4 right-4 z-50">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-lg border border-slate-200 dark:border-slate-700 hover:scale-105 transition-transform"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
        <LoginPage onLogin={() => setIsLoggedIn(true)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-md shadow-indigo-500/20">
              <AlertOctagon size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{APP_NAME}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Intelligent Risk Detection System</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {data.length > 0 && (
              <>
                <button 
                  onClick={() => setShowConfig(!showConfig)}
                  className={`p-2 rounded-lg border transition-colors ${
                    showConfig 
                      ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-400' 
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                  title="Configure Analysis Model"
                >
                  <Settings2 size={20} />
                </button>
                <button 
                  onClick={handleReset}
                  className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title="Clear Data"
                >
                  <Trash2 size={20} />
                </button>
              </>
            )}

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

            <UserProfileMenu 
              onLogout={() => setIsLoggedIn(false)} 
              theme={theme} 
              toggleTheme={toggleTheme} 
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        
        {data.length === 0 ? (
          <UploadZone onDataLoaded={handleDataLoaded} />
        ) : (
          <div className="space-y-6">
            
            {/* Control Bar */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4 transition-colors">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                
                {/* Threshold Slider */}
                <div className="flex-1 max-w-md">
                   <div className="flex justify-between items-center mb-2">
                     <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                       Risk Threshold
                       <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs text-slate-500 dark:text-slate-300 font-normal">
                         {threshold}%
                       </span>
                     </label>
                     <span className="text-xs text-slate-400 dark:text-slate-500">Drag to adjust sensitivity</span>
                   </div>
                   <input 
                     type="range" 
                     min="0" 
                     max="100" 
                     value={threshold} 
                     onChange={(e) => setThreshold(Number(e.target.value))}
                     className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                   />
                   <div className="flex justify-between mt-1 text-xs text-slate-400 dark:text-slate-500 font-medium">
                     <span>More Sensitive</span>
                     <span>Strict</span>
                   </div>
                </div>

                {/* Analysis Trigger */}
                <div className="flex items-center gap-4">
                   {appState === AppState.ANALYZING ? (
                     <div className="flex items-center gap-3 px-6 py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 rounded-lg border border-indigo-100 dark:border-indigo-800">
                        <RefreshCw className="animate-spin" size={20} />
                        <span className="font-semibold text-sm">Analyzing Records...</span>
                     </div>
                   ) : (
                     <button
                       onClick={runAnalysis}
                       className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-lg font-semibold text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
                     >
                       <BrainCircuit size={20} />
                       {analyzedCount > 0 ? "Re-Analyze Risk" : "Detect Risks with AI"}
                     </button>
                   )}
                </div>
              </div>

              {/* Advanced Config (Collapsible) */}
               {showConfig && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 animate-in fade-in slide-in-from-top-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Custom Risk Context (Optional)
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="e.g. 'Transactions over $5000 from unknown locations' or 'Sentiment score below 0.2'"
                      className="flex-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm placeholder-slate-400 dark:placeholder-slate-500"
                      value={analysisContext}
                      onChange={(e) => setAnalysisContext(e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                    Provide specific criteria to guide the AI model's risk scoring logic.
                  </p>
                </div>
              )}
            </div>

            {/* Stats */}
            {analyzedCount > 0 && (
              <SummaryCards 
                totalRecords={data.length}
                highRiskCount={highRiskCount}
                lowRiskCount={lowRiskCount}
                threshold={threshold}
                data={data}
              />
            )}

            {/* Data Table */}
            <div className="relative">
               {data.length > MAX_ROWS_TO_ANALYZE && analyzedCount > 0 && (
                  <div className="mb-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 p-2 rounded flex items-center gap-2">
                    <AlertOctagon size={14} />
                    <span>Demo Limit: Analysis restricted to the first {MAX_ROWS_TO_ANALYZE} rows for performance.</span>
                  </div>
               )}
               <RiskTable data={data} threshold={threshold} />
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;
