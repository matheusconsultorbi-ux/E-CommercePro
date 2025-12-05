import React, { useState, useEffect } from 'react';
import { auth } from '../utils/auth';
import { User } from '../types';
import { Check, X, Users, RefreshCw, AlertTriangle } from 'lucide-react';

interface AdminDashboardProps {
  onBack: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBack }) => {
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [actionData, setActionData] = useState<{ type: 'approve' | 'reject', username: string } | null>(null);

  const loadUsers = () => {
    setPendingUsers(auth.getPendingUsers());
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleConfirmAction = () => {
    if (!actionData) return;

    if (actionData.type === 'approve') {
        auth.approveUser(actionData.username);
    } else {
        auth.rejectUser(actionData.username);
    }
    
    setActionData(null);
    loadUsers();
  };

  return (
    <div className="max-w-4xl mx-auto p-6 animate-in fade-in relative min-h-[500px]">
        
        {/* Confirmação Overlay */}
        {actionData && (
            <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-[2px] flex items-center justify-center p-4 rounded-xl animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 p-6 w-full max-w-sm text-center transform scale-100 animate-in zoom-in-95 duration-200">
                    <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${actionData.type === 'approve' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        {actionData.type === 'approve' ? <Check size={24} /> : <X size={24} />}
                    </div>
                    
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {actionData.type === 'approve' ? 'Aprovar Usuário?' : 'Rejeitar Usuário?'}
                    </h3>
                    
                    <p className="text-sm text-gray-500 mb-6">
                        {actionData.type === 'approve' 
                            ? `O usuário "${actionData.username}" terá acesso às funcionalidades do plano Free.` 
                            : `O cadastro de "${actionData.username}" será removido permanentemente.`}
                    </p>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={() => setActionData(null)}
                            className="flex-1 justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmAction}
                            className={`flex-1 justify-center rounded-xl border border-transparent px-4 py-2.5 text-sm font-semibold text-white transition-colors shadow-sm ${
                                actionData.type === 'approve' 
                                ? 'bg-green-600 hover:bg-green-700 shadow-green-200' 
                                : 'bg-red-600 hover:bg-red-700 shadow-red-200'
                            }`}
                        >
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        )}

        <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Users className="text-indigo-600" /> Painel do Administrador
            </h2>
            <button onClick={onBack} className="text-gray-600 hover:text-gray-900 font-medium">
                Voltar ao App
            </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-gray-800">Usuários Pendentes de Aprovação</h3>
                <button onClick={loadUsers} className="text-gray-500 hover:text-indigo-600">
                    <RefreshCw size={18} />
                </button>
            </div>
            
            {pendingUsers.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                    <Check className="mx-auto h-12 w-12 text-green-200 mb-3" />
                    <p>Tudo limpo! Não há usuários aguardando aprovação.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuário</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {pendingUsers.map((user) => (
                                <tr key={user.username}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {user.username}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex justify-end gap-2">
                                            <button 
                                                onClick={() => setActionData({ type: 'approve', username: user.username })}
                                                className="text-green-600 hover:text-green-900 bg-green-50 hover:bg-green-100 p-2 rounded-lg transition-colors"
                                                title="Aprovar"
                                            >
                                                <Check size={18} />
                                            </button>
                                            <button 
                                                onClick={() => setActionData({ type: 'reject', username: user.username })}
                                                className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                                                title="Rejeitar"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    </div>
  );
};