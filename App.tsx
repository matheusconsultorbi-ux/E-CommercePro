import React, { useState, useEffect } from 'react';
import { GlobalInputs, PlatformConfig, CalculationMode, SavedSimulation, SavedAd, AdGeneratorInput, GeneratedAdContent, User } from './types';
import { CurrencyInput } from './components/CurrencyInput';
import { PlatformCard } from './components/PlatformCard';
import { AdGenerator } from './components/AdGenerator';
import { SavedSimulationsModal } from './components/SavedSimulationsModal';
import { SavedAdsModal } from './components/SavedAdsModal';
import { LoginScreen } from './components/LoginScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { auth } from './utils/auth';
import { Calculator, HelpCircle, Package, Receipt, DollarSign, RefreshCw, ShoppingCart, Save, FolderOpen, RotateCcw, Copy, CheckCircle, Truck, Sparkles, LogOut, Shield, Zap, Clock, Crown } from 'lucide-react';

const DEFAULT_INPUTS: GlobalInputs = {
  costPrice: 50.00,
  targetSellingPrice: 100.00,
  packagingCost: 2.00,
  desiredProfit: 15.00,
  taxRate: 4.00, // Simples Nacional example
  supplier: '',
};

const DEFAULT_PLATFORMS: PlatformConfig[] = [
  {
    id: 'shopee_standard',
    name: 'Shopee (Sem Frete Grátis)',
    commissionRate: 14, // Standard commission
    fixedFee: 4.00,
    color: 'bg-orange-500',
  },
  {
    id: 'shopee_free',
    name: 'Shopee (C/ Frete Grátis)',
    commissionRate: 20, // Commission + Free Shipping Program
    fixedFee: 4.00,
    color: 'bg-orange-600',
  },
  {
    id: 'mercadolivre',
    name: 'Mercado Livre (Clássico)',
    commissionRate: 11.5,
    fixedFee: 6.00,
    color: 'bg-yellow-500',
  },
  {
    id: 'mercadolivre_premium',
    name: 'Mercado Livre (Premium)',
    commissionRate: 16.5,
    fixedFee: 6.00,
    color: 'bg-yellow-600',
  },
  {
    id: 'shein',
    name: 'Shein',
    commissionRate: 16,
    fixedFee: 6.00,
    color: 'bg-neutral-900',
  }
];

// Storage Keys
const STORAGE_KEY_INPUTS = 'calc_inputs_v1';
const STORAGE_KEY_PLATFORMS = 'calc_platforms_v2'; 
const STORAGE_KEY_MODE = 'calc_mode_v1';
const STORAGE_KEY_TITLE = 'calc_title_v1';
const STORAGE_KEY_SAVED = 'calc_saved_simulations_v1';
const STORAGE_KEY_SAVED_ADS = 'calc_saved_ads_v1';

type Tab = 'calculator' | 'ad_generator';

