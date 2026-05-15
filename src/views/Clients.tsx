import React, { useState } from 'react';
import { useStore, Client } from '../store';
import { bairros } from '../constants';
import { Search, Plus, MapPin, Phone, Building2, UserCircle2, ChevronRight, X, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { differenceInDays, parseISO } from 'date-fns';

export function Clients() {
  const { clients, addClient, updateClient, deleteClient, visits, orders } = useStore();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const today = new Date();

  // Function to check if a client was attended in the last 15 days
  const wasAttendedRecently = (clientId: string) => {
    const clientVisits = visits.filter(v => v.clientId === clientId && v.status === 'attended');
    const clientOrders = orders.filter(o => o.clientId === clientId);

    const hasRecentVisit = clientVisits.some(v => differenceInDays(today, parseISO(v.date)) <= 15);
    const hasRecentOrder = clientOrders.some(o => differenceInDays(today, parseISO(o.date)) <= 15);

    return hasRecentVisit || hasRecentOrder;
  };

  const filtered = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                          c.neighborhood.toLowerCase().includes(search.toLowerCase());
    if (showInactive) {
      return matchesSearch && !wasAttendedRecently(c.id);
    }
    return matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar clientes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm shadow-emerald-200 hover:bg-emerald-600 active:scale-95 transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      <div className="flex gap-2 bg-slate-200/50 p-1 rounded-xl">
        <button 
          onClick={() => setShowInactive(false)}
          className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all", !showInactive ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700")}
        >
          Todos
        </button>
        <button 
          onClick={() => setShowInactive(true)}
          className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1", showInactive ? "bg-rose-50 text-rose-700 shadow-sm border border-rose-100" : "text-slate-500 hover:text-slate-700")}
        >
          <AlertCircle className="w-4 h-4" />
          +15 Dias Inativo
        </button>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-10 text-slate-400">
            {search ? 'Nenhum cliente encontrado.' : (showInactive ? 'Nenhum cliente inativo.' : 'Você ainda não tem clientes cadastrados.')}
          </div>
        )}
        {filtered.map(client => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={client.id}
            onClick={() => setEditingClient(client)}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer"
          >
            <div className="space-y-1">
              <h4 className="font-semibold text-slate-800">{client.name}</h4>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><UserCircle2 className="w-3 h-3" /> {client.responsible}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {client.neighborhood}</span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300" />
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {(isAdding || editingClient) && (
          <ClientForm 
            client={editingClient || undefined} 
            onClose={() => { setIsAdding(false); setEditingClient(null); }}
            onSave={(data) => {
              if (editingClient) {
                updateClient(editingClient.id, data);
              } else {
                addClient(data);
              }
              setIsAdding(false);
              setEditingClient(null);
            }}
            onDelete={editingClient ? () => {
              if (confirm('Tem certeza que deseja excluir?')) {
                deleteClient(editingClient.id);
                setEditingClient(null);
              }
            } : undefined}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ClientForm({ client, onClose, onSave, onDelete }: { 
  client?: Client, 
  onClose: () => void, 
  onSave: (data: Omit<Client, 'id' | 'createdAt'>) => void,
  onDelete?: () => void
}) {
  const [formData, setFormData] = useState({
    name: client?.name || '',
    responsible: client?.responsible || '',
    whatsapp: client?.whatsapp || '',
    neighborhood: client?.neighborhood || bairros[0],
    street: client?.street || '',
    number: client?.number || '',
    notes: client?.notes || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.whatsapp) return alert('Nome e WhatsApp são obrigatórios!');
    onSave(formData);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[100] bg-white flex flex-col pt-safe"
    >
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white">
        <h2 className="text-lg font-semibold text-slate-800">{client ? 'Editar Cliente' : 'Novo Cliente'}</h2>
        <button onClick={onClose} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 pb-24">
        
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Nome da Empresa *</label>
          <div className="relative">
            <Building2 className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input required type="text" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
              value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Responsável</label>
          <div className="relative">
            <UserCircle2 className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input type="text" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
              value={formData.responsible} onChange={e => setFormData({...formData, responsible: e.target.value})} />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">WhatsApp *</label>
          <div className="relative">
            <Phone className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input required type="tel" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
              value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Bairro</label>
          <select 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white appearance-none"
            value={formData.neighborhood} onChange={e => setFormData({...formData, neighborhood: e.target.value})}
          >
            {bairros.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-1">
            <label className="text-sm font-medium text-slate-600 block">Rua</label>
            <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
              value={formData.street} onChange={e => setFormData({...formData, street: e.target.value})} />
          </div>
          <div className="col-span-1 space-y-1">
            <label className="text-sm font-medium text-slate-600 block">Número</label>
            <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
              value={formData.number} onChange={e => setFormData({...formData, number: e.target.value})} />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Observações</label>
          <textarea rows={3} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none resize-none" 
            value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
        </div>

        <div className="pt-4 flex gap-3">
          {onDelete && (
             <button type="button" onClick={onDelete} className="flex-1 py-4 bg-rose-50 text-rose-600 font-semibold rounded-xl text-center active:bg-rose-100 transition-colors">
               Excluir
             </button>
          )}
          <button type="submit" className="flex-[2] py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all">
            Salvar
          </button>
        </div>
      </form>
    </motion.div>
  );
}
