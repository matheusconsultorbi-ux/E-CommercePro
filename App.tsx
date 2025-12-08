import React, { useState, useEffect, Suspense, lazy } from 'react';
import { GlobalInputs, PlatformConfig, CalculationMode, SavedSimulation, SavedAd, AdGeneratorInput, GeneratedAdContent, User } from './types';
import { CurrencyInput } from './components/CurrencyInput';
import { PlatformCard } from './components/PlatformCard';
import { Toast, ToastType } from './components/Toast';
import { auth } from './utils/auth';
import { Calculator, HelpCircle, Package, DollarSign, RefreshCw, ShoppingCart, Save, FolderOpen, RotateCcw, Truck, Sparkles, LogOut, Shield, Zap, Clock, Crown, Loader2 } from 'lucide-react';

// --- LAZY LOADING ---
// Componentes pesados ou secundários são carregados apenas quando necessários
const AdGenerator = lazy(() => import('./components/AdGenerator').then(module => ({ default: module.AdGenerator })));
const SavedSimulationsModal = lazy(() => import('./components/SavedSimulationsModal').then(module => ({ default: module.SavedSimulationsModal })));
const SavedAdsModal = lazy(() => import('./components/SavedAdsModal').then(module => ({ default: module.SavedAdsModal })));
const LoginScreen = lazy(() => import('./components/LoginScreen').then(module => ({ default: module.LoginScreen })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(module => ({ default: module.AdminDashboard })));

// --- LOADING COMPONENT ---
const PageLoader = () => (
  <div className="flex items-center justify-center h-64 w-full">
    <Loader2 className="animate-spin text-indigo-600" size={32} />
  </div>
);

const FullScreenLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="flex flex-col items-center gap-3">
      <Loader2 className="animate-spin text-indigo-600" size={40} />
      <p className="text-gray-500 font-medium text-sm">Carregando...</p>
    </div>
  </div>
);

const DEFAULT_INPUTS: GlobalInputs = {
  costPrice: 50.00,
  targetSellingPrice: 100.00,
  packagingCost: 2.00,
  desiredProfit: 15.00,
  taxRate: 4.00, 
  supplier: '',
};

const DEFAULT_PLATFORMS: PlatformConfig[] = [
  { id: 'shopee_standard', name: 'Shopee (Sem Frete Grátis)', commissionRate: 14, fixedFee: 4.00, color: 'bg-orange-500' },
  { id: 'shopee_free', name: 'Shopee (C/ Frete Grátis)', commissionRate: 20, fixedFee: 4.00, color: 'bg-orange-600' },
  { id: 'mercadolivre', name: 'Mercado Livre (Clássico)', commissionRate: 11.5, fixedFee: 6.00, color: 'bg-yellow-500' },
  { id: 'mercadolivre_premium', name: 'Mercado Livre (Premium)', commissionRate: 16.5, fixedFee: 6.00, color: 'bg-yellow-600' },
  { id: 'shein', name: 'Shein', commissionRate: 16, fixedFee: 6.00, color: 'bg-neutral-900' }
];

// Storage Keys - UPDATED FOR NEW PROJECT INSTANCE
const STORAGE_KEY_INPUTS = 'new_app_inputs_v1';
const STORAGE_KEY_PLATFORMS = 'new_app_platforms_v1'; 
const STORAGE_KEY_MODE = 'new_app_mode_v1';
const STORAGE_KEY_TITLE = 'new_app_title_v1';
const STORAGE_KEY_SAVED = 'new_app_saved_simulations_v1';
const STORAGE_KEY_SAVED_ADS = 'new_app_saved_ads_v1';

