import React, { useState } from 'react';
import { SavedAd } from '../types';
import { X, Trash2, Clock, Edit2, Sparkles, Image as ImageIcon } from 'lucide-react';

interface SavedAdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedAds: SavedAd[];
  onLoad: (ad: SavedAd) => void;
  onDelete: (id: string) => void;
}

export const SavedAdsModal: React.FC<SavedAdsModalProps> = ({
  isOpen,
  onClose,
  savedAds,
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
                        Você está prestes a excluir este anúncio permanentemente.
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
          <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
            <Sparkles size={18} className="text-indigo-600"/> Meus Anúncios Salvos
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto p-4 space-y-3 flex-1">
          {savedAds.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Sparkles size={48} className="mx-auto mb-3 opacity-20" />
              <p>Nenhum anúncio salvo ainda.</p>
              <p className="text-xs mt-1">Gere um anúncio e clique em salvar.</p>
            </div>
          ) : (
            savedAds.map((ad) => (
              <div 
                key={ad.id}
                className="group p-4 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all bg-white shadow-sm flex gap-4"
              >
                {/* Thumbnail if available */}
                <div className="w-16 h-16 shrink-0 bg-gray-100 rounded-lg overflow-hidden border border-gray-100 flex items-center justify-center">
                    {ad.input.image ? (
                        <img src={ad.input.image} alt="Product" className="w-full h-full object-cover" />
                    ) : (
                        <ImageIcon size={24} className="text-gray-300" />
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                        <div 
                        className="flex-1 cursor-pointer min-w-0 pr-2" 
                        onClick={() => { onLoad(ad); onClose(); }}
                        >
                            <p className="font-bold text-gray-800 text-base truncate" title={ad.input.productName}>
                                {ad.input.productName}
                            </p>
                            <div className="flex items-center gap-3 mt-1 mb-1">
                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                <Clock size={12} /> {formatDate(ad.date)}
                                </span>
                            </div>
                            <div className="flex gap-2 mt-2">
                                <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded border border-gray-200">
                                    {Object.keys(ad.content.titles).length} Plataformas
                                </span>
                                {ad.generatedImages.length > 0 && (
                                    <span className="text-[10px] bg-pink-50 text-pink-600 px-2 py-0.5 rounded border border-pink-100 flex items-center gap-1">
                                        <ImageIcon size={10} /> {ad.generatedImages.length} Fotos IA
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1 shrink-0">
                            <button 
                                type="button"
                                onClick={() => { onLoad(ad); onClose(); }}
                                className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors relative z-10"
                                title="Carregar Anúncio"
                            >
                                <Edit2 size={16} />
                            </button>
                            <button 
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setDeletingId(ad.id);
                                }}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors relative z-10"
                                title="Excluir"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}