import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CheckCircle2, XCircle, Map, Navigation, User, Plus, X, Trash2, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Agenda() {
  const { visits, clients, updateVisitStatus, deleteVisit, clearDayVisits } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Current day, or nearest weekday if weekend
    const d = new Date();
    const day = d.getDay();
    if (day === 0) return addDays(d, 1);
    if (day === 6) return addDays(d, 2);
    return d;
  });

  // Generate weekdays (Seg - Sex) for the current week
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 5 }).map((_, i) => addDays(weekStart, i));

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  
  const dayVisits = visits
    .filter(v => v.date === selectedDateStr)
    .map(v => ({
      ...v,
      client: clients.find(c => c.id === v.clientId)
    }))
    .filter(v => 
      v.client && 
      v.client.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const attended = dayVisits.filter(v => v.status === 'attended').length;
  const notAttended = dayVisits.filter(v => v.status === 'not_attended').length;

  return (
    <div className="space-y-6">
      
      {/* Header Actions */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
           <h2 className="font-bold text-slate-800 text-lg">Agenda</h2>
           <p className="text-sm text-slate-500">{format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}</p>
        </div>
        <button 
          onClick={() => setIsScheduling(true)}
          className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm shadow-emerald-200 hover:bg-emerald-600 active:scale-95 transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
      
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input 
          type="text" 
          placeholder="Buscar no dia..." 
          className="w-full pl-12 pr-4 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium text-slate-800"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Week Selector */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-100 flex justify-between">
        {weekDays.map(date => {
          const isSelected = isSameDay(date, selectedDate);
          return (
            <button
              key={date.toISOString()}
              onClick={() => setSelectedDate(date)}
              className={cn(
                "flex flex-col items-center p-3 rounded-xl transition-all flex-1",
                isSelected ? "bg-[#0f172a] text-white shadow-md" : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <span className="text-xs font-medium uppercase tracking-wider mb-1">
                {format(date, 'eee', { locale: ptBR }).replace('.', '')}
              </span>
              <span className={cn("text-lg font-bold", isSelected ? "text-emerald-400" : "text-slate-800")}>
                {format(date, 'd')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Progress */}
      <div className="flex gap-2">
        <div className="flex-1 bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
           <span className="text-xs text-slate-500 font-medium tracking-wide uppercase">Visitas</span>
           <span className="font-bold text-slate-800">{dayVisits.length}</span>
        </div>
        <div className="flex-1 bg-emerald-50 bg-opacity-50 p-3 rounded-xl border border-emerald-100 flex items-center justify-between text-emerald-700">
           <span className="text-xs font-medium tracking-wide uppercase flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Ok</span>
           <span className="font-bold">{attended}</span>
        </div>
        <div className="flex-1 bg-rose-50 bg-opacity-50 p-3 rounded-xl border border-rose-100 flex items-center justify-between text-rose-700">
           <span className="text-xs font-medium tracking-wide uppercase flex items-center gap-1"><XCircle className="w-3 h-3"/> Falhou</span>
           <span className="font-bold">{notAttended}</span>
        </div>
      </div>

      {dayVisits.length > 0 && (
        <button 
          onClick={() => {
            const count = dayVisits.length;
            const dateFmt = format(selectedDate, "dd/MM");
            if (confirm(`Tem certeza que deseja EXCLUIR TODOS os ${count} agendamentos de ${dateFmt}? Esta ação não pode ser desfeita.`)) {
              clearDayVisits(selectedDateStr);
              setSearchQuery(''); // Reset search to see empty state clearly
            }
          }}
          className="w-full py-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
        >
          <Trash2 className="w-4 h-4" />
          Limpar Agenda do Dia ({dayVisits.length})
        </button>
      )}

      {/* List */}
      <div className="space-y-4">
        {dayVisits.length === 0 && (
          <div className="text-center py-10 text-slate-400">Nenhuma visita agendada para este dia.</div>
        )}
        {dayVisits.map((visit, index) => (
          <div key={visit.id} className="flex gap-4">
            <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold text-xs ring-4 ring-white">
              {index + 1}
            </div>
            
            <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
               <div className="flex justify-between items-start mb-2">
                 <div>
                   <h4 className="font-bold text-slate-800">{visit.client?.name}</h4>
                   <StatusBadge status={visit.status} />
                 </div>
                 <button 
                   onClick={() => {
                     if (confirm(`Excluir agendamento de ${visit.client?.name}?`)) {
                       deleteVisit(visit.id);
                     }
                   }}
                   className="p-2 text-slate-300 hover:text-rose-500 transition-colors active:scale-90"
                 >
                   <Trash2 className="w-4 h-4" />
                 </button>
               </div>
               
               <div className="space-y-1 text-sm text-slate-500 mb-4">
                 <div className="flex items-center gap-2"><Map className="w-4 h-4 shrink-0" /> <span className="truncate">{visit.client?.street}, {visit.client?.number} - {visit.client?.neighborhood}</span></div>
                 <div className="flex items-center gap-2"><User className="w-4 h-4 shrink-0" /> {visit.client?.responsible}</div>
               </div>

               <div className="flex gap-2 border-t border-slate-50 pt-3">
                 <button 
                  onClick={() => updateVisitStatus(visit.id, 'attended')}
                  className={cn("flex-1 py-2 rounded-lg font-medium text-sm transition-all", visit.status === 'attended' ? "bg-emerald-100 text-emerald-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100")}
                 >
                   Atendido
                 </button>
                 <button 
                  onClick={() => updateVisitStatus(visit.id, 'not_attended')}
                  className={cn("flex-1 py-2 rounded-lg font-medium text-sm transition-all", visit.status === 'not_attended' ? "bg-rose-100 text-rose-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100")}
                 >
                   Não Atendido
                 </button>
               </div>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isScheduling && (
          <ScheduleForm 
            date={selectedDate}
            onClose={() => setIsScheduling(false)}
          />
        )}
      </AnimatePresence>
      
    </div>
  );
}

function ScheduleForm({ date, onClose }: { date: Date, onClose: () => void }) {
  const { clients, addVisit } = useStore();
  const [clientId, setClientId] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return alert('Selecione um cliente!');
    
    addVisit({
      clientId,
      date: format(date, 'yyyy-MM-dd'),
      status: 'pending'
    });
    onClose();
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
        <h2 className="text-lg font-semibold text-slate-800">Agendar Visita</h2>
        <button onClick={onClose} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 space-y-5 pb-24">
        
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl mb-4 text-center">
            <strong>Data: </strong> {format(date, "dd/MM/yyyy")}
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Selecione o Cliente *</label>
          <ClientSelector 
            clients={clients} 
            value={clientId} 
            onChange={setClientId} 
            placeholder="Buscar cliente para agendar..."
          />
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-lg">
            Confirmar Agendamento
          </button>
        </div>
      </form>
    </motion.div>
  );
}

function ClientSelector({ clients, value, onChange, placeholder = "Selecione o Cliente" }: { clients: any[], value: string, onChange: (id: string) => void, placeholder?: string }) {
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

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.neighborhood?.toLowerCase().includes(search.toLowerCase())
  );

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
            placeholder="Comece a digitar o nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        ) : (
          <div className="w-full truncate font-medium text-slate-800">
            {selectedClient ? `${selectedClient.name} (${selectedClient.neighborhood})` : placeholder}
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
                  <div className="font-bold">{c.name}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">{c.neighborhood} - {c.street}</div>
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

function StatusBadge({ status }: { status: string }) {
  if (status === 'attended') return <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-md uppercase">Atendido</span>;
  if (status === 'not_attended') return <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-1 rounded-md uppercase">Falhou</span>;
  return <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded-md uppercase">Pendente</span>;
}
