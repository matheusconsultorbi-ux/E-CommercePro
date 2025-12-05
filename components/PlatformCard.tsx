import React from 'react';
import { PlatformConfig, GlobalInputs, CalculationResult, CalculationMode } from '../types';
import { Settings, AlertCircle, ShoppingBag, Truck, DollarSign, Percent, Package, Lock } from 'lucide-react';

interface PlatformCardProps {
  platform: PlatformConfig;
  inputs: GlobalInputs;
  mode: CalculationMode;
  onUpdatePlatform: (id: string, updates: Partial<PlatformConfig>) => void;
  isVisible?: boolean;
}

export const PlatformCard: React.FC<PlatformCardProps> = ({ platform, inputs, mode, onUpdatePlatform, isVisible = true }) => {
  const [isEditing, setIsEditing] = React.useState(false);

  const calculateValues = (): CalculationResult => {
    if (mode === 'forward') {
      // Forward: Cost -> Selling Price
      const totalRate = (inputs.taxRate + platform.commissionRate) / 100;
      
      if (totalRate >= 1) {
        return {
          mainValue: 0,
          totalDeductions: 0,
          commissionAmount: 0,
          taxAmount: 0,
          grossProfit: 0,
          isFeasible: false
        };
      }

      const numerator = inputs.costPrice + inputs.packagingCost + inputs.desiredProfit + platform.fixedFee;
      const denominator = 1 - totalRate;
      const sellingPrice = numerator / denominator;

      const commissionAmount = sellingPrice * (platform.commissionRate / 100);
      const taxAmount = sellingPrice * (inputs.taxRate / 100);
      const totalDeductions = commissionAmount + taxAmount + platform.fixedFee + inputs.costPrice + inputs.packagingCost;
      const grossProfit = sellingPrice - totalDeductions;

      return {
        mainValue: sellingPrice,
        totalDeductions,
        commissionAmount,
        taxAmount,
        grossProfit,
        isFeasible: true
      };
    } else {
      // Reverse: Selling Price -> Max Cost
      // Revenue = Price - (Price * Tax) - (Price * Comm) - FixedFee
      // MaxCost = Revenue - Packaging - Profit
      
      const sellingPrice = inputs.targetSellingPrice;
      const commissionAmount = sellingPrice * (platform.commissionRate / 100);
      const taxAmount = sellingPrice * (inputs.taxRate / 100);
      
      const netRevenue = sellingPrice - commissionAmount - taxAmount - platform.fixedFee;
      const maxCost = netRevenue - inputs.packagingCost - inputs.desiredProfit;

      const isFeasible = maxCost > 0;

      return {
        mainValue: maxCost,
        totalDeductions: 0, // Not really used in the same way for reverse
        commissionAmount,
        taxAmount,
        grossProfit: inputs.desiredProfit,
        isFeasible
      };
    }
  };

  const result = calculateValues();

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className={`bg-white rounded-xl shadow-lg border overflow-hidden flex flex-col transition-all ${mode === 'reverse' ? 'border-indigo-100' : 'border-gray-100'}`}>
      {/* Header */}
      <div className={`p-4 border-b border-gray-100 flex justify-between items-center ${platform.color} bg-opacity-10`}>
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${platform.color} text-white`}>
            <ShoppingBag size={18} />
          </div>
          <h3 className="font-bold text-gray-800">{platform.name}</h3>
        </div>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <Settings size={18} />
        </button>
      </div>

      {/* Editing Mode */}
      {isEditing && (
        <div className="p-4 bg-gray-50 border-b border-gray-200 grid grid-cols-2 gap-3 text-sm animate-in fade-in slide-in-from-top-2">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Comissão (%)</label>
            <input 
              type="number" 
              value={platform.commissionRate}
              onChange={(e) => onUpdatePlatform(platform.id, { commissionRate: parseFloat(e.target.value) || 0 })}
              className="w-full p-2 border rounded text-right"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Taxa Fixa (R$)</label>
            <input 
              type="number" 
              value={platform.fixedFee}
              onChange={(e) => onUpdatePlatform(platform.id, { fixedFee: parseFloat(e.target.value) || 0 })}
              className="w-full p-2 border rounded text-right"
            />
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        {!isVisible ? (
           <div className="flex flex-col items-center justify-center h-full text-center py-12 space-y-3 opacity-50">
                <div className="p-3 bg-gray-100 rounded-full">
                    <Lock size={24} className="text-gray-400" />
                </div>
                <div>
                    <p className="font-bold text-gray-600">Aguardando Cálculo</p>
                    <p className="text-xs text-gray-400">Clique em "Calcular" para ver os resultados</p>
                </div>
           </div>
        ) : !result.isFeasible ? (
          <div className="flex flex-col items-center justify-center h-full text-red-500 text-center py-8">
            <AlertCircle size={48} className="mb-2" />
            <p className="font-medium">
              {mode === 'forward' ? 'Impossível Calcular' : 'Prejuízo Certo'}
            </p>
            <p className="text-xs text-gray-500">
              {mode === 'forward' 
                ? 'A soma das taxas ultrapassa 100%.' 
                : 'As taxas e lucro superam o preço de venda.'}
            </p>
             {mode === 'reverse' && (
                <p className="text-xl font-bold mt-2 text-red-600">{formatCurrency(result.mainValue)}</p>
             )}
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <p className="text-sm text-gray-500 uppercase tracking-wide font-medium mb-1">
                {mode === 'forward' ? 'Preço de Venda Sugerido' : 'Custo Máximo do Produto'}
              </p>
              <div className={`text-4xl font-extrabold tracking-tight ${mode === 'forward' ? 'text-gray-900' : 'text-indigo-600'}`}>
                {formatCurrency(result.mainValue)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-2">
              {/* Show items differently based on mode logic */}
              
              {mode === 'reverse' && (
                 <div className="col-span-2 flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-500 flex items-center gap-1 font-medium"><DollarSign size={14}/> Preço de Venda</span>
                    <span className="font-bold text-gray-900">{formatCurrency(inputs.targetSellingPrice)}</span>
                 </div>
              )}

              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500 flex items-center gap-1"><Percent size={14}/> Plataforma</span>
                <span className="font-semibold text-red-600">{formatCurrency(result.commissionAmount + platform.fixedFee)}</span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500 flex items-center gap-1"><Truck size={14}/> Impostos</span>
                <span className="font-semibold text-orange-600">{formatCurrency(result.taxAmount)}</span>
              </div>
              
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                   <span className="text-gray-500 flex items-center gap-1"><Package size={14}/> Embalagem</span>
                   <span className="font-semibold text-gray-700">{formatCurrency(inputs.packagingCost)}</span>
              </div>

              {mode === 'forward' && (
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-500 flex items-center gap-1"><ShoppingBag size={14}/> Custo Produto</span>
                  <span className="font-semibold text-gray-700">{formatCurrency(inputs.costPrice)}</span>
                </div>
              )}

              <div className="flex items-center justify-between border-b border-gray-100 pb-2 bg-green-50 rounded px-1 -mx-1">
                <span className="text-green-700 flex items-center gap-1 font-medium"><DollarSign size={14}/> Lucro</span>
                <span className="font-bold text-green-700">{formatCurrency(inputs.desiredProfit)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};