type Tab = 'calculator' | 'ad_generator';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('calculator');
  const [mode, setMode] = useState<CalculationMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_MODE);
    return (saved === 'forward' || saved === 'reverse') ? saved : 'forward';
  });
  const [simulationTitle, setSimulationTitle] = useState(() => localStorage.getItem(STORAGE_KEY_TITLE) || '');
  const [currentSimulationId, setCurrentSimulationId] = useState<string | null>(null);
  const [inputs, setInputs] = useState<GlobalInputs>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_INPUTS);
    return saved ? JSON.parse(saved) : DEFAULT_INPUTS;
  });
  const [platforms, setPlatforms] = useState<PlatformConfig[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PLATFORMS);
    return saved ? JSON.parse(saved) : DEFAULT_PLATFORMS;
  });
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SAVED);
    return saved ? JSON.parse(saved) : [];
  });
  const [savedAds, setSavedAds] = useState<SavedAd[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SAVED_ADS);
    return saved ? JSON.parse(saved) : [];
  });
  const [currentLoadedAd, setCurrentLoadedAd] = useState<SavedAd | null>(null);
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [isSavedAdsModalOpen, setIsSavedAdsModalOpen] = useState(false);
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);
  const [resultsVisible, setResultsVisible] = useState(false);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const showToast = (message: string, type: ToastType = 'info') => {
    setToast({ message, type });
  };

  useEffect(() => {
    auth.init();
    const user = auth.getCurrentUser();
    if (user) {
        setCurrentUser(user);
        if (user.role !== 'free') setResultsVisible(true);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(STORAGE_KEY_INPUTS, JSON.stringify(inputs));
    localStorage.setItem(STORAGE_KEY_PLATFORMS, JSON.stringify(platforms));
    localStorage.setItem(STORAGE_KEY_MODE, mode);
    localStorage.setItem(STORAGE_KEY_TITLE, simulationTitle);
    setShowSaveIndicator(true);
    const timer = setTimeout(() => setShowSaveIndicator(false), 1000);
    return () => clearTimeout(timer);
  }, [inputs, platforms, mode, simulationTitle, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(savedSimulations));
  }, [savedSimulations, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    try {
        localStorage.setItem(STORAGE_KEY_SAVED_ADS, JSON.stringify(savedAds));
    } catch (e) {
        console.error("Storage Limit Exceeded", e);
        if (savedAds.length > 0) showToast("Atenção: Memória cheia! Exclua anúncios antigos.", "error");
    }
  }, [savedAds, currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setResultsVisible(user.role !== 'free');
    showToast(`Bem-vindo, ${user.username}!`, 'success');
  };

  const handleLogout = () => {
    auth.logout();
    setCurrentUser(null);
    setShowAdminPanel(false);
    setResultsVisible(false);
  };

  const handleInputChange = (field: keyof GlobalInputs, value: number | string) => {
    if (!currentUser) return;
    if (currentUser.role === 'free') setResultsVisible(false);
    setInputs(prev => ({ ...prev, [field]: value }));
  };
  
  const handleCalculate = () => {
    if (!currentUser) return;
    const limit = auth.checkLimit(currentUser, 'calculator', 1);
    if (!limit.allowed) {
        showToast(limit.message || "Limite atingido.", "error");
        return;
    }
    auth.logUsage(currentUser, 'calculator', 1);
    setTick(t => t + 1);
    setResultsVisible(true);
    showToast("Cálculo realizado! (-1 Crédito)", "success");
  };
  
  const handleUpgrade = () => {
    showToast("Para realizar o upgrade, entre em contato: suporte@ecommercepro.com", "info");
  };
  
  const handleUpdatePlatform = (id: string, updates: Partial<PlatformConfig>) => {
    setPlatforms(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const resetToDefaults = () => {
    if (confirm('Tem certeza? Isso irá restaurar as configurações originais.')) {
        setInputs(DEFAULT_INPUTS);
        setPlatforms(DEFAULT_PLATFORMS);
        setMode('forward');
        setSimulationTitle('');
        setCurrentSimulationId(null);
        if (currentUser?.role === 'free') setResultsVisible(false);
        showToast("Configurações resetadas.", "info");
    }
  };

  const handleUpdateSimulation = () => {
    if (!simulationTitle.trim()) {
      showToast('Digite um título para salvar.', 'error');
      return;
    }
    if (!currentSimulationId) return;
    if (currentUser && currentUser.role === 'free') {
         showToast("Funcionalidade exclusiva Pro/Admin.", "error");
         return;
    }
    const newSimulation: SavedSimulation = { id: currentSimulationId, title: simulationTitle, date: Date.now(), mode, inputs: { ...inputs }, platforms: JSON.parse(JSON.stringify(platforms)) };
    setSavedSimulations(prev => prev.map(s => s.id === currentSimulationId ? newSimulation : s));
    showToast('Simulação atualizada!', 'success');
  };

  const handleSaveNew = () => {
    if (!simulationTitle.trim()) {
      showToast('Digite um título para salvar.', 'error');
      return;
    }
    if (currentUser && currentUser.role === 'free') {
         showToast("Funcionalidade exclusiva Pro/Admin.", "error");
         return;
    }
    const newSimulation: SavedSimulation = { id: Date.now().toString(), title: simulationTitle, date: Date.now(), mode, inputs: { ...inputs }, platforms: JSON.parse(JSON.stringify(platforms)) };
    setSavedSimulations(prev => [newSimulation, ...prev]);
    setCurrentSimulationId(null); 
    showToast('Simulação salva!', 'success');
  };

  const handleLoadSimulation = (sim: SavedSimulation) => {
    setInputs(sim.inputs);
    setPlatforms(sim.platforms);
    setMode(sim.mode);
    setSimulationTitle(sim.title);
    setCurrentSimulationId(sim.id);
    setResultsVisible(true); 
    showToast('Simulação carregada.', 'info');
  };

  const handleDeleteSimulation = (id: string) => {
    setSavedSimulations(prev => prev.filter(s => s.id !== id));
    if (currentSimulationId === id) { setCurrentSimulationId(null); setSimulationTitle(''); }
    showToast('Simulação excluída.', 'success');
  };

  const handleSaveNewAd = (adData: any) => {
    try {
        const newAd: SavedAd = { id: Date.now().toString(), date: Date.now(), input: adData.input, content: adData.content, generatedImages: adData.generatedImages };
        setSavedAds(prev => [newAd, ...prev]);
        setCurrentLoadedAd(null); 
        showToast('Anúncio salvo!', 'success');
    } catch (e) { showToast("Erro ao salvar.", "error"); }
  };

  const handleUpdateAd = (adData: any) => {
    if (!currentLoadedAd) return;
    try {
        const updatedAd: SavedAd = { ...currentLoadedAd, date: Date.now(), input: adData.input, content: adData.content, generatedImages: adData.generatedImages };
        setSavedAds(prev => prev.map(ad => ad.id === updatedAd.id ? updatedAd : ad));
        setCurrentLoadedAd(updatedAd);
        showToast('Anúncio atualizado!', 'success');
    } catch (e) { showToast("Erro ao atualizar.", "error"); }
  };
  
  const handleCancelEditAd = () => {
    setCurrentLoadedAd(null);
    showToast("Edição cancelada.", "info");
  };

  const handleLoadAd = (ad: SavedAd) => {
    setCurrentLoadedAd(ad);
    showToast("Anúncio carregado.", "info");
  };

  const handleDeleteAd = (id: string) => {
    setSavedAds(prev => prev.filter(a => a.id !== id));
    if (currentLoadedAd && currentLoadedAd.id === id) setCurrentLoadedAd(null);
    showToast("Anúncio excluído.", "success");
  };

  const checkAdLimit = (cost: number = 3): boolean => {
    if (!currentUser) return false;
    const limit = auth.checkLimit(currentUser, 'ad_generator', cost);
    if (!limit.allowed) {
        showToast(limit.message || "Limite atingido.", "error");
        return false;
    }
    auth.logUsage(currentUser, 'ad_generator', cost);
    setTick(t => t + 1); 
    return true;
  };

  if (!currentUser) {
    return (
      <Suspense fallback={<FullScreenLoader />}>
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      </Suspense>
    );
  }

  if (showAdminPanel && currentUser.role === 'admin') {
    return (
      <Suspense fallback={<FullScreenLoader />}>
        <AdminDashboard onBack={() => setShowAdminPanel(false)} />
      </Suspense>
    );
  }

  const featureKey = activeTab === 'calculator' ? 'calculator' : 'ad_generator';
  const usageStats = auth.getUsageStatus(currentUser, featureKey);

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
           <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-md">
                  <Calculator size={24} />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 leading-none">E-commerce Pro</h1>
                  <p className="text-xs text-gray-500 font-medium">Calculadora & IA</p>
                </div>
              </div>

              <nav className="flex items-center p-1 bg-gray-100 rounded-lg">
                 <button onClick={() => setActiveTab('calculator')} className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${activeTab === 'calculator' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Calculadora</button>
                 <button onClick={() => setActiveTab('ad_generator')} className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${activeTab === 'ad_generator' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Criar Anúncio (IA)</button>
              </nav>

              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <div className="flex items-center gap-2 mr-2 border-r border-gray-200 pr-4">
                    {currentUser.role === 'free' && (
                        <button onClick={handleUpgrade} className="mr-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white px-3 py-1.5 rounded-full text-[11px] font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-1.5 animate-pulse">
                            <Crown size={12} fill="currentColor" /> Fazer Upgrade
                        </button>
                    )}
                    <div className="text-right">
                        <p className="text-sm font-bold text-gray-800">{currentUser.username}</p>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">
                            {currentUser.role === 'admin' ? 'Administrador' : currentUser.role === 'pro' ? 'Conta Pro' : 'Conta Free'}
                        </p>
                    </div>
                    {currentUser.role === 'admin' && <button onClick={() => setShowAdminPanel(true)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"><Shield size={18} /></button>}
                    <button onClick={handleLogout} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"><LogOut size={18} /></button>
                </div>

                {currentUser.role === 'free' ? (
                   <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider flex items-center gap-1"><Zap size={10} /> Créditos</span>
                            <span className="text-sm font-bold text-indigo-700 leading-none">{usageStats.remaining}/{usageStats.total}</span>
                        </div>
                   </div>
                ) : (
                    activeTab === 'calculator' ? (
                    <button onClick={() => setIsSavedModalOpen(true)} className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-indigo-600 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-lg border border-gray-200 transition-colors"><FolderOpen size={16} /> Meus Cálculos</button>
                    ) : (
                    <button onClick={() => setIsSavedAdsModalOpen(true)} className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-indigo-600 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-lg border border-gray-200 transition-colors"><Sparkles size={16} /> Meus Anúncios</button>
                    )
                )}
              </div>
           </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Suspense fallback={<PageLoader />}>
            {activeTab === 'ad_generator' ? (
            <div className="relative">
                {/* @ts-ignore */}
                <AdGenerator 
                    onSaveNew={handleSaveNewAd}
                    onUpdate={handleUpdateAd}
                    onCancelEdit={handleCancelEditAd}
                    loadedAd={currentLoadedAd}
                    checkLimit={checkAdLimit}
                    userRole={currentUser.role}
                    onShowToast={showToast} 
                />
            </div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in">
                <div className="lg:col-span-4 space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-bold text-gray-700">Identificação do Cálculo</label>
                        {showSaveIndicator && <span className="text-xs text-green-500 font-medium">Salvo</span>}
                    </div>
                    <div className="space-y-3">
                    <div className="flex gap-2">
                        <input value={simulationTitle} onChange={(e) => setSimulationTitle(e.target.value)} placeholder="Título da Simulação" className="flex-1 block w-full rounded-md border-gray-300 shadow-sm text-sm py-2 px-3 border" />
                        {currentUser.role !== 'free' ? (
                            <>
                                <button onClick={handleSaveNew} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-bold shadow-sm"><Save size={18} /></button>
                                {currentSimulationId && <button onClick={handleUpdateSimulation} className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-md flex items-center gap-2 text-sm font-bold shadow-sm"><RefreshCw size={18} /></button>}
                            </>
                        ) : (
                            <button onClick={handleCalculate} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md flex items-center gap-1 text-sm font-bold"><Zap size={16} fill="currentColor" /> Calcular</button>
                        )}
                    </div>
                    <div className="relative">
                        <Truck size={14} className="absolute left-3 top-3 text-gray-400"/>
                        <input value={inputs.supplier || ''} onChange={(e) => handleInputChange('supplier', e.target.value)} placeholder="Fornecedor (Opcional)" className="block w-full rounded-md border-gray-300 shadow-sm text-sm py-2 pl-9 pr-3 border" />
                    </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex p-1 bg-gray-100 rounded-lg mb-6">
                    <button onClick={() => setMode('forward')} className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all flex items-center justify-center gap-2 ${mode === 'forward' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}><DollarSign size={16} /> Definir Venda</button>
                    <button onClick={() => setMode('reverse')} className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all flex items-center justify-center gap-2 ${mode === 'reverse' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}><ShoppingCart size={16} /> Definir Custo</button>
                    </div>

                    <div className="space-y-5">
                    {mode === 'forward' ? (
                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100"><CurrencyInput label="Custo do Produto" value={inputs.costPrice} onChange={(val) => handleInputChange('costPrice', val)} placeholder="0,00" prefix="R$" className="mb-0" /></div>
                    ) : (
                        <div className="p-4 bg-purple-50 rounded-xl border border-purple-100"><CurrencyInput label="Preço de Venda Planejado" value={inputs.targetSellingPrice} onChange={(val) => handleInputChange('targetSellingPrice', val)} placeholder="0,00" prefix="R$" className="mb-0" /></div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                        <CurrencyInput label="Custo Embalagem" value={inputs.packagingCost} onChange={(val) => handleInputChange('packagingCost', val)} placeholder="0,00" />
                        <CurrencyInput label="Imposto Total" value={inputs.taxRate} onChange={(val) => handleInputChange('taxRate', val)} prefix="" suffix="%" placeholder="0" />
                    </div>
                    <div className="p-4 bg-green-50 rounded-xl border border-green-100"><CurrencyInput label="Lucro Líquido Desejado (R$)" value={inputs.desiredProfit} onChange={(val) => handleInputChange('desiredProfit', val)} placeholder="0,00" /></div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400">
                        <div className="flex items-center gap-1"><HelpCircle size={14} /> Conta {currentUser.role === 'free' ? 'Free' : 'Pro'}</div>
                        <button onClick={resetToDefaults} className="hover:text-red-500 flex items-center gap-1"><RotateCcw size={12} /> Resetar</button>
                    </div>
                </div>
                </div>

                <div className="lg:col-span-8">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
                    {platforms.map(platform => <PlatformCard key={platform.id} platform={platform} inputs={inputs} mode={mode} onUpdatePlatform={handleUpdatePlatform} isVisible={currentUser.role === 'free' ? resultsVisible : true} />)}
                </div>
                </div>
            </div>
            )}
        </Suspense>
      </main>

      {currentUser.role !== 'free' && (
        <Suspense fallback={null}>
            <SavedSimulationsModal isOpen={isSavedModalOpen} onClose={() => setIsSavedModalOpen(false)} savedSimulations={savedSimulations} onLoad={handleLoadSimulation} onDelete={handleDeleteSimulation} />
            <SavedAdsModal isOpen={isSavedAdsModalOpen} onClose={() => setIsSavedAdsModalOpen(false)} savedAds={savedAds} onLoad={handleLoadAd} onDelete={handleDeleteAd} />
        </Suspense>
      )}
    </div>
  );
}