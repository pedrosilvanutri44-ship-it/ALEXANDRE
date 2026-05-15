import React, { useState, useRef, useEffect } from 'react';
import { useStore, Order } from '../store';
import { Plus, Search, Calendar, DollarSign, Wallet, FileText, X } from 'lucide-react';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, isWithinInterval, parseISO, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Orders() {
  const { clients, orders, addOrder } = useStore();
  const [filter, setFilter] = useState<'day' | 'month'>('day');
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Filtering
  const today = new Date();
  const dateInterval = filter === 'day' 
    ? { start: startOfDay(today), end: endOfDay(today) }
    : { start: startOfMonth(today), end: endOfMonth(today) };

  const filteredOrders = orders.filter(o => {
    const d = parseISO(o.date);
    const inRange = isWithinInterval(d, dateInterval);
    const client = clients.find(c => c.id === o.clientId);
    const matchesSearch = client?.name.toLowerCase().includes(search.toLowerCase());
    return inRange && (!search || matchesSearch);
  }).sort((a, b) => new Date(b.date + 'T' + b.time).getTime() - new Date(a.date + 'T' + a.time).getTime());

  const total = filteredOrders.reduce((sum, o) => sum + o.amount, 0);

  return (
    <div className="space-y-4">
      
      {/* Summary Header */}
      <div className="bg-[#0f172a] text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="text-sm font-medium text-slate-300 mb-1 tracking-wide">
            TOTAL VENDIDO ({filter === 'day' ? 'HOJE' : 'MÊS'})
          </div>
          <div className="text-4xl font-bold tracking-tight text-emerald-400">
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}
          </div>
        </div>
        <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      </div>

      {/* Actions */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por cliente..."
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
          onClick={() => setFilter('day')}
          className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all", filter === 'day' ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700")}
        >
          Hoje
        </button>
        <button 
          onClick={() => setFilter('month')}
          className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all", filter === 'month' ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700")}
        >
          Este Mês
        </button>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 && (
          <div className="text-center py-10 text-slate-400">Nenhum pedido encontrado.</div>
        )}
        {filteredOrders.map(order => {
          const client = clients.find(c => c.id === order.clientId);
          return (
            <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-slate-800">{client?.name || 'Cliente Removido'}</h4>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {format(parseISO(order.date), 'dd/MM/yyyy')} {order.time}</span>
                  <span className="flex items-center gap-1 uppercase">
                    {order.paymentMethod === 'dinheiro' ? <Wallet className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                    {order.paymentMethod}
                  </span>
                </div>
              </div>
              <div className="font-bold text-slate-800">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(order.amount)}
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {isAdding && (
          <OrderForm 
            onClose={() => setIsAdding(false)} 
            onSave={(data) => {
              addOrder(data);
              setIsAdding(false);
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function OrderForm({ onClose, onSave }: { onClose: () => void, onSave: (data: Omit<Order, 'id'>) => void }) {
  const { clients } = useStore();
  const [clientId, setClientId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'dinheiro' | 'boleto'>('dinheiro');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return alert('Selecione um cliente!');
    if (!amount || isNaN(Number(amount.replace(',', '.')))) return alert('Valor inválido!');
    
    const now = new Date();
    onSave({
      clientId,
      amount: Number(amount.replace(',', '.')),
      paymentMethod,
      date: now.toISOString().split('T')[0],
      time: format(now, 'HH:mm')
    });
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
        <h2 className="text-lg font-semibold text-slate-800">Novo Pedido</h2>
        <button onClick={onClose} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-5 pb-24">
        
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Cliente *</label>
          <ClientSelector clients={clients} value={clientId} onChange={setClientId} />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Valor da Venda (R$) *</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input required type="text" inputMode="decimal" placeholder="0.00"
              className="w-full pl-10 pr-4 py-3 text-2xl font-bold rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-emerald-600 placeholder:text-emerald-200" 
              value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium text-slate-600 block">Forma de Pagamento</label>
          <div className="grid grid-cols-2 gap-3">
             <button type="button" onClick={() => setPaymentMethod('dinheiro')}
               className={cn("py-4 rounded-xl border-2 font-medium flex items-center justify-center gap-2 transition-all", 
                 paymentMethod === 'dinheiro' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500")}
             >
               <Wallet className="w-5 h-5" /> Dinheiro
             </button>
             <button type="button" onClick={() => setPaymentMethod('boleto')}
               className={cn("py-4 rounded-xl border-2 font-medium flex items-center justify-center gap-2 transition-all", 
                 paymentMethod === 'boleto' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500")}
             >
               <FileText className="w-5 h-5" /> Boleto
             </button>
          </div>
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-lg">
            Registrar Venda
          </button>
        </div>
      </form>
    </motion.div>
  );
}

function ClientSelector({ clients, value, onChange }: { clients: any[], value: string, onChange: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  
  const selectedClient = clients.find(c => c.id === value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredClients = clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative" ref={wrapperRef}>
      <div 
        className={cn(
          "w-full px-4 py-3 rounded-xl border flex items-center justify-between cursor-text transition-all",
          isOpen ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-white" : "border-slate-200 bg-white",
          !value && !isOpen && "text-slate-500"
        )}
        onClick={() => setIsOpen(true)}
      >
        {isOpen ? (
          <input
            autoFocus
            type="text"
            className="w-full outline-none bg-transparent"
            placeholder="Buscar cliente..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        ) : (
          <div className="w-full truncate font-medium text-slate-800">
            {selectedClient ? selectedClient.name : 'Selecione o Cliente'}
          </div>
        )}
        {!isOpen && <Search className="w-4 h-4 text-slate-400 shrink-0 ml-2" />}
      </div>
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-xl border border-slate-100 max-h-60 overflow-y-auto">
          {filteredClients.length > 0 ? (
            <div className="p-1">
              {filteredClients.map(c => (
                <button
                  key={c.id}
                  type="button"
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-slate-50",
                    value === c.id ? "bg-emerald-50 text-emerald-700" : "text-slate-700"
                  )}
                  onClick={() => {
                    onChange(c.id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-slate-500">Nenhum cliente encontrado</div>
          )}
        </div>
      )}
    </div>
  );
}
