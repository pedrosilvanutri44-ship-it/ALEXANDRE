import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useStore, Order } from '../store';
import { Plus, Search, Calendar, DollarSign, Wallet, FileText, X, Edit2, Trash2, Check, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO, format, addDays, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Orders() {
  const { clients, orders, addOrder, updateOrder, deleteOrder } = useStore();
  
  // Advanced Filter Settings
  const [filterType, setFilterType] = useState<'day' | 'week' | 'month' | 'custom'>('day');
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [customStart, setCustomStart] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');

  // Dynamically calculate start and end dates based on filter type
  const dateInterval = useMemo(() => {
    switch (filterType) {
      case 'day':
        return { start: startOfDay(selectedDate), end: endOfDay(selectedDate) };
      case 'week':
        return { 
          start: startOfWeek(selectedDate, { weekStartsOn: 1 }), 
          end: endOfWeek(selectedDate, { weekStartsOn: 1 }) 
        };
      case 'month':
        return { start: startOfMonth(selectedDate), end: endOfMonth(selectedDate) };
      case 'custom':
        // Safe check for valid custom dates
        const s = customStart ? parseISO(customStart) : new Date();
        const e = customEnd ? parseISO(customEnd) : new Date();
        return { start: startOfDay(s), end: endOfDay(e) };
      default:
        return { start: startOfDay(selectedDate), end: endOfDay(selectedDate) };
    }
  }, [filterType, selectedDate, customStart, customEnd]);

  // Handle Quick Nav Paginations (Anterior / Próximo)
  const handlePrevRange = () => {
    if (filterType === 'day') {
      setSelectedDate(prev => addDays(prev, -1));
    } else if (filterType === 'week') {
      setSelectedDate(prev => addDays(prev, -7));
    } else if (filterType === 'month') {
      setSelectedDate(prev => addMonths(prev, -1));
    }
  };

  const handleNextRange = () => {
    if (filterType === 'day') {
      setSelectedDate(prev => addDays(prev, 1));
    } else if (filterType === 'week') {
      setSelectedDate(prev => addDays(prev, 7));
    } else if (filterType === 'month') {
      setSelectedDate(prev => addMonths(prev, 1));
    }
  };

  const rangeLabelSummary = useMemo(() => {
    switch (filterType) {
      case 'day':
        return format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
      case 'week':
        const wStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
        const wEnd = endOfWeek(selectedDate, { weekStartsOn: 1 });
        return `Semana: ${format(wStart, "dd/MM")} a ${format(wEnd, "dd/MM")}`;
      case 'month':
        const rawLabel = format(selectedDate, "MMMM 'de' yyyy", { locale: ptBR });
        return rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
      case 'custom':
        return 'Período Personalizado';
      default:
        return '';
    }
  }, [filterType, selectedDate]);

  // Actual filtering of list
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const cleanDate = o.date.substring(0, 10);
      const d = parseISO(cleanDate);
      let inRange = false;
      try {
        inRange = isWithinInterval(d, dateInterval);
      } catch (err) {
        // Fallback for overlapping boundary checks
        inRange = cleanDate === format(selectedDate, 'yyyy-MM-dd');
      }

      const client = clients.find(c => c.id === o.clientId);
      const matchesSearch = client?.name.toLowerCase().includes(search.toLowerCase()) || 
                            client?.neighborhood.toLowerCase().includes(search.toLowerCase());

      return inRange && (!search || matchesSearch);
    }).sort((a, b) => {
      const dateA = a.date.substring(0, 10) + 'T' + (a.time || '00:00');
      const dateB = b.date.substring(0, 10) + 'T' + (b.time || '00:00');
      return dateB.localeCompare(dateA);
    });
  }, [orders, dateInterval, clients, search, selectedDate]);

  const totalFilteredSum = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + o.amount, 0);
  }, [filteredOrders]);

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-4 pb-24">
      
      {/* Visual Summary Card */}
      <div className="bg-[#0f172a] text-white rounded-3xl p-5 shadow-lg relative overflow-hidden border border-slate-800">
        <div className="relative z-10 space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <Filter className="w-3 h-3 text-emerald-400" /> Total Vendido no Filtro
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-emerald-400">
            {formatCurrency(totalFilteredSum)}
          </div>
          <p className="text-[11px] text-slate-300 font-medium">
            Exibindo <strong>{filteredOrders.length}</strong> {filteredOrders.length === 1 ? 'pedido' : 'pedidos'} vinculados
          </p>
        </div>
        <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      </div>

      {/* Main Search and Addition buttons */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por cliente ou bairro..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-medium text-slate-800"
          />
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm hover:bg-emerald-600 active:scale-95 transition-all shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Filters Options Selector Row */}
      <div className="flex bg-slate-200/50 p-1 rounded-xl">
        {(['day', 'week', 'month', 'custom'] as const).map(type => (
          <button 
            key={type}
            onClick={() => setFilterType(type)}
            className={cn(
              "flex-1 py-2 rounded-lg text-xs font-bold transition-all capitalize",
              filterType === type 
                ? "bg-white shadow-sm text-slate-900 border border-slate-100/30" 
                : "text-slate-500 hover:text-slate-800"
            )}
          >
            {type === 'day' && 'Dia'}
            {type === 'week' && 'Semana'}
            {type === 'month' && 'Mês'}
            {type === 'custom' && 'Período'}
          </button>
        ))}
      </div>

      {/* Dynamic Range Quick Navigation Strip */}
      {filterType !== 'custom' ? (
        <div className="bg-white rounded-2xl p-2.5 border border-slate-100 shadow-sm flex items-center justify-between">
          <button
            onClick={handlePrevRange}
            className="p-2 hover:bg-slate-50 rounded-lg text-slate-600 active:scale-90 transition-all border border-slate-100 shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-xs font-extrabold text-slate-800 text-center truncate px-2">
            {rangeLabelSummary}
          </span>

          <button
            onClick={handleNextRange}
            className="p-2 hover:bg-slate-50 rounded-lg text-slate-600 active:scale-90 transition-all border border-slate-100 shadow-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Render Double Custom Date Inputs if 'custom' is selected */
        <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">De:</span>
            <input 
              type="date" 
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold outline-none focus:ring-1 focus:ring-emerald-500"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Até:</span>
            <input 
              type="date" 
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold outline-none focus:ring-1 focus:ring-emerald-500"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 && (
          <div className="text-center py-10 text-slate-400 bg-white rounded-3xl border border-slate-100 shadow-sm">
            Nenhum pedido encontrado neste período.
          </div>
        )}
        
        {filteredOrders.map(order => {
          const client = clients.find(c => c.id === order.clientId);

          if (editingId === order.id) {
            return (
              <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-emerald-500 flex flex-col gap-3 animate-pulse">
                <div className="flex justify-between items-center text-sm font-semibold text-slate-800 border-b border-slate-50 pb-1">
                  <div>
                    <span className="text-xs text-slate-400 block">Editando Pedido de:</span>
                    <span>{client?.name || 'Cliente Removido'}</span>
                  </div>
                  <button onClick={() => setEditingId(null)} className="p-1 -mr-1 text-slate-400 hover:bg-slate-50 rounded-full">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                    <input 
                      autoFocus
                      type="text" 
                      inputMode="decimal" 
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 focus:border-emerald-500 outline-none rounded-xl font-bold text-emerald-600"
                      value={editAmount}
                      onChange={e => setEditAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                    />
                  </div>
                  <button 
                    onClick={() => {
                      const finalAmt = parseFloat(editAmount.replace(',', '.'));
                      if (isNaN(finalAmt) || finalAmt <= 0) return alert('Por favor, digite um valor maior que zero!');
                      updateOrder(order.id, { amount: finalAmt });
                      setEditingId(null);
                    }}
                    className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm hover:bg-emerald-600 transition-all font-bold text-xs"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-3 hover:border-slate-200 transition-all">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-slate-800 truncate leading-tight">{client?.name || 'Cliente Removido'}</h4>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1 shrink-0"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {format(parseISO(order.date), 'dd/MM/yyyy')} às {order.time}</span>
                    <span className="flex items-center gap-1 uppercase bg-slate-50 border border-slate-100 py-0.5 px-1.5 rounded-md font-bold text-[9px] shrink-0">
                      {order.paymentMethod === 'dinheiro' ? <Wallet className="w-3.5 h-3.5 text-emerald-500" /> : <FileText className="w-3.5 h-3.5 text-blue-500" />}
                      {order.paymentMethod}
                    </span>
                    <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 font-black text-[9px] uppercase tracking-wide py-0.5 px-1.5 rounded-md border border-emerald-100">
                      <Check className="w-2.5 h-2.5 shrink-0" /> Pago
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 shrink-0">
                  <button 
                    onClick={() => {
                       setEditingId(order.id);
                       setEditAmount(order.amount.toString().replace('.', ','));
                    }}
                    className="p-2 text-slate-300 hover:text-emerald-500 transition-colors active:scale-90"
                    title="Editar pedido"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => {
                       if(confirm(`Excluir o pedido de faturamento no valor de ${formatCurrency(order.amount)} da sua história?`)) {
                          deleteOrder(order.id);
                       }
                    }}
                    className="p-2 text-slate-300 hover:text-rose-500 transition-colors active:scale-90"
                    title="Excluir pedido"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="pt-2 border-t border-slate-100/50 font-extrabold text-slate-800 text-right text-base leading-none">
                {formatCurrency(order.amount)}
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
  const [orderDate, setOrderDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return alert('Selecione um cliente!');
    
    const finalVal = parseFloat(amount.replace(',', '.'));
    if (isNaN(finalVal) || finalVal <= 0) return alert('Preencha com um valor de venda válido!');
    
    const now = new Date();
    onSave({
      clientId,
      amount: finalVal,
      paymentMethod,
      date: orderDate,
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
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">Novo Pedido</h2>
        <button onClick={onClose} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-5 pb-24">
        
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-600 block">Selecione o Cliente *</label>
          <ClientSelector clients={clients} value={clientId} onChange={setClientId} />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-600 block">Data do Pedido *</label>
          <input 
            type="date"
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 font-bold"
            value={orderDate}
            onChange={e => setOrderDate(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-600 block">Valor da Venda (R$) *</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-3.5 w-5 h-5 text-emerald-500" />
            <input required type="text" inputMode="decimal" placeholder="0.00"
              className="w-full pl-10 pr-4 py-3 text-2xl font-bold rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-emerald-600 placeholder:text-emerald-200" 
              value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-semibold text-slate-600 block">Forma de Pagamento</label>
          <div className="grid grid-cols-2 gap-3">
             <button type="button" onClick={() => setPaymentMethod('dinheiro')}
               className={cn("py-4 rounded-2xl border-2 font-bold flex items-center justify-center gap-2 transition-all text-sm", 
                 paymentMethod === 'dinheiro' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500 bg-slate-50")}
             >
               <Wallet className="w-5 h-5" /> Dinheiro
             </button>
             <button type="button" onClick={() => setPaymentMethod('boleto')}
               className={cn("py-4 rounded-2xl border-2 font-bold flex items-center justify-center gap-2 transition-all text-sm", 
                 paymentMethod === 'boleto' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500 bg-slate-50")}
             >
               <FileText className="w-5 h-5" /> Boleto
             </button>
          </div>
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-extrabold rounded-2xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-sm">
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

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.neighborhood && c.neighborhood.toLowerCase().includes(search.toLowerCase()))
    );
  }, [clients, search]);

  return (
    <div className="relative" ref={wrapperRef}>
      <div 
        className={cn(
          "w-full px-4 py-3 rounded-xl border flex items-center justify-between cursor-text transition-all",
          isOpen ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-white" : "border-slate-200 bg-white",
          !value && !isOpen && "text-slate-500 text-sm font-medium"
        )}
        onClick={() => setIsOpen(true)}
      >
        {isOpen ? (
          <input
            autoFocus
            type="text"
            className="w-full outline-none bg-transparent text-sm font-medium text-slate-800"
            placeholder="Buscar por nome ou região..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        ) : (
          <div className="w-full truncate font-bold text-slate-800 text-sm">
            {selectedClient ? `${selectedClient.name} (${selectedClient.neighborhood})` : 'Selecione o Cliente'}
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
                    "w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors hover:bg-slate-50",
                    value === c.id ? "bg-emerald-50 text-emerald-700" : "text-slate-700"
                  )}
                  onClick={() => {
                    onChange(c.id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                >
                  <div className="font-bold text-slate-850">{c.name}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-tight mt-0.5">{c.neighborhood} - {c.street}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-xs text-slate-500 font-bold">Nenhum cliente cadastrado</div>
          )}
        </div>
      )}
    </div>
  );
}
