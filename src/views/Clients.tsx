import React, { useState, useEffect, useMemo } from 'react';
import { useStore, Client, DEFAULT_CITIES, DEFAULT_NEIGHBORHOODS } from '../store';
import { bairros } from '../constants';
import { Search, Plus, MapPin, Phone, Building2, UserCircle2, ChevronRight, X, AlertCircle, Calendar, Tag, Check, HelpCircle, SlidersHorizontal } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { differenceInDays, parseISO, format } from 'date-fns';

const STATUS_LABELS = [
  'Comprou',
  'Não Retornou',
  'Retornou'
];

const PROFILE_LABELS = [
  'Aniversário',
  'Antigo',
  'Chamou Cliente',
  'Transferido'
];

const LABELS_OPTIONS = [...PROFILE_LABELS, ...STATUS_LABELS];

const WEEKDAYS_OPTIONS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

export function Clients() {
  const { clients, addClient, updateClient, deleteClient, visits, orders } = useStore();
  const [search, setSearch] = useState('');
  const [inactiveFilter, setInactiveFilter] = useState<'all' | '15' | '30' | '60'>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedLabelFilter, setSelectedLabelFilter] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedVisitDayFilter, setSelectedVisitDayFilter] = useState<string | null>(null);
  const [selectedNeighborhoodFilter, setSelectedNeighborhoodFilter] = useState<string | null>(null);

  const today = new Date();

  // Helper to compute inactivity status
  const getInactivityInfo = (client: Client) => {
    const clientOrders = orders.filter(o => o.clientId === client.id);
    let lastPurchaseDateStr = client.createdAt || new Date().toISOString();
    let hasOrder = false;

    if (clientOrders.length > 0) {
      const sorted = [...clientOrders].sort((a, b) => b.date.substring(0, 10).localeCompare(a.date.substring(0, 10)));
      lastPurchaseDateStr = sorted[0].date;
      hasOrder = true;
    }

    const lastDate = parseISO(lastPurchaseDateStr.substring(0, 10));
    const daysSince = differenceInDays(today, lastDate);

    let status: 'active' | 'warning' | 'critical' = 'active';
    if (daysSince >= 60) {
      status = 'critical'; // Red 🟥
    } else if (daysSince >= 30) {
      status = 'warning'; // Yellow 🟡
    }

    return {
      daysSince,
      status,
      hasOrder,
      lastDateFormatted: lastPurchaseDateStr.includes('T') ? lastPurchaseDateStr.split('T')[0] : lastPurchaseDateStr
    };
  };

  // Function to check if a client was attended in the last 15 days or is newly registered
  const wasAttendedRecently = (client: Client) => {
    const clientVisits = visits.filter(v => v.clientId === client.id && v.status === 'attended');
    const clientOrders = orders.filter(o => o.clientId === client.id);

    const hasRecentVisit = clientVisits.some(v => differenceInDays(today, parseISO(v.date.substring(0, 10))) <= 15);
    const hasRecentOrder = clientOrders.some(o => differenceInDays(today, parseISO(o.date.substring(0, 10))) <= 15);

    if (hasRecentVisit || hasRecentOrder) {
      return true;
    }

    // Default to active if they were registered less than 15 days ago
    const createdDate = parseISO((client.createdAt || '').substring(0, 10) || format(new Date(), 'yyyy-MM-dd'));
    const daysSinceCreation = differenceInDays(today, createdDate);
    return daysSinceCreation < 15;
  };

  const filtered = useMemo(() => {
    return clients.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                            c.neighborhood.toLowerCase().includes(search.toLowerCase()) ||
                            (c.responsible && c.responsible.toLowerCase().includes(search.toLowerCase()));
      
      const matchesLabel = !selectedLabelFilter || (c.labels && c.labels.includes(selectedLabelFilter));
      
      const matchesVisitDay = !selectedVisitDayFilter || (c.visitDays && c.visitDays.includes(selectedVisitDayFilter));
      
      const matchesNeighborhood = !selectedNeighborhoodFilter || c.neighborhood === selectedNeighborhoodFilter;
      
      let matchesInactive = true;
      if (inactiveFilter === '15') {
        matchesInactive = !wasAttendedRecently(c);
      } else if (inactiveFilter === '30') {
        matchesInactive = getInactivityInfo(c).daysSince >= 30;
      } else if (inactiveFilter === '60') {
        matchesInactive = getInactivityInfo(c).daysSince >= 60;
      }

      return matchesSearch && matchesLabel && matchesInactive && matchesVisitDay && matchesNeighborhood;
    });
  }, [clients, search, inactiveFilter, selectedLabelFilter, selectedVisitDayFilter, selectedNeighborhoodFilter, visits, orders]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (inactiveFilter !== 'all') count++;
    if (selectedLabelFilter) count++;
    if (selectedVisitDayFilter) count++;
    if (selectedNeighborhoodFilter) count++;
    return count;
  }, [inactiveFilter, selectedLabelFilter, selectedVisitDayFilter, selectedNeighborhoodFilter]);

  const clearAllFilters = () => {
    setInactiveFilter('all');
    setSelectedLabelFilter(null);
    setSelectedVisitDayFilter(null);
    setSelectedNeighborhoodFilter(null);
  };

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por nome, bairro ou responsável..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-medium"
          />
        </div>
        
        {/* Toggle Filter Panel Button */}
        <button 
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          className={cn(
            "p-3 rounded-xl shadow-sm border transition-all shrink-0 flex items-center justify-center relative active:scale-95 cursor-pointer",
            isFilterOpen || activeFiltersCount > 0
              ? "bg-slate-900 border-transparent text-white"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          )}
        >
          <SlidersHorizontal className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white font-extrabold text-[9px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
              {activeFiltersCount}
            </span>
          )}
        </button>

        <button 
          onClick={() => setIsAdding(true)}
          className="p-3 bg-emerald-500 text-white rounded-xl shadow-sm shadow-emerald-200 hover:bg-emerald-600 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Advanced Filter Collapse Panel */}
      <AnimatePresence>
        {isFilterOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-white border border-slate-200/60 rounded-2xl shadow-md p-4 space-y-4"
          >
            {/* Filter Group: Inatividade */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Status de Inatividade (Positivação)</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setInactiveFilter('all')}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer",
                    inactiveFilter === 'all'
                      ? "bg-slate-900 border-transparent text-white shadow-sm"
                      : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  Todos Clientes
                </button>
                <button
                  type="button"
                  onClick={() => setInactiveFilter(inactiveFilter === '15' ? 'all' : '15')}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center flex items-center justify-center gap-1 cursor-pointer",
                    inactiveFilter === '15'
                      ? "bg-emerald-600 border-transparent text-white shadow-sm"
                      : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  +15 Dias Inativo
                </button>
                <button
                  type="button"
                  onClick={() => setInactiveFilter(inactiveFilter === '30' ? 'all' : '30')}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center flex items-center justify-center gap-1 cursor-pointer",
                    inactiveFilter === '30'
                      ? "bg-amber-500 border-transparent text-white shadow-sm"
                      : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  30 Dias s/ Compra
                </button>
                <button
                  type="button"
                  onClick={() => setInactiveFilter(inactiveFilter === '60' ? 'all' : '60')}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center flex items-center justify-center gap-1 cursor-pointer",
                    inactiveFilter === '60'
                      ? "bg-rose-500 border-transparent text-white shadow-sm"
                      : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  60 Dias s/ Compra
                </button>
              </div>
            </div>

            {/* Filter Group: Rótulos */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrar por Rótulo</span>
              <div className="flex flex-wrap gap-1.5">
                {LABELS_OPTIONS.map(lbl => {
                  const isSelected = selectedLabelFilter === lbl;
                  const isStatus = STATUS_LABELS.includes(lbl);
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setSelectedLabelFilter(isSelected ? null : lbl)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 cursor-pointer",
                        isSelected
                          ? (isStatus ? "bg-emerald-600 text-white border-transparent shadow-sm" : "bg-[#1e293b] text-white border-transparent shadow-sm")
                          : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      <Tag className="w-3 h-3 text-slate-400 shrink-0" />
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter Group: Dia de Visita (Rota) */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrar por Dia de Visita (Rota)</span>
              <div className="grid grid-cols-3 gap-1.5">
                {WEEKDAYS_OPTIONS.map(day => {
                  const isSelected = selectedVisitDayFilter === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedVisitDayFilter(isSelected ? null : day)}
                      className={cn(
                        "py-1.5 px-2 rounded-xl text-xs font-semibold transition-all border text-center flex items-center justify-center gap-1 cursor-pointer",
                        isSelected
                          ? "bg-indigo-600 border-transparent text-white shadow-sm"
                          : "bg-slate-50 border-slate-100/50 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{day.replace('-feira', '')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter Group: Região / Bairro */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrar por Bairro</span>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <select
                  value={selectedNeighborhoodFilter || ''}
                  onChange={(e) => setSelectedNeighborhoodFilter(e.target.value ? e.target.value : null)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer appearance-none"
                >
                  <option value="">Todos os Bairros...</option>
                  {bairros.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 w-0 h-0" />
              </div>
            </div>

            {/* Actions inside panel */}
            {activeFiltersCount > 0 && (
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-black text-rose-500 hover:text-rose-700 flex items-center gap-1 py-1 px-2.5 hover:bg-rose-50 rounded-lg transition-all"
                >
                  Limpar Todos os Filtros
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Filter Chips */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-1.5 py-1">
          {inactiveFilter !== 'all' && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all">
              <span>
                Inativo: {inactiveFilter === '15' ? '+15 dias' : `${inactiveFilter} dias`}
              </span>
              <button
                type="button"
                onClick={() => setInactiveFilter('all')}
                className="hover:bg-slate-300 p-0.5 rounded-full transition-all text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {selectedLabelFilter && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all">
              <Tag className="w-3 h-3 text-slate-400" />
              <span>{selectedLabelFilter}</span>
              <button
                type="button"
                onClick={() => setSelectedLabelFilter(null)}
                className="hover:bg-slate-300 p-0.5 rounded-full transition-all text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {selectedVisitDayFilter && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100/80 text-indigo-800 text-xs font-bold transition-all border border-indigo-200/40">
              <Calendar className="w-3 h-3 text-indigo-500" />
              <span>Rota: {selectedVisitDayFilter.replace('-feira', '')}</span>
              <button
                type="button"
                onClick={() => setSelectedVisitDayFilter(null)}
                className="hover:bg-indigo-200 p-0.5 rounded-full transition-all text-indigo-400 hover:text-indigo-700"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {selectedNeighborhoodFilter && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100/80 text-blue-800 text-xs font-bold transition-all border border-blue-200/40">
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              <span>Bairro: {selectedNeighborhoodFilter}</span>
              <button
                type="button"
                onClick={() => setSelectedNeighborhoodFilter(null)}
                className="hover:bg-blue-200 p-0.5 rounded-full transition-all text-blue-400 hover:text-blue-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-[11px] font-extrabold text-rose-500 hover:text-rose-700 transition-all px-1.5 py-1 hover:bg-rose-50 rounded-lg"
          >
            Limpar tudo
          </button>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-10 text-slate-400 bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
            {search || selectedLabelFilter || selectedVisitDayFilter || selectedNeighborhoodFilter
              ? 'Nenhum cliente atende aos filtros atuais.' 
              : (inactiveFilter === '15' 
                  ? 'Nenhum cliente inativo há mais de 15 dias.' 
                  : inactiveFilter === '30'
                    ? 'Nenhum cliente sem comprar há mais de 30 dias.'
                    : inactiveFilter === '60'
                      ? 'Nenhum cliente sem comprar há mais de 60 dias.'
                      : 'Nenhum cliente cadastrado ainda.')}
          </div>
        )}
        
        {filtered.map(client => {
          const inactivity = getInactivityInfo(client);
          return (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={client.id}
              onClick={() => setEditingClient(client)}
              className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-3 active:scale-[0.99] transition-all cursor-pointer hover:border-slate-200"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-slate-800 truncate">{client.name}</h4>
                    {/* Positivação Indicators */}
                    {inactivity.status === 'critical' && (
                      <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase shrink-0 animate-pulse">
                        🟥 INATIVO +60 DIAS
                      </span>
                    )}
                    {inactivity.status === 'warning' && (
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase shrink-0">
                        🟡 INATIVO +30 DIAS
                      </span>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {client.responsible && (
                      <span className="flex items-center gap-1 shrink-0"><UserCircle2 className="w-3.5 h-3.5" /> {client.responsible}</span>
                    )}
                    <span className="flex items-center gap-1 shrink-0"><MapPin className="w-3.5 h-3.5" /> {client.neighborhood}</span>
                    {client.visitDays && client.visitDays.length > 0 && (
                      <span className="flex items-center gap-1 shrink-0 text-emerald-600 font-medium">
                        <Calendar className="w-3.5 h-3.5" /> Visitas: {client.visitDays.map(d => d.replace('-feira', '')).join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 self-center shrink-0" />
              </div>

              {/* Tag / Labels Display on Row */}
              {client.labels && client.labels.length > 0 && (
                <div className="flex flex-wrap gap-1 border-t border-slate-50 pt-2">
                  {client.labels.map(l => {
                    const isStatus = STATUS_LABELS.includes(l);
                    return (
                      <span 
                        key={l} 
                        className={cn(
                          "inline-flex items-center gap-0.5 px-2 py-0.5 rounded border font-bold text-[9px] uppercase tracking-wider",
                          isStatus 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-150" 
                            : "bg-indigo-50 text-indigo-700 border-indigo-150"
                        )}
                      >
                        <Tag className="w-2.5 h-2.5" /> {l}
                      </span>
                    );
                  })}
                </div>
              )}
            </motion.div>
          );
        })}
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
  const storeState = useStore();
  const cities = storeState.cities && storeState.cities.length > 0 ? storeState.cities : DEFAULT_CITIES;
  const neighborhoods = storeState.neighborhoods && storeState.neighborhoods.length > 0 ? storeState.neighborhoods : DEFAULT_NEIGHBORHOODS;

  const [formData, setFormData] = useState({
    name: client?.name || '',
    responsible: client?.responsible || '',
    whatsapp: client?.whatsapp || '',
    neighborhood: client?.neighborhood || bairros[0],
    street: client?.street || '',
    number: client?.number || '',
    notes: client?.notes || '',
    visitDays: client?.visitDays || [] as string[],
    cityId: client?.cityId || '',
    neighborhoodId: client?.neighborhoodId || '',
    labels: client?.labels || [] as string[],
  });

  const [selectedCityId, setSelectedCityId] = useState(() => {
    if (client?.cityId) return client.cityId;
    if (client?.neighborhood) {
      const match = (neighborhoods || []).find(n => n.name.toLowerCase() === client.neighborhood.toLowerCase());
      if (match) return match.cityId;
    }
    if (cities && cities.length > 0) return cities[0].id;
    return '';
  });

  // Synchronize city components when selectedCityId changes
  useEffect(() => {
    if (cities && cities.length > 0 && selectedCityId) {
      const currentCity = cities.find(c => c.id === selectedCityId);
      const filteredN = (neighborhoods || []).filter(n => n.cityId === selectedCityId);
      
      setFormData(prev => {
        const existingNeighByName = prev.neighborhood
          ? filteredN.find(n => n.name.toLowerCase() === prev.neighborhood.toLowerCase())
          : null;

        const nextNeighId = filteredN.find(n => n.id === prev.neighborhoodId) 
          ? prev.neighborhoodId 
          : (existingNeighByName ? existingNeighByName.id : (filteredN.length > 0 ? filteredN[0].id : ''));
        
        const nextNeighName = filteredN.find(n => n.id === nextNeighId)?.name 
          || (filteredN.length > 0 ? filteredN[0].name : (currentCity?.name || prev.neighborhood));

        return {
          ...prev,
          cityId: selectedCityId,
          neighborhoodId: nextNeighId,
          neighborhood: nextNeighName
        };
      });
    }
  }, [selectedCityId, cities, neighborhoods]);

  // Handler for select neighborhood
  const handleNeighborhoodSelectChange = (id: string) => {
    const fn = (neighborhoods || []).find(n => n.id === id);
    if (fn) {
      setFormData(prev => ({
        ...prev,
        neighborhoodId: id,
        neighborhood: fn.name
      }));
    }
  };

  const toggleVisitDay = (day: string) => {
    setFormData(prev => {
      const exists = prev.visitDays.includes(day);
      const newDays = exists 
        ? prev.visitDays.filter(d => d !== day) 
        : [...prev.visitDays, day];
      return { ...prev, visitDays: newDays };
    });
  };

  const toggleLabel = (label: string) => {
    setFormData(prev => {
      const exists = prev.labels.includes(label);
      const newLabels = exists 
        ? prev.labels.filter(l => l !== label) 
        : [...prev.labels, label];
      return { ...prev, labels: newLabels };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.whatsapp) return alert('Nome e WhatsApp são obrigatórios!');
    onSave(formData);
  };

  const filteredNList = useMemo(() => {
    return (neighborhoods || []).filter(n => n.cityId === selectedCityId);
  }, [neighborhoods, selectedCityId]);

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
        
        {/* Name */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Nome da Empresa *</label>
          <div className="relative">
            <Building2 className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input required type="text" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium" 
              value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
        </div>

        {/* Responsible */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">Responsável</label>
          <div className="relative">
            <UserCircle2 className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input type="text" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium" 
              value={formData.responsible} onChange={e => setFormData({...formData, responsible: e.target.value})} />
          </div>
        </div>

        {/* WhatsApp */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600 block">WhatsApp *</label>
          <div className="relative">
            <Phone className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input required type="tel" className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium" 
              value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} />
          </div>
        </div>

        {/* City and Neighborhood selector */}
        {cities && cities.length > 0 ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-600 block">Cidade</label>
              <select 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium text-sm"
                value={selectedCityId}
                onChange={e => setSelectedCityId(e.target.value)}
              >
                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-600 block">Bairro de Visita</label>
              {filteredNList.length > 0 ? (
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium text-sm"
                  value={formData.neighborhoodId}
                  onChange={e => handleNeighborhoodSelectChange(e.target.value)}
                >
                  {filteredNList.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
                </select>
              ) : (
                <div className="w-full py-3 px-4 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">
                  Nenhum bairro cadastrado
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Backward compatibility legacy dropdown selector */
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-600 block">Bairro (Fallback)</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white appearance-none text-sm font-medium"
              value={formData.neighborhood} onChange={e => setFormData({...formData, neighborhood: e.target.value})}
            >
              {bairros.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        )}

        {/* Street & Number */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-1">
            <label className="text-sm font-medium text-slate-600 block">Rua</label>
            <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium" 
              value={formData.street} onChange={e => setFormData({...formData, street: e.target.value})} />
          </div>
          <div className="col-span-1 space-y-1">
            <label className="text-sm font-medium text-slate-600 block">Número</label>
            <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium" 
              value={formData.number} onChange={e => setFormData({...formData, number: e.target.value})} />
          </div>
        </div>

        {/* Days of Visita (Segunda a Sábado) */}
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <label className="text-sm font-semibold text-slate-700 block">Dias de Visita Programados</label>
          <p className="text-[11px] text-slate-400">Selecione todos os dias que atende este cliente:</p>
          <div className="grid grid-cols-3 gap-2">
            {WEEKDAYS_OPTIONS.map(day => {
              const isSelected = formData.visitDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleVisitDay(day)}
                  className={cn(
                    "py-2 px-1 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1",
                    isSelected 
                      ? "bg-slate-900 border-transparent text-white shadow-sm" 
                      : "bg-slate-50 border-slate-150 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  {day.replace('-feira', '')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Customer labels/Etiquetas */}
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <label className="text-sm font-semibold text-slate-700 block">Rótulos/Etiquetas</label>
          
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Perfil / Origem</span>
            <div className="flex flex-wrap gap-1.5">
              {PROFILE_LABELS.map(lbl => {
                const isSelected = formData.labels.includes(lbl);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleLabel(lbl)}
                    className={cn(
                      "py-1.5 px-3 rounded-full text-xs font-bold transition-all border flex items-center gap-1",
                      isSelected 
                        ? "bg-[#1e293b] border-transparent text-white shadow-sm" 
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Tag className="w-3 h-3" />
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Status do Atendimento</span>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_LABELS.map(lbl => {
                const isSelected = formData.labels.includes(lbl);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleLabel(lbl)}
                    className={cn(
                      "py-1.5 px-3 rounded-full text-xs font-bold transition-all border flex items-center gap-1",
                      isSelected 
                        ? "bg-emerald-600 border-transparent text-white shadow-sm" 
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Tag className="w-3 h-3" />
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Observation notes */}
        <div className="space-y-1 border-t border-slate-100 pt-3">
          <label className="text-sm font-medium text-slate-600 block">Observações</label>
          <textarea rows={3} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none resize-none text-sm font-medium" 
            value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
        </div>

        <div className="pt-4 flex gap-3">
          {onDelete && (
             <button type="button" onClick={onDelete} className="flex-1 py-4 bg-rose-50 text-rose-600 font-semibold rounded-xl text-center active:bg-rose-100 transition-colors">
               Excluir
             </button>
          )}
          <button type="submit" className="flex-[2] py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-sm font-bold">
            Salvar Cliente
          </button>
        </div>
      </form>
    </motion.div>
  );
}
