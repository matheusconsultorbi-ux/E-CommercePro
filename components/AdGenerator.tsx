import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { AdGeneratorInput, GeneratedAdContent, SavedAd } from '../types';
import { Sparkles, Image as ImageIcon, Copy, Loader2, Camera, Save, RefreshCw, X, Edit2, Download, Lock, Send } from 'lucide-react';
import { ToastType } from './Toast';

// Fix TS error for process.env
declare const process: any;

// Helper to safely get AI client
const getAIClient = () => {
  // O vite.config.ts agora garante que process.env.API_KEY tenha o valor de VITE_API_KEY
  const apiKey = process.env.API_KEY;
  
  if (!apiKey || apiKey === "undefined") {
    throw new Error("Chave de API não encontrada. Verifique se VITE_API_KEY está configurada na Vercel.");
  }
  
  return new GoogleGenAI({ apiKey });
};

interface AdGeneratorProps {
  onSaveNew: (data: { input: AdGeneratorInput, content: GeneratedAdContent, generatedImages: string[] }) => void;
  onUpdate: (data: { input: AdGeneratorInput, content: GeneratedAdContent, generatedImages: string[] }) => void;
  onCancelEdit: () => void;
  loadedAd: SavedAd | null;
  checkLimit?: (cost?: number) => boolean; 
  userRole?: string;
  onShowToast: (message: string, type: ToastType) => void;
}

const compressImage = (base64Str: string, maxWidth = 800, quality = 0.6): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
      } else {
          resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
  });
};

