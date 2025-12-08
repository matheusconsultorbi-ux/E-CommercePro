import React, { useState } from 'react';
import { auth } from '../utils/auth';
import { User } from '../types';
import { Calculator, Lock, User as UserIcon, ArrowRight, CheckCircle, Mail, AlertCircle, ChevronLeft } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
}

type AuthView = 'login' | 'register' | 'forgot';

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [view, setView] = useState<AuthView>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Status states
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setError('');
    setSuccessMsg('');
    setLoading(false);
  };

  const handleSwitchView = (newView: AuthView) => {
    resetForm();
    setView(newView);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetForm();
    setLoading(true);

    // Simulate network delay for better UX feeling
    setTimeout(() => {
        if (view === 'forgot') {
            if (!username) {
                setError('Digite seu e-mail para recuperar a senha.');
                setLoading(false);
                return;
            }
            const result = auth.requestPasswordReset(username);
            if (result.success) {
                setSuccessMsg('Um link de redefinição foi enviado para o e-mail informado (Simulado).');
            } else {
                setError(result.error || 'Erro ao solicitar recuperação.');
            }
        } 
        else if (view === 'register') {
            if (!username || !password) {
                setError('Preencha todos os campos.');
                setLoading(false);
                return;
            }
            const result = auth.register(username, password);
            if (result.success) {
                // Auto Login Logic
                const loginResult = auth.login(username, password);
                if (loginResult.success && loginResult.user) {
                    onLoginSuccess(loginResult.user);
                } else {
                    // Fallback just in case
                    setSuccessMsg('Conta criada com sucesso! Faça login para continuar.');
                    setView('login');
                }
            } else {
                setError(result.error || 'Erro ao cadastrar.');
            }
        } 
        else {
            // Login
            if (!username || !password) {
                setError('Preencha todos os campos.');
                setLoading(false);
                return;
            }
            const result = auth.login(username, password);
            if (result.success && result.user) {
                onLoginSuccess(result.user);
            } else {
                setError(result.error || 'Erro ao entrar.');
            }
        }
        setLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Brand/Marketing (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 bg-indigo-600 relative overflow-hidden flex-col justify-between p-12 text-white">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1556742049-0cfed4f7a07d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover opacity-10 mix-blend-overlay"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-600 to-purple-800 opacity-90"></div>
        
        <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                    <Calculator size={32} className="text-white" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">E-commerce Pro</h1>
            </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
            <h2 className="text-4xl font-extrabold leading-tight">
                Domine a precificação do seu negócio digital.
            </h2>
            <p className="text-indigo-100 text-lg leading-relaxed">
                Calcule margens de lucro com precisão, crie anúncios persuasivos com IA e escale suas vendas em múltiplos marketplaces.
            </p>
        </div>

        <div className="relative z-10 text-xs text-indigo-200">
            © {new Date().getFullYear()} E-commerce Pro. Todos os direitos reservados.
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-white">
        <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            
            {/* Mobile Header (Visible only on mobile) */}
            <div className="lg:hidden text-center mb-8">
                <div className="inline-flex items-center justify-center p-3 bg-indigo-600 rounded-xl shadow-lg mb-4">
                    <Calculator size={28} className="text-white" />
                </div>
                <h1 className="text-2xl font-extrabold text-gray-900">E-commerce Pro</h1>
            </div>

            {/* Form Header */}
            <div className="text-center lg:text-left">
                <h2 className="text-3xl font-bold text-gray-900">
                    {view === 'login' && 'Bem-vindo de volta'}
                    {view === 'register' && 'Criar nova conta'}
                    {view === 'forgot' && 'Recuperar senha'}
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                    {view === 'login' && 'Entre com suas credenciais para acessar o painel.'}
                    {view === 'register' && 'Preencha os dados abaixo para começar.'}
                    {view === 'forgot' && 'Digite seu e-mail para receber instruções.'}
                </p>
            </div>

            {/* Status Messages */}
            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md flex items-start gap-3 animate-in shake">
                    <AlertCircle className="text-red-500 mt-0.5" size={18} />
                    <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
            )}

            {successMsg && (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-md flex items-start gap-3 animate-in fade-in">
                    <CheckCircle className="text-green-500 mt-0.5" size={18} />
                    <p className="text-sm text-green-700 font-medium">{successMsg}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div className="space-y-4">
                    <div>
                        <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                            E-mail
                        </label>
                        <div className="mt-1 relative rounded-md shadow-sm">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Mail className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                id="username"
                                name="username"
                                type="text" 
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
                                placeholder="seu@email.com"
                            />
                        </div>
                    </div>

                    {view !== 'forgot' && (
                        <div>
                            <div className="flex items-center justify-between">
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                    Senha
                                </label>
                                {view === 'login' && (
                                    <button 
                                        type="button"
                                        onClick={() => handleSwitchView('forgot')}
                                        className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                                    >
                                        Esqueceu a senha?
                                    </button>
                                )}
                            </div>
                            <div className="mt-1 relative rounded-md shadow-sm">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    required={view !== 'forgot'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? 'Processando...' : (
                            <>
                                {view === 'login' && 'Entrar na Conta'}
                                {view === 'register' && 'Cadastrar e Entrar'}
                                {view === 'forgot' && 'Enviar Link de Recuperação'}
                                {!loading && <ArrowRight size={18} className="ml-2" />}
                            </>
                        )}
                    </button>
                </div>
            </form>

            <div className="mt-6">
                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-500">
                            {view === 'login' ? 'Novo por aqui?' : 'Já possui conta?'}
                        </span>
                    </div>
                </div>

                <div className="mt-6 text-center">
                    {view === 'login' ? (
                        <button
                            onClick={() => handleSwitchView('register')}
                            className="font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
                        >
                            Criar uma conta gratuita
                        </button>
                    ) : (
                        <button
                            onClick={() => handleSwitchView('login')}
                            className="font-medium text-indigo-600 hover:text-indigo-500 flex items-center justify-center gap-2 w-full transition-colors"
                        >
                            <ChevronLeft size={16} /> Voltar para o Login
                        </button>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};