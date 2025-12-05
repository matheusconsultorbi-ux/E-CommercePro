import React, { useState } from 'react';
import { SavedSimulation, GlobalInputs, PlatformConfig } from '../types';
import { X, Trash2, Clock, Edit2, Package, DollarSign, TrendingUp, Truck, Percent } from 'lucide-react';

interface SavedSimulationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedSimulations: SavedSimulation[];
  onLoad: (sim: SavedSimulation) => void;
  onDelete: (id: string) => void;
}

export const SavedSimulationsModal: React.FC<SavedSimulationsModalProps> = ({
  isOpen,
  onClose,
  savedSimulations,
  onLoad,
  onDelete
}) => {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  // Helper to calculate selling price on the fly for the preview (Forward Mode)
  const getSellingPrice = (inputs: GlobalInputs, platforms: PlatformConfig[], platformId: string) => {
    const platform = platforms.find(p => p.id === platformId);
    if (!platform) return null;

    // Logic matching PlatformCard component
    const totalRate = (inputs.taxRate + platform.commissionRate) / 100;
    
    // Safety check for math
    if (totalRate >= 1) return 0;

    const numerator = inputs.costPrice + inputs.packagingCost + inputs.desiredProfit + platform.fixedFee;
    const denominator = 1 - totalRate;
    return numerator / denominator;
  };

  // Helper to calculate max cost on the fly for the preview (Reverse Mode)
  const getMaxCost = (inputs: GlobalInputs, platforms: PlatformConfig[], platformId: string) => {
    const platform = platforms.find(p => p.id === platformId);
    if (!platform) return null;

    const sellingPrice = inputs.targetSellingPrice;
    const commissionAmount = sellingPrice * (platform.commissionRate / 100);
    const taxAmount = sellingPrice * (inputs.taxRate / 100);
    
    const netRevenue = sellingPrice - commissionAmount - taxAmount - platform.fixedFee;
    const maxCost = netRevenue - inputs.packagingCost - inputs.desiredProfit;
    
    return maxCost; // Can be negative if not feasible
  };

  const PREVIEW_PLATFORMS = [
    { id: 'shopee_free', label: 'Shopee c/ Frete' },
    { id: 'mercadolivre_premium', label: 'Mercado Livre Premium' },
    { id: 'shein', label: 'Shein' }
  ];

  const handleConfirmDelete = () => {
    if (deletingId) {
        onDelete(deletingId);
        setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] min-h-[400px]">
        
        {/* Deletion Confirmation Overlay - Card Style */}
        {deletingId && (
            <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 p-6 w-full max-w-sm text-center transform scale-100 animate-in zoom-in-95 duration-200">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-50 mb-4">
                        <Trash2 className="h-6 w-6 text-red-500" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Tem certeza?</h3>
                    <p className="text-sm text-gray-500 mb-6">
                        Você está prestes a excluir esta simulação permanentemente.
                    </p>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDeletingId(null);
                            }}
                            className="flex-1 justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleConfirmDelete();
                            }}
                            className="flex-1 justify-center rounded-xl border border-transparent bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600 transition-colors shadow-sm shadow-red-200"
                        >
                            Sim, excluir
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h3 className="font-bold text-gray-800 text-lg">Meus Cálculos Salvos</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto p-4 space-y-3 flex-1">
          {savedSimulations.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p>Nenhuma simulação salva ainda.</p>
            </div>
          ) : (
            savedSimulations.map((sim) => (
              <div 
                key={sim.id}
                className="group p-4 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all bg-white shadow-sm"
              >
                <div className="flex justify-between items-start">
                    <div 
                    className="flex-1 cursor-pointer min-w-0" 
                    onClick={() => { onLoad(sim); onClose(); }}
                    >
                        <p className="font-bold text-gray-800 text-base truncate">{sim.title}</p>
                        {sim.inputs.supplier && (
                          <div className="flex items-center gap-1.5 text-xs text-indigo-600 mt-0.5 mb-1.5 font-medium">
                            <Truck size={10} />
                            <span className="truncate">{sim.inputs.supplier}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-3 mt-1 mb-3">
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock size={12} /> {formatDate(sim.date)}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${sim.mode === 'forward' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                {sim.mode === 'forward' ? 'Definir Venda' : 'Definir Custo'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1 pl-2 shrink-0">
                        <button 
                            type="button"
                            onClick={() => { onLoad(sim); onClose(); }}
                            className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors relative z-10"
                            title="Editar / Carregar"
                        >
                            <Edit2 size={16} />
                        </button>
                        <button 
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDeletingId(sim.id);
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors relative z-10"
                            title="Excluir"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>

                {/* Financial Summary */}
                <div className="mt-1 pt-3 border-t border-gray-100 grid grid-cols-12 gap-2">
                    
                    {/* COL 1: Selling Price (Venda) */}
                    {/* Forward: Result (List) -> Order 3. Reverse: Input (Single) -> Order 1 */}
                    <div className={`flex flex-col min-w-0 
                      ${sim.mode === 'forward' 
                        ? 'col-span-7 order-3 border-l border-gray-100 pl-2' 
                        : 'col-span-3 order-1'}
                    `}>
                        <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-1 whitespace-nowrap">
                            <DollarSign size={10} /> {sim.mode === 'reverse' ? 'Venda (Meta)' : 'Venda Sugerida'}
                        </span>
                        
                        {sim.mode === 'reverse' ? (
                             // Reverse Mode: Simple Target Price (Input)
                             <span className="text-sm font-bold text-gray-900 truncate">
                                {formatCurrency(sim.inputs.targetSellingPrice)}
                             </span>
                        ) : (
                            // Forward Mode: Dynamic Price List (Result)
                            <div className="space-y-1">
                                {PREVIEW_PLATFORMS.map(p => {
                                    const price = getSellingPrice(sim.inputs, sim.platforms, p.id);
                                    if (price === null) return null;
                                    return (
                                        <div key={p.id} className="flex justify-between items-center text-[11px] leading-tight gap-1">
                                            <span className="text-gray-500 truncate min-w-0" title={p.label}>{p.label}</span>
                                            <span className="font-bold text-indigo-600 whitespace-nowrap">{formatCurrency(price)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* COL 2: Profit (Lucro) & Tax (Imposto) */}
                    {/* Always Middle -> Order 2 */}
                    <div className="flex flex-col border-l border-gray-100 pl-2 col-span-2 min-w-0 order-2">
                        {/* Profit */}
                        <div className="mb-2">
                             <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-0.5 whitespace-nowrap">
                                <TrendingUp size={10} /> Lucro
                            </span>
                            <span className="text-sm font-bold text-green-600 truncate block">
                                {formatCurrency(sim.inputs.desiredProfit)}
                            </span>
                        </div>
                        
                        {/* Tax */}
                        <div>
                             <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-0.5 whitespace-nowrap">
                                <Percent size={10} /> Imp.
                            </span>
                            <span className="text-xs font-bold text-orange-600 truncate block">
                                {sim.mode === 'reverse' 
                                    ? formatCurrency(sim.inputs.targetSellingPrice * (sim.inputs.taxRate / 100))
                                    : `${sim.inputs.taxRate}%`
                                }
                            </span>
                        </div>
                    </div>

                    {/* COL 3: Cost (Custo) */}
                    {/* Forward: Input (Single) -> Order 1. Reverse: Result (List) -> Order 3 */}
                    <div className={`flex flex-col min-w-0 
                       ${sim.mode === 'forward' 
                         ? 'col-span-3 order-1' 
                         : 'col-span-7 order-3 border-l border-gray-100 pl-2'}
                    `}>
                        <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-1 whitespace-nowrap">
                            <Package size={10} /> {sim.mode === 'reverse' ? 'Custo Máximo' : 'Custo Produto'}
                        </span>
                        
                        {sim.mode === 'reverse' ? (
                             // Reverse Mode: Dynamic Cost Breakdown (Result)
                             <div className="space-y-1">
                                {PREVIEW_PLATFORMS.map(p => {
                                    const maxCost = getMaxCost(sim.inputs, sim.platforms, p.id);
                                    if (maxCost === null) return null;
                                    const isNegative = maxCost <= 0;
                                    return (
                                        <div key={p.id} className="flex justify-between items-center text-[11px] leading-tight gap-1">
                                            <span className="text-gray-500 truncate min-w-0" title={p.label}>{p.label}</span>
                                            <span className={`font-bold whitespace-nowrap ${isNegative ? 'text-red-500' : 'text-indigo-600'}`}>
                                                {formatCurrency(maxCost)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            // Forward Mode: Simple Product Cost (Input)
                            <span className="text-sm font-bold text-gray-700 truncate" title="Custo do Produto (Fornecedor)">
                                {formatCurrency(sim.inputs.costPrice)}
                            </span>
                        )}
                    </div>

                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};