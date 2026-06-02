import React, { useState, useMemo } from 'react';
import { useStore, Client, Order, DEFAULT_CITIES, DEFAULT_NEIGHBORHOODS } from '../store';
import { startOfMonth, isSameDay, parseISO, differenceInDays, format } from 'date-fns';
import { Users, CalendarCheck, TrendingUp, DollarSign, Target, Fuel, Wrench, Tag, MapPin, AlertTriangle, ChevronDown, Award, Plus, X, Trash2, Download } from 'lucide-react';
import { cn } from '../lib/utils';
import { bairros } from '../constants';
import { motion, AnimatePresence } from 'motion/react';

export function Dashboard() {
  const { 
    clients, 
    visits, 
    orders, 
    goals, 
    fuelEntries, 
    maintenanceEntries, 
    cities, 
    neighborhoods, 
    weeklyPromotion,
    weeklyPromotions,
    addFuelEntry,
    deleteFuelEntry,
    addMaintenanceEntry,
    deleteMaintenanceEntry
  } = useStore();
  
  const today = new Date();
  const startOfCurrentMonth = startOfMonth(today);
  const todayStr = format(today, 'yyyy-MM-dd');

  // States for adding/editing fuel and maintenance entries
  const [activeModal, setActiveModal] = useState<'fuel' | 'maintenance' | null>(null);
  const [fuelAmount, setFuelAmount] = useState('');
  const [fuelDate, setFuelDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const [maintenanceAmount, setMaintenanceAmount] = useState('');
  const [maintenanceDescription, setMaintenanceDescription] = useState('');
  const [maintenanceDate, setMaintenanceDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const [isDownloading, setIsDownloading] = useState(false);
  const [activePromoIdx, setActivePromoIdx] = useState(0);

  const activePromos = useMemo(() => {
    if (weeklyPromotions && weeklyPromotions.length > 0) return weeklyPromotions;
    return weeklyPromotion ? [weeklyPromotion] : [];
  }, [weeklyPromotions, weeklyPromotion]);

  const downloadPromoImage = async (imageUrl: string, title: string) => {
    setIsDownloading(true);
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `promocao_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'semana'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      // Fallback
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `promocao_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'semana'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloading(false);
    }
  };

  // Handler functions
  const handleAddFuel = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(fuelAmount);
    if (!isNaN(parsedAmount) && parsedAmount > 0) {
      addFuelEntry(parsedAmount, fuelDate);
      setFuelAmount('');
    }
  };

  const handleAddMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(maintenanceAmount);
    if (!isNaN(parsedAmount) && parsedAmount > 0) {
      addMaintenanceEntry(parsedAmount, maintenanceDate, maintenanceDescription.trim() || 'Manutenção');
      setMaintenanceAmount('');
      setMaintenanceDescription('');
    }
  };

  const safeCities = cities && cities.length > 0 ? cities : DEFAULT_CITIES;
  const safeNeighborhoods = neighborhoods && neighborhoods.length > 0 ? neighborhoods : DEFAULT_NEIGHBORHOODS;

  // Calculations
  const currentYearMonth = format(today, 'yyyy-MM');
  const totalClients = clients.length;
  
  const todayVisits = visits.filter(v => v.date === todayStr);
  const attendedVisits = todayVisits.filter(v => v.status === 'attended').length;
  
  const monthOrders = orders.filter(o => o.date.startsWith(currentYearMonth));
  const totalSoldMonth = monthOrders.reduce((sum, order) => sum + order.amount, 0);

  const monthFuel = fuelEntries
    .filter(f => f.date.startsWith(currentYearMonth))
    .reduce((sum, f) => sum + f.amount, 0);

  const monthMaintenance = maintenanceEntries
    .filter(f => f.date.startsWith(currentYearMonth))
    .reduce((sum, f) => sum + f.amount, 0);

  const currentMonthFuelList = useMemo(() => {
    return fuelEntries
      .filter(f => f.date.startsWith(currentYearMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [fuelEntries, currentYearMonth]);

  const currentMonthMaintenanceList = useMemo(() => {
    return maintenanceEntries
      .filter(m => m.date.startsWith(currentYearMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [maintenanceEntries, currentYearMonth]);

  const monthCommission = totalSoldMonth * (goals.commissionRate / 100);
  const goalProgress = Math.min(100, Math.round((totalSoldMonth / goals.monthlyGoal) * 100));

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  // --- POSITIVAÇÃO & INATIVIDADE DE CLIENTES ---
  const inactivityMetrics = useMemo(() => {
    let yellowCount = 0;
    let redCount = 0;
    const yellowClients: Client[] = [];
    const redClients: Client[] = [];

    clients.forEach(c => {
      const clientOrders = orders.filter(o => o.clientId === c.id);
      let lastPurchaseDateStr = c.createdAt || new Date().toISOString();

      if (clientOrders.length > 0) {
        const sorted = [...clientOrders].sort((a, b) => b.date.substring(0, 10).localeCompare(a.date.substring(0, 10)));
        lastPurchaseDateStr = sorted[0].date;
      }

      const lastDate = parseISO(lastPurchaseDateStr.substring(0, 10));
      const daysSince = differenceInDays(today, lastDate);

      if (daysSince >= 60) {
        redCount++;
        redClients.push(c);
      } else if (daysSince >= 30) {
        yellowCount++;
        yellowClients.push(c);
      }
    });

    return { yellowCount, redCount, yellowClients, redClients };
  }, [clients, orders]);

  // --- NEIGHBORHOOD ANALYTICS STATES ---
  const [selectedCityId, setSelectedCityId] = useState<string>(() => {
    return safeCities.length > 0 ? safeCities[0].id : 'legacy';
  });

  const citySelectionOptions = useMemo(() => {
    const list = [...safeCities];
    if (list.length === 0) {
      return [{ id: 'legacy', name: 'Bairros Padrão (Sem Cidade)' }];
    }
    return list;
  }, [safeCities]);

  // Handle case where custom cities were added and 'legacy' is no longer appropriate
  React.useEffect(() => {
    if (safeCities.length > 0 && selectedCityId === 'legacy') {
      setSelectedCityId(safeCities[0].id);
    }
  }, [safeCities, selectedCityId]);

  // Compute analytics based on the selected city
  const neighborhoodDataList = useMemo(() => {
    const isLegacy = selectedCityId === 'legacy';
    
    // Get neighborhoods we care about
    let activeNeighs: { id: string, name: string }[] = [];
    if (isLegacy) {
      activeNeighs = bairros.map(b => ({ id: b, name: b }));
    } else {
      activeNeighs = safeNeighborhoods.filter(n => n.cityId === selectedCityId);
    }

    // Accumulate metrics
    const list = activeNeighs.map(neigh => {
      // Find clients belonging to this neighborhood
      const neighClients = clients.filter(c => {
        if (isLegacy) {
          return c.neighborhood === neigh.name;
        } else {
          return c.neighborhoodId === neigh.id;
        }
      });

      const clientCount = neighClients.length;

      // Find sales made to these clients
      const neighOrders = orders.filter(o => neighClients.some(c => c.id === o.clientId));
      const salesVolume = neighOrders.reduce((sum, o) => sum + o.amount, 0);

      return {
        id: neigh.id,
        name: neigh.name,
        clientCount,
        salesVolume
      };
    });

    // Sort by sales descending for ranking
    return list.sort((a, b) => b.salesVolume - a.salesVolume);
  }, [selectedCityId, safeNeighborhoods, clients, orders]);

  const maxSalesInNeigh = useMemo(() => {
    const volumes = neighborhoodDataList.map(n => n.salesVolume);
    return Math.max(...volumes, 1);
  }, [neighborhoodDataList]);

  return (
    <div className="space-y-6 pb-24">

      {/* PROMOÇÃO DA SEMANA BANNER CARD */}
      {activePromos.length > 0 && (() => {
        const currentPromo = activePromos[Math.min(activePromoIdx, activePromos.length - 1)] || activePromos[0];
        if (!currentPromo) return null;
        
        return (
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-3xl p-5 text-white shadow-lg overflow-hidden relative border border-amber-400">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <Tag className="w-36 h-36 -mr-10 -mt-10 rotate-12" />
            </div>
            
            <div className="relative z-10 flex flex-col md:flex-row gap-4 items-center">
              {currentPromo.imageUrl && (
                <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-white/20 shadow-md">
                  <img referrerPolicy="no-referrer" src={currentPromo.imageUrl} alt="Promo Banner" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex-1 space-y-1 text-center md:text-left min-w-0">
                <span className="inline-flex py-0.5 px-2 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider">
                  🔥 Promoção da Semana! ({activePromoIdx + 1}/{activePromos.length})
                </span>
                <h3 className="font-extrabold text-lg leading-tight tracking-tight truncate">{currentPromo.title}</h3>
                <p className="text-xs text-white/95 font-medium leading-relaxed max-w-md line-clamp-2">{currentPromo.description}</p>
                {currentPromo.validUntil && (
                  <p className="text-[10px] font-bold text-amber-100 flex items-center justify-center md:justify-start gap-1 pt-1">
                    📅 Válido até: {currentPromo.validUntil.split('-').reverse().join('/')}
                  </p>
                )}
              </div>
              {currentPromo.imageUrl && (
                <div className="w-full md:w-auto flex shrink-0 justify-center md:justify-end mt-2 md:mt-0">
                  <button
                    type="button"
                    id="btn-download-promo-img"
                    onClick={() => downloadPromoImage(currentPromo.imageUrl!, currentPromo.title)}
                    disabled={isDownloading}
                    className="w-full md:w-auto px-4 py-2.5 bg-white hover:bg-amber-50 text-orange-600 disabled:opacity-75 font-black text-[11px] uppercase tracking-wider rounded-2xl shadow-xl hover:shadow-2xl hover:scale-103 active:scale-97 transition-all cursor-pointer flex items-center justify-center gap-2"
                    title="Baixar imagem da promoção para compartilhar"
                  >
                    <Download className={cn("w-4 h-4 text-orange-600", isDownloading && "animate-bounce")} />
                    <span>{isDownloading ? 'Baixando...' : 'Baixar Imagem'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Carousel navigation indicators */}
            {activePromos.length > 1 && (
              <div className="mt-4 pt-3 border-t border-white/20 flex flex-row items-center justify-between text-[11px] font-bold z-10 relative">
                <button
                  type="button"
                  onClick={() => setActivePromoIdx((prev) => (prev - 1 + activePromos.length) % activePromos.length)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                >
                  ◄ Anterior
                </button>
                
                {/* Dots indicator */}
                <div className="flex gap-1.5 items-center">
                  {activePromos.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setActivePromoIdx(dotIdx)}
                      className={cn(
                        "w-2 h-2 rounded-full transition-all cursor-pointer",
                        dotIdx === activePromoIdx ? "bg-white scale-125" : "bg-white/40 hover:bg-white/60"
                      )}
                      title={`Promoção ${dotIdx + 1}`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setActivePromoIdx((prev) => (prev + 1) % activePromos.length)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                >
                  Próxima ▶
                </button>
              </div>
            )}
          </div>
        );
      })()}
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4">
        <MetricCard 
          icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
          label="Vendido no Mês"
          value={formatCurrency(totalSoldMonth)}
          className="col-span-2 bg-[#0f172a] text-white"
          valueClass="text-emerald-400 text-3xl"
        />
        
        <MetricCard 
          icon={<Target className="w-5 h-5 text-blue-500" />}
          label="Meta Atingida"
          value={`${goalProgress}%`}
          subtitle={`de ${formatCurrency(goals.monthlyGoal)}`}
        />
        
        <MetricCard 
          icon={<TrendingUp className="w-5 h-5 text-amber-500" />}
          label="Comissão Mês"
          value={formatCurrency(monthCommission)}
        />
        
        <MetricCard 
          icon={<Users className="w-5 h-5 text-indigo-500" />}
          label="Total Clientes"
          value={totalClients.toString()}
        />

        {/* COMPACT MONITORAMENTO DE INATIVIDADE CARD */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-semibold text-slate-700 truncate">Inatividade</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-auto">
            <div className="bg-amber-50/70 border border-amber-100/50 p-1 rounded-xl text-center">
              <span className="text-[8px] font-bold text-amber-700 block leading-none">30 d</span>
              <span className="text-xs font-extrabold text-amber-700 mt-0.5 block">{inactivityMetrics.yellowCount}</span>
            </div>
            <div className="bg-rose-50/75 border border-rose-100/50 p-1 rounded-xl text-center">
              <span className="text-[8px] font-bold text-rose-700 block leading-none">60 d</span>
              <span className="text-xs font-extrabold text-rose-700 mt-0.5 block">{inactivityMetrics.redCount}</span>
            </div>
          </div>
        </div>

        <MetricCard 
          icon={<Fuel className="w-5 h-5 text-rose-500" />}
          label="Gasolina"
          value={formatCurrency(monthFuel)}
          onAddClick={() => setActiveModal('fuel')}
        />

        <MetricCard 
          icon={<Wrench className="w-5 h-5 text-orange-500" />}
          label="Manutenção"
          value={formatCurrency(monthMaintenance)}
          onAddClick={() => setActiveModal('maintenance')}
        />
        
        <MetricCard 
          icon={<CalendarCheck className="w-5 h-5 text-teal-500" />}
          label="Visitas de Hoje"
          value={`${attendedVisits} / ${todayVisits.length}`}
          className="col-span-2"
        />
      </div>

      {/* Progress Bar */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex justify-between items-end mb-2">
          <h3 className="font-semibold text-slate-800">Progresso da Meta</h3>
          <span className="text-sm font-medium text-slate-500">
            Falta {formatCurrency(Math.max(0, goals.monthlyGoal - totalSoldMonth))}
          </span>
        </div>
        <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-1000 ease-out"
            style={{ width: `${goalProgress}%` }}
          />
        </div>
      </div>


      {/* DASHBOARD DE CLIENTES POR BAIRRO */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-50 pb-3">
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-indigo-500" /> Vendas e Clientes por Bairro
            </h3>
            <p className="text-[11px] text-slate-400">Distribuição geográfica de faturamentos</p>
          </div>
          
          {/* City Selector */}
          <div className="relative">
            <select
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:ring-1 focus:ring-indigo-500 text-slate-600 appearance-none pr-8 cursor-pointer"
              value={selectedCityId}
              onChange={e => setSelectedCityId(e.target.value)}
            >
              {citySelectionOptions.map(opt => <option key={opt.id} value={opt.id}>{opt.name}</option>)}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Neighborhood metrics ranked */}
        <div className="space-y-4 pt-1">
          {neighborhoodDataList.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 font-medium">
              Nenhum bairro cadastrado para esta localidade. Configure nas Configurações!
            </div>
          ) : (
            <div className="space-y-3">
              {neighborhoodDataList.map((neigh, index) => {
                const percentage = Math.min(100, Math.round((neigh.salesVolume / maxSalesInNeigh) * 100));
                
                return (
                  <div key={neigh.name} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      {/* Name / Ranking Badge */}
                      <div className="flex items-center gap-1.5 font-bold text-slate-700">
                        {index === 0 && <Award className="w-3.5 h-3.5 text-amber-500" />}
                        <span className="text-slate-400">#{index + 1}</span>
                        <span>{neigh.name}</span>
                        <span className="bg-slate-100 text-slate-500 text-[9px] font-semibold px-1 rounded-md">
                          {neigh.clientCount} {neigh.clientCount === 1 ? 'cliente' : 'clientes'}
                        </span>
                      </div>
                      {/* Sales total */}
                      <span className="font-extrabold text-slate-800">
                        {formatCurrency(neigh.salesVolume)}
                      </span>
                    </div>

                    {/* Progress slider bar */}
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden flex">
                      <div 
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          index === 0 
                            ? "bg-gradient-to-r from-indigo-500 to-indigo-600" 
                            : "bg-slate-400"
                        )}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modais de Gasolina e Manutenção */}
      <AnimatePresence>
        {activeModal !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            {/* Modal Content */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] z-10 border border-slate-100"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "p-2.5 rounded-2xl",
                    activeModal === 'fuel' ? "bg-rose-50 text-rose-500" : "bg-orange-50 text-orange-500"
                  )}>
                    {activeModal === 'fuel' ? <Fuel className="w-6 h-6" /> : <Wrench className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg text-slate-800">
                      {activeModal === 'fuel' ? 'Combustível do Mês' : 'Manutenção do Mês'}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      {activeModal === 'fuel' 
                        ? `Total acumulado: ${formatCurrency(monthFuel)}`
                        : `Total acumulado: ${formatCurrency(monthMaintenance)}`
                      }
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="p-1 px-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition-all cursor-pointer flex items-center justify-center border border-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form & List Scrollable Body */}
              <div className="overflow-y-auto flex-1 space-y-6 pr-1">
                
                {/* Form to Add */}
                <form 
                  onSubmit={activeModal === 'fuel' ? handleAddFuel : handleAddMaintenance}
                  className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-100"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    💸 Novo Lançamento
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 block">Valor (R$)</label>
                      <input 
                        type="number"
                        step="0.01"
                        required
                        placeholder="R$ 0,00"
                        value={activeModal === 'fuel' ? fuelAmount : maintenanceAmount}
                        onChange={e => activeModal === 'fuel' ? setFuelAmount(e.target.value) : setMaintenanceAmount(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-semibold text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 block">Data</label>
                      <input 
                        type="date"
                        required
                        value={activeModal === 'fuel' ? fuelDate : maintenanceDate}
                        onChange={e => activeModal === 'fuel' ? setFuelDate(e.target.value) : setMaintenanceDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium text-xs text-slate-700"
                      />
                    </div>
                  </div>

                  {activeModal === 'maintenance' && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 block">Descrição</label>
                      <input 
                        type="text"
                        placeholder="Ex: Troca de óleo, Freios"
                        value={maintenanceDescription}
                        onChange={e => setMaintenanceDescription(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium text-xs text-slate-700"
                      />
                    </div>
                  )}

                  <button 
                    type="submit"
                    className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all text-center cursor-pointer"
                  >
                    <Plus className="w-4.5 h-4.5" /> Registrar Gasto
                  </button>
                </form>

                {/* Histórico entries list */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    📋 Lançamentos do Mês 
                    <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {activeModal === 'fuel' ? currentMonthFuelList.length : currentMonthMaintenanceList.length}
                    </span>
                  </h4>

                  {activeModal === 'fuel' ? (
                    currentMonthFuelList.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-400 font-medium bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                        Nenhum combustível registrado este mês.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[170px] overflow-y-auto pr-1">
                        {currentMonthFuelList.map((entry) => (
                          <div 
                            key={entry.id} 
                            className="bg-white hover:bg-slate-50 border border-slate-100 p-3 rounded-2xl flex items-center justify-between shadow-xs transition-colors"
                          >
                            <div className="flex flex-col">
                              <span className="text-xs font-extrabold text-slate-800">
                                {formatCurrency(entry.amount)}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {entry.date.split('-').reverse().join('/')}
                              </span>
                            </div>
                            <button 
                              type="button"
                              onClick={() => deleteFuelEntry(entry.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                              title="Excluir lançamento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    currentMonthMaintenanceList.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-400 font-medium bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                        Nenhuma manutenção registrada este mês.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[170px] overflow-y-auto pr-1">
                        {currentMonthMaintenanceList.map((entry) => (
                          <div 
                            key={entry.id} 
                            className="bg-white hover:bg-slate-50 border border-slate-100 p-3 rounded-2xl flex items-center justify-between shadow-xs transition-colors"
                          >
                            <div className="flex flex-col">
                              <span className="text-xs font-extrabold text-slate-800">
                                {formatCurrency(entry.amount)}
                              </span>
                              <span className="text-[10px] text-slate-600 font-medium truncate max-w-[200px]">
                                {entry.description}
                              </span>
                              <span className="text-[9px] text-slate-400 font-medium">
                                {entry.date.split('-').reverse().join('/')}
                              </span>
                            </div>
                            <button 
                              type="button"
                              onClick={() => deleteMaintenanceEntry(entry.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                              title="Excluir lançamento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  )}

                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
    </div>
  );
}

function MetricCard({ 
  label, value, icon, className, subtitle, valueClass, onAddClick 
}: { 
  label: string; 
  value: string; 
  icon: React.ReactNode; 
  className?: string; 
  subtitle?: string; 
  valueClass?: string;
  onAddClick?: () => void;
}) {
  return (
    <div 
      className={cn(
        "bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col relative", 
        onAddClick ? "cursor-pointer hover:border-slate-300 hover:shadow-md transition-all active:scale-[0.99]" : "",
        className
      )}
      onClick={onAddClick}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-slate-50/10 rounded-lg">{icon}</div>
          <span className="text-sm font-semibold text-slate-500">{label}</span>
        </div>
        {onAddClick && (
          <button 
            type="button"
            className="w-7 h-7 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 transition-all flex items-center justify-center font-bold text-lg border border-slate-100"
            onClick={(e) => {
              e.stopPropagation();
              onAddClick();
            }}
          >
            +
          </button>
        )}
      </div>
      <div className={cn("text-2xl font-extrabold mt-auto tracking-tight text-slate-800", valueClass)}>{value}</div>
      {subtitle && <div className="text-xs mt-1 opacity-70 text-slate-400">{subtitle}</div>}
    </div>
  );
}
