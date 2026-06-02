import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useStore } from '../store';
import { format, addDays, startOfWeek, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CheckCircle2, XCircle, Map, Navigation, User, Plus, X, Trash2, Search, MapPin, Compass, Play, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { v4 as uuidv4 } from 'uuid';

export function Agenda() {
  const { visits, clients, updateVisitStatus, deleteVisit, clearDayVisits, addOrder, addVisit } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Current day, or nearest weekday (Mon-Sat)
    const d = new Date();
    const day = d.getDay();
    if (day === 0) return addDays(d, 1); // fallback Sunday to Monday
    return d;
  });

  // State for attending status popup (qual o valor da compra?)
  const [attendingVisit, setAttendingVisit] = useState<any | null>(null);
  const [purchaseAmount, setPurchaseAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'dinheiro' | 'boleto'>('dinheiro');

  // State for generating/displaying route list
  const [showRouteDrawer, setShowRouteDrawer] = useState(false);

  // Generate weekdays (Seg - Sáb) for the current week - length 6 to include Saturday
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 6 }).map((_, i) => addDays(weekStart, i));

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');

  // Portuguese weekday names matching WEEKDAYS_OPTIONS on the Client
  const selectedWeekdayName = useMemo(() => {
    const dayName = format(selectedDate, 'eeee', { locale: ptBR }).toLowerCase();
    if (dayName.includes('segunda')) return 'Segunda-feira';
    if (dayName.includes('terça')) return 'Terça-feira';
    if (dayName.includes('quarta')) return 'Quarta-feira';
    if (dayName.includes('quinta')) return 'Quinta-feira';
    if (dayName.includes('sexta')) return 'Sexta-feira';
    if (dayName.includes('sábado') || dayName.includes('sabado')) return 'Sábado';
    return '';
  }, [selectedDate]);
  
  const dayVisits = useMemo(() => {
    // 1. Get explicit visits for the selected date
    const explicitVisits = visits.filter(v => v.date === selectedDateStr);
    
    // Create a Set of clientIds that already have an explicit visit on this day
    const explicitClientIds = new Set(explicitVisits.map(v => v.clientId));

    // 2. Identify clients that are scheduled for this weekday but don't have explicit visits
    const virtualVisits = selectedWeekdayName
      ? clients
          .filter(c => c.visitDays && c.visitDays.includes(selectedWeekdayName) && !explicitClientIds.has(c.id))
          .map(c => ({
            id: `virtual-${c.id}`,
            clientId: c.id,
            date: selectedDateStr,
            status: 'pending' as const,
            isVirtual: true,
            client: c
          }))
      : [];

    // Map explicit visits to include their client object
    const explicitWithClients = explicitVisits.map(v => ({
      ...v,
      client: clients.find(c => c.id === v.clientId),
      isVirtual: false
    })).filter(v => !!v.client);

    // Merge them together
    const merged = [...explicitWithClients, ...virtualVisits];

    // Filter by search query
    return merged.filter(v => 
      v.client && 
      v.client.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [visits, clients, selectedDateStr, selectedWeekdayName, searchQuery]);

  const ensureRealVisit = (visit: any): any => {
    if (!visit.isVirtual) return visit;

    const newId = uuidv4();
    addVisit({
      id: newId,
      clientId: visit.clientId,
      date: visit.date,
      status: 'pending'
    } as any);

    return {
      id: newId,
      clientId: visit.clientId,
      date: visit.date,
      status: 'pending',
      client: visit.client,
      isVirtual: false
    };
  };

  const attended = dayVisits.filter(v => v.status === 'attended').length;
  const notAttended = dayVisits.filter(v => v.status === 'not_attended').length;

  const handleTriggerAttended = (visit: any) => {
    const realVisit = ensureRealVisit(visit);
    setAttendingVisit(realVisit);
    setPurchaseAmount('');
    setPaymentMethod('dinheiro');
  };

  const handleConfirmAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(purchaseAmount.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) {
      return alert('Valor da compra inválido! Digite um valor maior que zero.');
    }

    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // Add order to database
    addOrder({
      clientId: attendingVisit.clientId,
      amount,
      paymentMethod,
      date: attendingVisit.date,
      time: timeStr
    });

    // Mark visit as attended safely
    updateVisitStatus(attendingVisit.id, 'attended');
    setAttendingVisit(null);
    alert('OK! Pedido de venda e visita registrados com sucesso.');
  };

  // Helper to construct navigation URLs
  const getMapsUrl = (client: any) => {
    const query = `${client.street}, ${client.number}, ${client.neighborhood}, Rio Grande, RS`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  const getWazeUrl = (client: any) => {
    const query = `${client.street}, ${client.number}, ${client.neighborhood}, Rio Grande, RS`;
    return `https://waze.com/ul?q=${encodeURIComponent(query)}&navigate=yes`;
  };

  // Build the complete day route on Google Maps (waypoints + destination)
  const getLaunchFullRouteUrl = () => {
    const validClients = dayVisits
      .map(v => v.client)
      .filter((c): c is NonNullable<typeof c> => !!c);

    if (validClients.length === 0) return '#';

    // The destination is the last client in sequence
    const destinationClient = validClients[validClients.length - 1];
    const destinationQuery = `${destinationClient.street}, ${destinationClient.number}, ${destinationClient.neighborhood}, Rio Grande, RS`;

    // Waypoints are all previous clients
    const waypointClients = validClients.slice(0, -1);
    const waypointsList = waypointClients.map(c => 
      `${c.street}, ${c.number}, ${c.neighborhood}, Rio Grande, RS`
    );

    const baseUrl = "https://www.google.com/maps/dir/?api=1";
    if (waypointClients.length > 0) {
      return `${baseUrl}&destination=${encodeURIComponent(destinationQuery)}&waypoints=${encodeURIComponent(waypointsList.join('|'))}`;
    } else {
      return `${baseUrl}&destination=${encodeURIComponent(destinationQuery)}`;
    }
  };

  return (
    <div className="space-y-6 pb-24">
      
      {/* Header Actions */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
           <h2 className="font-bold text-slate-800 text-lg">Agenda Diária</h2>
           <p className="text-xs text-indigo-600 font-bold tracking-tight">{format(selectedDate, "eeee, dd 'de' MMMM", { locale: ptBR })}</p>
        </div>
      </div>
      
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input 
          type="text" 
          placeholder="Buscar no dia..." 
          className="w-full pl-12 pr-4 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium text-slate-800 text-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Week Selector (including Saturday) */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-100 flex justify-between space-x-1 overflow-x-auto scrollbar-none">
        {weekDays.map(date => {
          const isSelected = isSameDay(date, selectedDate);
          return (
            <button
              key={date.toISOString()}
              onClick={() => setSelectedDate(date)}
              className={cn(
                "flex flex-col items-center p-3 rounded-xl transition-all flex-1 min-w-[50px]",
                isSelected ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <span className="text-[10px] font-black uppercase tracking-wider mb-1">
                {format(date, 'eee', { locale: ptBR }).replace('.', '')}
              </span>
              <span className={cn("text-base font-extrabold", isSelected ? "text-emerald-400" : "text-slate-800")}>
                {format(date, 'd')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Progress */}
      <div className="flex gap-2">
        <div className="flex-1 bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
           <span className="text-[10px] text-slate-400 font-bold uppercase">Visitas</span>
           <span className="font-extrabold text-lg text-slate-800 mt-1">{dayVisits.length}</span>
        </div>
        <div className="flex-1 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 flex flex-col justify-center text-emerald-800">
           <span className="text-[10px] font-bold uppercase flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600"/> Ok</span>
           <span className="font-extrabold text-lg mt-1">{attended}</span>
        </div>
        <div className="flex-1 bg-rose-50/50 p-3 rounded-xl border border-rose-100 flex flex-col justify-center text-rose-800">
           <span className="text-[10px] font-bold uppercase flex items-center gap-1"><XCircle className="w-3.5 h-3.5 text-rose-600"/> Falhou</span>
           <span className="font-bold text-lg mt-1">{notAttended}</span>
        </div>
      </div>

      {/* ROTA GENERATOR BUTTONS */}
      {dayVisits.length > 0 && (
        <div className="flex gap-2">
          <button
            onClick={() => setShowRouteDrawer(true)}
            className="flex-1 py-3.5 bg-indigo-600 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md shadow-indigo-100"
          >
            <Compass className="w-4 h-4" />
            Gerar Rota de Vendas ({dayVisits.length})
          </button>
          
          <button 
            type="button"
            onClick={() => {
              const count = dayVisits.length;
              const dateFmt = format(selectedDate, "dd/MM");
              if (confirm(`Tem certeza que deseja EXCLUIR TODOS os ${count} agendamentos de ${dateFmt}?`)) {
                clearDayVisits(selectedDateStr);
                setSearchQuery('');
              }
            }}
            className="p-3 bg-rose-50 text-rose-600 border border-rose-150 rounded-2xl font-bold hover:bg-rose-100 transition-all shrink-0 active:scale-90"
            title="Excluir visitas do dia"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* List */}
      <div className="space-y-4">
        {dayVisits.length === 0 && (
          <div className="text-center py-12 text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200">
            Nenhuma visita agendada para este dia.
          </div>
        )}
        
        {dayVisits.map((visit, index) => (
          <div key={visit.id} className="flex gap-3">
            <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-black text-xs ring-4 ring-white">
              {index + 1}
            </div>
            
            <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
               <div className="flex justify-between items-start mb-2">
                 <div className="min-w-0 flex-1">
                   <h4 className="font-bold text-slate-800 truncate leading-tight">{visit.client?.name}</h4>
                   <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                     <StatusBadge status={visit.status} />
                     {visit.isVirtual && (
                       <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                         🔁 Recorrente ({selectedWeekdayName})
                       </span>
                     )}
                   </div>
                 </div>
                 
                 {!visit.isVirtual && (
                   <button 
                     onClick={() => {
                       if (confirm(`Excluir agendamento de "${visit.client?.name}"?`)) {
                         deleteVisit(visit.id);
                       }
                     }}
                     className="p-2 text-slate-300 hover:text-rose-500 transition-colors active:scale-90"
                   >
                     <Trash2 className="w-4 h-4" />
                   </button>
                 )}
               </div>
                
               <div className="space-y-1 text-[11px] text-slate-500 mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                 <div className="flex items-center gap-2"><Map className="w-3.5 h-3.5 text-indigo-500 shrink-0" /> <span className="truncate font-semibold">{visit.client?.street}, {visit.client?.number} - {visit.client?.neighborhood}</span></div>
                 {visit.client?.responsible && (
                   <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-slate-400 shrink-0" /> <span className="truncate">{visit.client.responsible}</span></div>
                 )}
               </div>

               {/* Quick launch GPS per clients */}
               <div className="flex gap-2 border-t border-slate-100/70 pt-3">
                 <button 
                   onClick={() => handleTriggerAttended(visit)}
                   className={cn("flex-1 py-2 rounded-xl font-bold text-xs transition-all", visit.status === 'attended' ? "bg-emerald-100 text-emerald-800" : "bg-slate-50 text-slate-600 hover:bg-slate-100")}
                 >
                   Atendido
                 </button>
                 <button 
                   onClick={() => {
                     const realVisit = ensureRealVisit(visit);
                     updateVisitStatus(realVisit.id, 'not_attended');
                   }}
                   className={cn("flex-1 py-2 rounded-xl font-bold text-xs transition-all", visit.status === 'not_attended' ? "bg-rose-100 text-rose-800" : "bg-slate-50 text-slate-600 hover:bg-slate-100")}
                 >
                   Não Atendido
                 </button>
               </div>
            </div>
          </div>
        ))}
      </div>

      {/* MANDATORY PURCHASE AMOUNT TRANSITION POPUP MODAL */}
      <AnimatePresence>
        {attendingVisit && (
          <div className="fixed inset-0 z-[110] bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-xl w-full max-w-sm overflow-hidden border border-slate-100"
            >
              <div className="p-4 border-b border-slate-50 bg-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Registrar Atendimento</h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-tight font-bold">{attendingVisit.client?.name}</p>
                </div>
                <button onClick={() => setAttendingVisit(null)} className="p-1 text-slate-400 hover:bg-slate-200 rounded-full">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmAttendance} className="p-4 space-y-4">
                <div className="bg-emerald-50 p-2.5 rounded-2xl flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span className="text-[11px] font-bold">Esse valor será registrado automaticamente no histórico do cliente e de faturamento de vendas!</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">Valor da Compra Realizada (R$) *</label>
                  <input
                    required
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 font-extrabold text-lg text-slate-800"
                    value={purchaseAmount}
                    onChange={e => setPurchaseAmount(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">Forma de Pagamento</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('dinheiro')}
                      className={cn(
                        "py-2 px-3 border rounded-xl text-xs font-bold transition-all",
                        paymentMethod === 'dinheiro' ? "bg-slate-900 border-transparent text-white" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      Dinheiro (A Vista)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('boleto')}
                      className={cn(
                        "py-2 px-3 border rounded-xl text-xs font-bold transition-all",
                        paymentMethod === 'boleto' ? "bg-slate-900 border-transparent text-white" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      Boleto
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-emerald-500 text-white font-extrabold rounded-2xl text-center text-xs shadow-md shadow-emerald-100 active:scale-95 transition-all mt-2"
                >
                  Confirmar e Finalizar Atendimento
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FULLY DETAILED ROUTE DRAWER */}
      <AnimatePresence>
        {showRouteDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-slate-900/60 flex flex-col justify-end pt-safe"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-white rounded-t-[32px] max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50 rounded-t-[32px] shrink-0">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                    <Compass className="w-5 h-5 text-indigo-500" /> Roteiro Prático de Visitas
                  </h3>
                  <p className="text-[11px] text-slate-400">Sequência ideal para {dayVisits.length} clientes do dia</p>
                </div>
                <button
                  onClick={() => setShowRouteDrawer(false)}
                  className="p-2 bg-slate-200 text-slate-600 rounded-full hover:bg-slate-300 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Waypoints Sequence List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="space-y-3">
                  {dayVisits.map((visit, idx) => {
                    if (!visit.client) return null;
                    return (
                      <div key={visit.id} className="relative flex items-start gap-4 p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                        {/* sequence visual lines connector */}
                        {idx < dayVisits.length - 1 && (
                          <div className="absolute left-[26px] top-[40px] bottom-[-24px] w-0.5 bg-slate-300 border-dashed" />
                        )}
                        
                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center font-black text-indigo-700 text-xs">
                          {idx + 1}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <h4 className="font-bold text-slate-800 text-xs truncate leading-tight">{visit.client.name}</h4>
                          <span className="text-[10px] font-semibold text-slate-400 block truncate uppercase tracking-tight">
                            📍 {visit.client.street}, {visit.client.number} - {visit.client.neighborhood}
                          </span>
                          
                          {/* Quick single map trigger */}
                          <div className="flex gap-2 pt-1">
                            <a
                              href={getMapsUrl(visit.client)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 bg-white border border-slate-200 text-[10px] font-black text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100"
                            >
                              Google Maps <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <a
                              href={getWazeUrl(visit.client)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 bg-white border border-slate-200 text-[10px] font-black text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100"
                            >
                              Waze <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Master Full-route launchers */}
              <div className="p-5 border-t border-slate-100 bg-slate-50 shrink-0 space-y-3">
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed bg-white p-2.5 rounded-xl border border-slate-150 text-center">
                  💡 <strong>Ir em Lote:</strong> O botão abaixo compila todo o trajeto em um roteiro completo de paradas ordenadas usando múltiplos destinos!
                </p>
                <a
                  href={getLaunchFullRouteUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-4 bg-indigo-600 text-white font-black text-center rounded-2xl block text-sm shadow-md hover:bg-indigo-700 active:scale-95 transition-all"
                >
                  🚀 Traçar Rota Completa em Lote (Google Maps)
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
        
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl mb-4 text-center text-sm font-bold shadow-sm">
            📅 Data Programada: {format(date, "dd/MM/yyyy (%eeee)", { locale: ptBR })}
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-600 block">Selecione o Cliente *</label>
          <ClientSelector 
            clients={clients} 
            value={clientId} 
            onChange={setClientId} 
            placeholder="Buscar por nome do cliente ou bairro..."
          />
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-extrabold rounded-2xl text-center shadow-lg shadow-emerald-100 active:bg-emerald-600 transition-all text-sm">
            Confirmar Agendamento de Visita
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
          !value && !isOpen && "text-slate-500"
        )}
        onClick={() => setIsOpen(true)}
      >
        {isOpen ? (
          <input
            autoFocus
            type="text"
            className="w-full outline-none bg-transparent text-sm font-medium"
            placeholder="Comece a digitar o nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        ) : (
          <div className="w-full truncate font-bold text-slate-800 text-sm">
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
                    "w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors hover:bg-slate-50",
                    value === c.id ? "bg-emerald-50 text-emerald-700" : "text-slate-700"
                  )}
                  onClick={() => {
                    onChange(c.id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                >
                  <div className="font-extrabold text-slate-800">{c.name}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-tight mt-0.5">{c.neighborhood} - {c.street} {c.number}</div>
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

function StatusBadge({ status }: { status: string }) {
  if (status === 'attended') return <span className="bg-emerald-100 text-emerald-850 text-[10px] font-black px-2.5 py-1 rounded-xl uppercase tracking-wider">Atendido</span>;
  if (status === 'not_attended') return <span className="bg-rose-100 text-rose-850 text-[10px] font-black px-2.5 py-1 rounded-xl uppercase tracking-wider">Não Atendido</span>;
  return <span className="bg-slate-100 text-slate-650 text-[10px] font-black px-2.5 py-1 rounded-xl uppercase tracking-wider">Pendente</span>;
}