export default function App() {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // --- APP STATE ---
  const [activeTab, setActiveTab] = useState<Tab>('calculator');
  
  const [mode, setMode] = useState<CalculationMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_MODE);
    return (saved === 'forward' || saved === 'reverse') ? saved : 'forward';
  });

  const [simulationTitle, setSimulationTitle] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TITLE) || '';
  });
  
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

  // Results visibility state for Free users in Calculator
  const [resultsVisible, setResultsVisible] = useState(() => {
     // Default true for logic, will be overridden by role check in render or effect
     return false;
  });

  // Force re-render for usage stats updates
  const [tick, setTick] = useState(0);

  // --- INITIALIZATION ---
  useEffect(() => {
    auth.init();
    const user = auth.getCurrentUser();
    if (user) {
        setCurrentUser(user);
        // If pro/admin, results always visible
        if (user.role !== 'free') {
            setResultsVisible(true);
        }
    }
  }, []);

  // --- PERSISTENCE EFFECTS ---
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
        if (savedAds.length > 0) {
            alert("Atenção: Limite de memória do navegador atingido! Não foi possível salvar mais anúncios. Por favor, exclua alguns itens antigos.");
        }
    }
  }, [savedAds, currentUser]);

  // --- HANDLERS ---
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role !== 'free') {
        setResultsVisible(true);
    } else {
        setResultsVisible(false);
    }
  };

  const handleLogout = () => {
    auth.logout();
    setCurrentUser(null);
    setShowAdminPanel(false);
    setResultsVisible(false);
  };

  const handleInputChange = (field: keyof GlobalInputs, value: number | string) => {
    if (!currentUser) return;
    
    // For free users, changing inputs hides results until they click Calculate
    if (currentUser.role === 'free') {
        setResultsVisible(false);
    }
    
    setInputs(prev => ({ ...prev, [field]: value }));
  };
  
  // Free user calculation trigger
  const handleCalculate = () => {
    if (!currentUser) return;
    
    // Check limit
    const limit = auth.checkLimit(currentUser, 'calculator');
    if (!limit.allowed) {
        alert(limit.message);
        return;
    }
    
    // Log usage
    auth.logUsage(currentUser, 'calculator');
    setTick(t => t + 1);
    
    // Show results
    setResultsVisible(true);
  };
  
  const handleUpgrade = () => {
    alert("Para realizar o upgrade para o Plano Pro, entre em contato com o suporte: suporte@ecommercepro.com");
  };
  
  // Trigger usage log/check on interaction is handled by checkLimit blocking input
  // We need to update UI when tab changes to refresh limits view
  useEffect(() => {
    setTick(t => t + 1);
  }, [activeTab]);


  const handleUpdatePlatform = (id: string, updates: Partial<PlatformConfig>) => {
    setPlatforms(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const resetToDefaults = () => {
    if (confirm('Tem certeza? Isso irá restaurar as configurações originais e limpar o formulário.')) {
      setInputs(DEFAULT_INPUTS);
      setPlatforms(DEFAULT_PLATFORMS);
      setMode('forward');
      setSimulationTitle('');
      setCurrentSimulationId(null);
      if (currentUser?.role === 'free') setResultsVisible(false);
    }
  };

  const handleUpdateSimulation = () => {
    if (!simulationTitle.trim()) {
      alert('Por favor, digite um título para salvar a simulação.');
      return;
    }
    if (!currentSimulationId) return;

    // Pro/Admin logic remains same (unlimited)
    if (currentUser && currentUser.role === 'free') {
         alert("Funcionalidade disponível apenas para Pro/Admin.");
         return;
    }

    const newSimulation: SavedSimulation = {
      id: currentSimulationId,
      title: simulationTitle,
      date: Date.now(),
      mode,
      inputs: { ...inputs },
      platforms: JSON.parse(JSON.stringify(platforms))
    };

    setSavedSimulations(prev => prev.map(s => s.id === currentSimulationId ? newSimulation : s));
    alert('Simulação atualizada com sucesso!');
  };

  const handleSaveNew = () => {
    if (!simulationTitle.trim()) {
      alert('Por favor, digite um título para salvar a simulação.');
      return;
    }
    
    if (currentUser && currentUser.role === 'free') {
         alert("Funcionalidade disponível apenas para Pro/Admin.");
         return;
    }

    const newSimulation: SavedSimulation = {
      id: Date.now().toString(),
      title: simulationTitle,
      date: Date.now(),
      mode,
      inputs: { ...inputs },
      platforms: JSON.parse(JSON.stringify(platforms))
    };

    setSavedSimulations(prev => [newSimulation, ...prev]);
    setCurrentSimulationId(null); 
    
    alert('Nova simulação salva com sucesso!');
  };

  const handleLoadSimulation = (sim: SavedSimulation) => {
    setInputs(sim.inputs);
    setPlatforms(sim.platforms);
    setMode(sim.mode);
    setSimulationTitle(sim.title);
    setCurrentSimulationId(sim.id);
    setResultsVisible(true); // Always show results when loading
  };

  const handleDeleteSimulation = (id: string) => {
    setSavedSimulations(prev => prev.filter(s => s.id !== id));
    if (currentSimulationId === id) {
        setCurrentSimulationId(null);
        setSimulationTitle('');
    }
  };

  // --- AD HANDLERS ---
  const handleSaveNewAd = (adData: { input: AdGeneratorInput, content: GeneratedAdContent, generatedImages: string[] }) => {
    try {
        const newAd: SavedAd = {
            id: Date.now().toString(),
            date: Date.now(),
            input: adData.input,
            content: adData.content,
            generatedImages: adData.generatedImages
        };
        setSavedAds(prev => [newAd, ...prev]);
        setCurrentLoadedAd(null); 
        alert('Anúncio salvo com sucesso!');
    } catch (e) {
        console.error("Error updating saved ads state", e);
        alert("Erro ao processar salvamento.");
    }
  };

  const handleUpdateAd = (adData: { input: AdGeneratorInput, content: GeneratedAdContent, generatedImages: string[] }) => {
    if (!currentLoadedAd) return;
    try {
        const updatedAd: SavedAd = {
            ...currentLoadedAd,
            date: Date.now(),
            input: adData.input,
            content: adData.content,
            generatedImages: adData.generatedImages
        };
        setSavedAds(prev => prev.map(ad => ad.id === updatedAd.id ? updatedAd : ad));
        setCurrentLoadedAd(updatedAd);
        alert('Anúncio atualizado com sucesso!');
    } catch (e) {
        console.error("Error updating saved ads state", e);
        alert("Erro ao atualizar.");
    }
  };
  
  const handleCancelEditAd = () => {
    setCurrentLoadedAd(null);
  };

  const handleLoadAd = (ad: SavedAd) => {
    setCurrentLoadedAd(ad);
  };

  const handleDeleteAd = (id: string) => {
    setSavedAds(prev => prev.filter(a => a.id !== id));
    if (currentLoadedAd && currentLoadedAd.id === id) {
        setCurrentLoadedAd(null);
    }
  };

  // Check limits wrapper for Ad Generator
  const checkAdLimit = (): boolean => {
    if (!currentUser) return false;
    const limit = auth.checkLimit(currentUser, 'ad_generator');
    if (!limit.allowed) {
        alert(limit.message);
        return false;
    }
    // Log usage immediately when generation starts
    auth.logUsage(currentUser, 'ad_generator');
    setTick(t => t + 1); // Refresh UI
    return true;
  };

  // RENDER LOGIN SCREEN
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // RENDER ADMIN DASHBOARD
  if (showAdminPanel && currentUser.role === 'admin') {
    return <AdminDashboard onBack={() => setShowAdminPanel(false)} />;
  }

  // Get current usage stats for UI
  const featureKey = activeTab === 'calculator' ? 'calculator' : 'ad_generator';
  const usageStats = auth.getUsageStatus(currentUser, featureKey);

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
           <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-indigo-200 shadow-md">
                  <Calculator size={24} />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 leading-none tracking-tight">E-commerce Pro</h1>
                  <p className="text-xs text-gray-500 font-medium">Calculadora & Inteligência Artificial</p>
                </div>
              </div>

              {/* Main Navigation */}
              <nav className="flex items-center p-1 bg-gray-100 rounded-lg">
                 <button
                   onClick={() => setActiveTab('calculator')}
                   className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${activeTab === 'calculator' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                 >
                   Calculadora
                 </button>
                 <button
                   onClick={() => setActiveTab('ad_generator')}
                   className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${activeTab === 'ad_generator' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                 >
                   Criar Anúncio (IA)
                 </button>
              </nav>

              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                {/* User Info / Logout */}
                <div className="flex items-center gap-2 mr-2 border-r border-gray-200 pr-4">
                    {currentUser.role === 'free' && (
                        <button 
                            onClick={handleUpgrade}
                            className="mr-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white px-3 py-1.5 rounded-full text-[11px] font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-1.5 animate-pulse"
                        >
                            <Crown size={12} fill="currentColor" />
                            Fazer Upgrade
                        </button>
                    )}
                    <div className="text-right">
                        <p className="text-sm font-bold text-gray-800">{currentUser.username}</p>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">
                            {currentUser.role === 'admin' ? 'Administrador' : currentUser.role === 'pro' ? 'Conta Pro' : 'Conta Free'}
                        </p>
                    </div>
                    {currentUser.role === 'admin' && (
                        <button 
                            onClick={() => setShowAdminPanel(true)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"
                            title="Painel Admin"
                        >
                            <Shield size={18} />
                        </button>
                    )}
                    <button 
                        onClick={handleLogout}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                        title="Sair"
                    >
                        <LogOut size={18} />
                    </button>
                </div>

                {/* Conditional Rendering: History for Pro/Admin, Credits for Free */}
                {currentUser.role === 'free' ? (
                   <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider flex items-center gap-1">
                                <Zap size={10} /> Créditos
                            </span>
                            <span className="text-sm font-bold text-indigo-700 leading-none">
                                {usageStats.remaining}/{usageStats.total}
                            </span>
                        </div>
                        {usageStats.nextReset && (
                             <div className="h-6 w-px bg-indigo-200 mx-1"></div>
                        )}
                        {usageStats.nextReset && (
                             <div className="flex flex-col">
                                <span className="text-[10px] text-gray-500 font-medium flex items-center gap-1">
                                    <Clock size={10} /> Renovação
                                </span>
                                <span className="text-xs font-bold text-gray-700 leading-none">
                                    {usageStats.nextReset.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})}
                                </span>
                            </div>
                        )}
                   </div>
                ) : (
                    /* History Buttons for Pro/Admin */
                    activeTab === 'calculator' ? (
                    <button 
                        onClick={() => setIsSavedModalOpen(true)}
                        className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-indigo-600 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-lg border border-gray-200 transition-colors"
                    >
                        <FolderOpen size={16} /> Meus Cálculos
                    </button>
                    ) : (
                    <button 
                        onClick={() => setIsSavedAdsModalOpen(true)}
                        className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-indigo-600 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-lg border border-gray-200 transition-colors"
                    >
                        <Sparkles size={16} /> Meus Anúncios
                    </button>
                    )
                )}
              </div>
           </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {activeTab === 'ad_generator' ? (
           <div className="relative">
             {/* Wrap AdGenerator to inject limit checking */}
             <AdGeneratorWrapper 
                onSaveNew={handleSaveNewAd}
                onUpdate={handleUpdateAd}
                onCancelEdit={handleCancelEditAd}
                loadedAd={currentLoadedAd}
                checkLimit={checkAdLimit}
                userRole={currentUser.role}
             />
           </div>
        ) : (
          /* Calculator Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in">
            {/* Left Column: Inputs */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Title & Save Section */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="flex justify-between items-center mb-2">
                   <label className="text-sm font-bold text-gray-700">Identificação do Cálculo</label>
                   {showSaveIndicator && <span className="text-xs text-green-500 font-medium animate-pulse">Salvo no navegador</span>}
                </div>
                
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={simulationTitle}
                      onChange={(e) => setSimulationTitle(e.target.value)}
                      placeholder="Título da Simulação"
                      className="flex-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2 px-3 border"
                    />
                    
                    {currentUser.role !== 'free' ? (
                        <>
                            <button 
                            onClick={handleSaveNew}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-bold transition-colors shadow-sm"
                            title="Salvar Simulação"
                            >
                            <Save size={18} />
                            </button>

                            {currentSimulationId && (
                            <button 
                                onClick={handleUpdateSimulation}
                                className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-md flex items-center gap-2 text-sm font-bold transition-colors shadow-sm"
                                title="Atualizar"
                            >
                                <RefreshCw size={18} />
                            </button>
                            )}
                        </>
                    ) : (
                         <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center">
                            <button
                                onClick={handleCalculate}
                                className="px-3 py-2 text-sm font-bold flex items-center gap-1"
                                title="Calcular agora"
                            >
                                <Zap size={16} fill="currentColor" /> Calcular
                            </button>
                         </div>
                    )}
                  </div>

                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                      <Truck size={14} />
                    </div>
                    <input 
                      type="text" 
                      value={inputs.supplier || ''}
                      onChange={(e) => handleInputChange('supplier', e.target.value)}
                      placeholder="Fornecedor (Opcional)"
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2 pl-9 pr-3 border text-gray-600"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex p-1 bg-gray-100 rounded-lg mb-6">
                  <button
                    onClick={() => setMode('forward')}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                      mode === 'forward' 
                        ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-black/5' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <DollarSign size={16} />
                    Definir Venda
                  </button>
                  <button
                    onClick={() => setMode('reverse')}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                      mode === 'reverse' 
                        ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-black/5' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ShoppingCart size={16} />
                    Definir Custo
                  </button>
                </div>

                <div className="space-y-5">
                  {mode === 'forward' ? (
                    <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 transition-all">
                      <CurrencyInput
                        label="Custo do Produto"
                        value={inputs.costPrice}
                        onChange={(val) => handleInputChange('costPrice', val)}
                        placeholder="0,00"
                        prefix="R$"
                        className="mb-0"
                      />
                    </div>
                  ) : (
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 transition-all">
                      <CurrencyInput
                        label="Preço de Venda Planejado"
                        value={inputs.targetSellingPrice}
                        onChange={(val) => handleInputChange('targetSellingPrice', val)}
                        placeholder="0,00"
                        prefix="R$"
                        className="mb-0"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <CurrencyInput
                      label="Custo Embalagem"
                      value={inputs.packagingCost}
                      onChange={(val) => handleInputChange('packagingCost', val)}
                      placeholder="0,00"
                    />
                    <CurrencyInput
                      label="Imposto Total"
                      value={inputs.taxRate}
                      onChange={(val) => handleInputChange('taxRate', val)}
                      prefix=""
                      suffix="%"
                      placeholder="0"
                    />
                  </div>

                  <div className="p-4 bg-green-50 rounded-xl border border-green-100 relative overflow-hidden">
                    <CurrencyInput
                      label="Lucro Líquido Desejado (R$)"
                      value={inputs.desiredProfit}
                      onChange={(val) => handleInputChange('desiredProfit', val)}
                      placeholder="0,00"
                      className="relative z-10"
                    />
                  </div>
                </div>

                 <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
                   <div className="flex items-start gap-2 text-xs text-gray-400 max-w-[70%]">
                      <HelpCircle size={14} className="mt-0.5 shrink-0" />
                      <p>Conta {currentUser.role === 'free' ? 'Free (Limites Ativos)' : 'Pro (Ilimitado)'}</p>
                   </div>
                   <button onClick={resetToDefaults} className="text-xs text-gray-400 hover:text-red-500 hover:underline flex items-center gap-1">
                      <RotateCcw size={12} /> Resetar
                   </button>
                </div>
              </div>
            </div>

            {/* Right Column: Results */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
                {platforms.map(platform => (
                  <PlatformCard 
                    key={platform.id} 
                    platform={platform} 
                    inputs={inputs}
                    mode={mode}
                    onUpdatePlatform={handleUpdatePlatform}
                    isVisible={currentUser.role === 'free' ? resultsVisible : true}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals - Only rendered if user has access (Pro/Admin) or logic allows */}
      {currentUser.role !== 'free' && (
        <>
            <SavedSimulationsModal 
                isOpen={isSavedModalOpen}
                onClose={() => setIsSavedModalOpen(false)}
                savedSimulations={savedSimulations}
                onLoad={handleLoadSimulation}
                onDelete={handleDeleteSimulation}
            />
            <SavedAdsModal 
                isOpen={isSavedAdsModalOpen}
                onClose={() => setIsSavedAdsModalOpen(false)}
                savedAds={savedAds}
                onLoad={handleLoadAd}
                onDelete={handleDeleteAd}
            />
        </>
      )}
    </div>
  );
}

// Wrapper component to hijack the Generate button for limit checking
const AdGeneratorWrapper: React.FC<any> = ({ checkLimit, userRole, ...props }) => {
    return <AdGenerator {...props} checkLimit={checkLimit} userRole={userRole} />;
}