export const AdGenerator: React.FC<AdGeneratorProps> = ({ onSaveNew, onUpdate, onCancelEdit, loadedAd, checkLimit, userRole, onShowToast }) => {
  const [input, setInput] = useState<AdGeneratorInput>({
    productName: '',
    description: '',
    image: null
  });
  
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState<GeneratedAdContent | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);
  const [customPrompts, setCustomPrompts] = useState<string[]>(['', '', '']);

  useEffect(() => {
    if (loadedAd) {
        setInput(loadedAd.input);
        setContent(loadedAd.content);
        setGeneratedImages(loadedAd.generatedImages);
        setCustomPrompts(['', '', '']);
    } else {
        setInput({ productName: '', description: '', image: null });
        setContent(null);
        setGeneratedImages([]);
        setCustomPrompts(['', '', '']);
    }
  }, [loadedAd]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
            const compressed = await compressImage(base64);
            setInput(prev => ({ ...prev, image: compressed }));
        } catch (error) {
            setInput(prev => ({ ...prev, image: base64 }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const IMAGE_PROMPTS = (productName: string) => [
    `FOTO 1 (CAPA DE VENDAS): Fotografia profissional de produto (${productName}) em fundo infinito branco ou cinza bem claro. Iluminação de estúdio perfeita. O produto deve estar inteiro, nítido e centralizado.`,
    `FOTO 2 (LIFESTYLE/EM USO): Fotografia de uma pessoa usando o produto (${productName}) em um contexto real e atrativo. Foco no produto. Estilo influenciador digital, luz natural.`,
    `FOTO 3 (DETALHE/CRIATIVA): Fotografia com ângulo criativo ou close-up de detalhes do produto (${productName}). Cenário minimalista. Look premium.`
  ];

  const handleError = (error: any) => {
      console.error(error);
      const msg = error?.message || error?.toString() || "";
      
      if (msg.toLowerCase().includes("billing")) {
          onShowToast("Erro: Ative o faturamento (Billing) no Google Cloud.", "error");
      } else if (msg.includes("API_KEY") || msg.toLowerCase().includes("key")) {
          onShowToast("Erro: Chave de API inválida ou não configurada.", "error");
      } else if (msg.toLowerCase().includes("quota")) {
          onShowToast("Erro: Cota da API excedida. Tente mais tarde.", "error");
      } else {
          onShowToast("Erro na geração: " + msg.substring(0, 50), "error");
      }
  };

  const generateFullCampaign = async () => {
    if (!input.productName || !input.description) {
      onShowToast("Preencha nome e descrição.", "error");
      return;
    }
    
    if (!input.image) {
      onShowToast("Faça upload de uma foto.", "error");
      return;
    }

    // Cost: 3 Credits for full campaign
    if (checkLimit && !checkLimit(3)) {
        return;
    }

    setLoading(true);
    setGeneratedImages([]);
    setContent(null);
    setCustomPrompts(['', '', '']);

    try {
      const ai = getAIClient();
      const base64Data = input.image.split(',')[1];
      let mimeType = 'image/jpeg';
      const match = input.image.match(/^data:(.*?);base64,/);
      if (match) mimeType = match[1];

      const textPromise = ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [
            { inlineData: { mimeType: mimeType, data: base64Data } },
            { text: `
                Atue como um especialista em E-commerce.
                Produto: ${input.productName}
                Descrição: ${input.description}
                Gere JSON:
                {
                    "titles": {
                    "mercadolivre": ["Titulo 1 (SEO)", "Titulo 2", "Titulo 3"],
                    "shopee": ["Titulo 1", "Titulo 2", "Titulo 3"],
                    "shein": ["Titulo 1", "Titulo 2", "Titulo 3"]
                    },
                    "description": "Descrição AIDA markdown.",
                    "technicalSpecs": { "Chave": "Valor" },
                    "keywords": ["tag1", "tag2", "tag3", "tag4", "tag5"]
                }
            ` }
        ] },
        config: {
            responseMimeType: "application/json"
        }
      });

      const prompts = IMAGE_PROMPTS(input.productName);
      const imagePromises = prompts.map(prompt => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { mimeType: mimeType, data: base64Data } },
            { text: prompt }
          ]
        }
      }));

      const [textResponse, ...imageResponses] = await Promise.all([textPromise, ...imagePromises]);

      let text = textResponse.text;
      if (text) {
        // With responseMimeType="application/json", manual cleanup is rarely needed but good for safety
        text = text.trim().replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '');
        try {
            setContent(JSON.parse(text));
        } catch (e) {
            console.error("JSON Error", text);
            onShowToast("Erro ao processar texto da IA.", "error");
        }
      }

      const newImages: string[] = [];
      for (const response of imageResponses) {
         if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData && part.inlineData.data) {
                const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
                const compressed = await compressImage(rawBase64);
                newImages.push(compressed);
              }
            }
         }
      }
      setGeneratedImages(newImages);
      onShowToast("Anúncio gerado com sucesso! (-3 Créditos)", "success");

    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const regenerateSingleImage = async (index: number) => {
    if (!input.image || !input.productName) return;
    
    // Cost: 1 Credit for single update
    if (checkLimit && !checkLimit(1)) {
        return;
    }

    setRegeneratingIndex(index);
    try {
        const ai = getAIClient();
        const base64Data = input.image.split(',')[1];
        let mimeType = 'image/jpeg';
        const match = input.image.match(/^data:(.*?);base64,/);
        if (match) mimeType = match[1];

        // Use custom prompt if available, else standard prompt variation
        const customPrompt = customPrompts[index];
        const prompts = IMAGE_PROMPTS(input.productName);
        const promptToUse = customPrompt ? customPrompt : `${prompts[index]} (Variação ${Date.now()})`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Data } },
                    { text: promptToUse }
                ]
            }
        });

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData && part.inlineData.data) {
                    const newBase64 = `data:image/png;base64,${part.inlineData.data}`;
                    const compressed = await compressImage(newBase64);
                    setGeneratedImages(prev => {
                        const updated = [...prev];
                        updated[index] = compressed;
                        return updated;
                    });
                    onShowToast("Imagem regenerada! (-1 Crédito)", "success");
                }
            }
        }
    } catch (error) {
        handleError(error);
    } finally {
        setRegeneratingIndex(null);
    }
  };

  const handleCustomPromptChange = (index: number, value: string) => {
    const newPrompts = [...customPrompts];
    newPrompts[index] = value;
    setCustomPrompts(newPrompts);
  };

  const downloadImage = (base64Str: string, index: number) => {
    const link = document.createElement('a');
    link.href = base64Str;
    link.download = `${input.productName.replace(/\s+/g, '_')}_foto_${index + 1}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveNewClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!content) return;
    onSaveNew({ input, content, generatedImages });
    setInput({ productName: '', description: '', image: null });
    setContent(null);
    setGeneratedImages([]);
    setCustomPrompts(['', '', '']);
  };

  const handleUpdateClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!content) return;
    onUpdate({ input, content, generatedImages });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in pb-12">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 relative">
        {loadedAd && (
          <div className="absolute top-0 left-0 right-0 bg-indigo-50 text-indigo-700 text-xs py-1 px-4 text-center rounded-t-xl font-bold flex items-center justify-center gap-2 border-b border-indigo-100">
             <Edit2 size={12} /> Editando Anúncio: {loadedAd.input.productName}
          </div>
        )}

        <h2 className={`text-xl font-bold text-gray-900 mb-6 flex items-center gap-2 ${loadedAd ? 'mt-4' : ''}`}>
          <Sparkles className="text-indigo-600" />
          Gerador de Anúncios com IA
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Produto</label>
              <input 
                type="text"
                value={input.productName}
                onChange={(e) => setInput({...input, productName: e.target.value})}
                placeholder="Ex: Fone de Ouvido Bluetooth Sport"
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-2.5 border px-3"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Breve Descrição / Características</label>
              <textarea 
                value={input.description}
                onChange={(e) => setInput({...input, description: e.target.value})}
                placeholder="Ex: Resistente à água, bateria de 12h, graves potentes..."
                rows={4}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Foto do Produto (Referência)</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:bg-gray-50 transition-colors relative bg-gray-50 h-full max-h-[250px]">
              <div className="space-y-1 text-center w-full h-full flex flex-col justify-center items-center">
                {input.image ? (
                   <div className="relative h-full w-full">
                      <img src={input.image} alt="Preview" className="mx-auto h-full max-h-48 object-contain rounded" />
                      <button 
                        onClick={(e) => {
                          e.preventDefault(); 
                          setInput({...input, image: null});
                        }}
                        className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 shadow hover:bg-red-600 transform translate-x-1/2 -translate-y-1/2"
                      >
                        <X size={12} />
                      </button>
                   </div>
                ) : (
                  <>
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600 justify-center">
                      <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                        <span>Upload da foto</span>
                        <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} />
                      </label>
                      <p className="pl-1">ou arraste</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-between items-center pt-4 border-t border-gray-100">
           {content ? (
             <div className="flex gap-3 items-center w-full sm:w-auto">
                 {userRole === 'free' ? (
                     <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100 font-medium">
                        <Lock size={14} /> Salvamento disponível no Plano Pro
                     </div>
                 ) : (
                    <>
                        {loadedAd ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleUpdateClick}
                                    className="inline-flex items-center px-4 py-3 border border-transparent text-sm font-bold rounded-md text-white bg-green-600 hover:bg-green-700 shadow-sm"
                                >
                                    <RefreshCw className="mr-2" size={18} /> Atualizar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveNewClick}
                                    className="inline-flex items-center px-4 py-3 border border-indigo-200 text-sm font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                                >
                                    <Copy className="mr-2" size={18} /> Cópia
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSaveNewClick}
                                className="inline-flex items-center px-6 py-3 border border-indigo-200 text-base font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100 w-full sm:w-auto justify-center"
                            >
                                <Save className="mr-2" size={20} /> Salvar Anúncio
                            </button>
                        )}
                         {(loadedAd || userRole !== 'free') && (
                            <button
                                type="button"
                                onClick={onCancelEdit}
                                className="inline-flex items-center px-3 py-3 border border-gray-200 text-sm font-medium rounded-md text-gray-500 bg-white hover:bg-gray-50"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </>
                 )}
             </div>
           ) : (
               <div></div>
           )}
           
           <div className="flex flex-wrap gap-4 ml-auto justify-end w-full sm:w-auto">
                <button 
                    onClick={generateFullCampaign}
                    disabled={loading}
                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 w-full sm:w-auto justify-center min-w-[200px]"
                >
                    {loading ? <Loader2 className="animate-spin mr-2"/> : <Sparkles className="mr-2" />}
                    {loading ? 'Criando Campanha...' : 'Gerar Anúncio'}
                </button>
           </div>
        </div>
      </div>

      {content && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom-4">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-800 mb-4">Títulos Otimizados</h3>
              <div className="space-y-4">
                {(Object.entries(content.titles) as [string, string[]][]).map(([platform, titles]) => (
                  <div key={platform}>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{platform}</h4>
                    <ul className="space-y-2">
                      {titles.map((title, idx) => (
                        <li key={idx} className="text-sm p-2 bg-gray-50 rounded border border-gray-100 flex justify-between gap-2 group">
                          <span className="line-clamp-2">{title}</span>
                          <button 
                            onClick={() => {
                                navigator.clipboard.writeText(title);
                                onShowToast("Copiado!", "success");
                            }}
                            className="text-gray-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          >
                            <Copy size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
             <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-800 mb-4">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {content.keywords.map((tag, i) => (
                  <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full border border-indigo-100">
                    #{tag}
                  </span>
                ))}
              </div>
             </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-800 mb-4">Descrição Persuasiva</h3>
              <div className="prose prose-sm prose-indigo max-w-none text-gray-600 bg-gray-50 p-4 rounded-lg border border-gray-100">
                 <pre className="whitespace-pre-wrap font-sans">{content.description}</pre>
              </div>
            </div>

            {generatedImages.length > 0 && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Camera className="text-pink-600" />
                    Fotos Geradas por IA
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {generatedImages.map((imgSrc, idx) => (
                        <div key={idx} className="flex flex-col gap-2">
                             <div className="group relative rounded-lg overflow-hidden border border-gray-200 shadow-sm aspect-square bg-gray-50">
                                <img src={imgSrc} alt={`Generated ${idx}`} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                                    <button
                                        onClick={() => regenerateSingleImage(idx)}
                                        className="bg-white p-2 rounded-full shadow hover:bg-gray-100 text-indigo-600"
                                        title="Regenerar Foto"
                                        disabled={regeneratingIndex === idx}
                                    >
                                        {regeneratingIndex === idx ? <Loader2 size={18} className="animate-spin"/> : <RefreshCw size={18}/>}
                                    </button>
                                    <button
                                        onClick={() => downloadImage(imgSrc, idx)}
                                        className="bg-white p-2 rounded-full shadow hover:bg-gray-100 text-green-600"
                                        title="Baixar Foto"
                                    >
                                        <Download size={18} />
                                    </button>
                                </div>
                            </div>
                            <div className="flex gap-1">
                                <input 
                                    type="text" 
                                    placeholder="Descreva para alterar..."
                                    value={customPrompts[idx] || ''}
                                    onChange={(e) => handleCustomPromptChange(idx, e.target.value)}
                                    className="flex-1 text-xs border border-gray-300 rounded px-2 py-1.5 focus:border-indigo-500 focus:outline-none"
                                />
                                <button
                                    onClick={() => regenerateSingleImage(idx)}
                                    disabled={regeneratingIndex === idx}
                                    className="bg-indigo-50 text-indigo-600 p-1.5 rounded border border-indigo-100 hover:bg-indigo-100"
                                    title="Regenerar com prompt"
                                >
                                    <Send size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                    </div>
                </div>
            )}
             <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                <h3 className="font-bold text-gray-800 mb-3">Ficha Técnica</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(content.technicalSpecs).map(([key, val], i) => (
                      <tr key={i} className="border-b border-gray-100 last:border-0">
                        <td className="py-2 text-gray-500 font-medium">{key}</td>
                        <td className="py-2 text-gray-900 text-right">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};