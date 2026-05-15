import React, { useState } from 'react';
import { Target, TrendingUp, Settings, ChevronRight, Fuel, Calculator, Edit2, Check, X, Plus, Trash2, Calendar, DownloadCloud, Wrench, Upload, FileText, Users, Download } from 'lucide-react';
import { cn } from '../lib/utils';
import { useStore } from '../store';
import { startOfMonth, endOfMonth, isSameDay, isWithinInterval, parseISO, format, startOfWeek, endOfWeek, eachWeekOfInterval, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { rawClientsData } from '../initialData';
import { v4 as uuidv4 } from 'uuid';

export function Menu() {
  const [activeSection, setActiveSection] = useState<'metas' | 'comissao' | 'config' | 'gasolina' | 'manutencao' | 'resumo' | null>(null);

  if (activeSection === 'metas') return <MetasView onBack={() => setActiveSection(null)} />;
  if (activeSection === 'comissao') return <ComissaoView onBack={() => setActiveSection(null)} />;
  if (activeSection === 'config') return <ConfigView onBack={() => setActiveSection(null)} />;
  if (activeSection === 'gasolina') return <GasolinaView onBack={() => setActiveSection(null)} />;
  if (activeSection === 'manutencao') return <ManutencaoView onBack={() => setActiveSection(null)} />;
  if (activeSection === 'resumo') return <ResumoSemanalView onBack={() => setActiveSection(null)} />;

  return (
    <div className="space-y-4 pt-4">
      <h2 className="text-xl font-bold text-slate-800 mb-6 px-2">Mais Opções</h2>
      
      <MenuButton icon={<Target className="text-blue-500" />} label="Minhas Metas" onClick={() => setActiveSection('metas')} />
      <MenuButton icon={<TrendingUp className="text-emerald-500" />} label="Comissão e Ganhos" onClick={() => setActiveSection('comissao')} />
      <MenuButton icon={<FileText className="text-blue-600" />} label="Resumo Semanal de Vendas" onClick={() => setActiveSection('resumo')} />
      <MenuButton icon={<Fuel className="text-rose-500" />} label="Gastos com Gasolina" onClick={() => setActiveSection('gasolina')} />
      <MenuButton icon={<Wrench className="text-orange-500" />} label="Manutenção de Carro" onClick={() => setActiveSection('manutencao')} />
      <MenuButton icon={<Settings className="text-slate-500" />} label="Configurações" onClick={() => setActiveSection('config')} />
    </div>
  );
}

function MenuButton({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between active:scale-[0.98] transition-all">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-slate-50 rounded-xl">{icon}</div>
        <span className="font-semibold text-slate-800">{label}</span>
      </div>
      <ChevronRight className="w-5 h-5 text-slate-300" />
    </button>
  );
}

function BackHeader({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <div className="flex items-center mb-6">
      <button onClick={onBack} className="p-2 -ml-2 text-slate-400 hover:text-slate-600">
        <ChevronRight className="w-6 h-6 rotate-180" />
      </button>
      <h2 className="text-xl font-bold text-slate-800 ml-2">{title}</h2>
    </div>
  );
}

// -----------------------------------------------------
// Gasolina View
// -----------------------------------------------------
function GasolinaView({ onBack }: { onBack: () => void }) {
  const { fuelEntries, addFuelEntry, deleteFuelEntry } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [amount, setAmount] = useState('');
  
  const today = new Date();
  const monthEntries = fuelEntries
    .filter(f => isWithinInterval(parseISO(f.date), { start: startOfMonth(today), end: endOfMonth(today) }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
  const total = monthEntries.reduce((sum, f) => sum + f.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount.replace(',', '.')))) return alert('Valor inválido!');
    
    addFuelEntry(Number(amount.replace(',', '.')), today.toISOString().split('T')[0]);
    setIsAdding(false);
    setAmount('');
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-6">
      <BackHeader title="Gastos com Gasolina" onBack={onBack} />
      
      <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 flex flex-col items-center justify-center relative overflow-hidden">
        <Fuel className="w-24 h-24 text-rose-500/10 absolute -right-4 -bottom-4" />
        <div className="text-sm font-medium text-rose-800 mb-1 relative z-10">TOTAL GASTO (MÊS)</div>
        <div className="text-4xl font-bold text-rose-600 relative z-10">{formatCurrency(total)}</div>
      </div>

      <div className="flex justify-between items-center px-1">
        <h3 className="font-semibold text-slate-800">Histórico do Mês</h3>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1 text-sm font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" /> Adicionar
        </button>
      </div>

      <div className="space-y-3 pb-safe">
        {monthEntries.length === 0 && (
          <div className="text-center py-6 text-slate-400 text-sm">Nenhum gasto registrado este mês.</div>
        )}
        {monthEntries.map(entry => (
          <div key={entry.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
               <div className="bg-rose-50 p-2 rounded-lg text-rose-500"><Fuel className="w-5 h-5"/></div>
               <div>
                  <div className="font-bold text-slate-800">{formatCurrency(entry.amount)}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                     <Calendar className="w-3 h-3" /> {format(parseISO(entry.date), "dd 'de' MMM", { locale: ptBR })}
                  </div>
               </div>
            </div>
            <button onClick={() => deleteFuelEntry(entry.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors">
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[100] bg-white flex flex-col pt-safe"
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white">
              <h2 className="text-lg font-semibold text-slate-800">Adicionar Gasto</h2>
              <button onClick={() => setIsAdding(false)} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-600 block text-center">Valor do Abastecimento</label>
                <input 
                  autoFocus
                  required 
                  type="text" 
                  inputMode="decimal" 
                  placeholder="0,00"
                  className="w-full py-4 text-4xl font-bold text-center bg-slate-50 rounded-2xl border-2 border-transparent focus:border-rose-200 focus:bg-rose-50 text-rose-600 placeholder:text-rose-200 outline-none transition-all" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} 
                />
              </div>

              <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-lg mt-auto">
                Salvar Gasto
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// -----------------------------------------------------
// Manutencao View
// -----------------------------------------------------
function ManutencaoView({ onBack }: { onBack: () => void }) {
  const { maintenanceEntries, addMaintenanceEntry, deleteMaintenanceEntry } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  
  const today = new Date();
  const monthEntries = maintenanceEntries
    .filter(f => isWithinInterval(parseISO(f.date), { start: startOfMonth(today), end: endOfMonth(today) }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
  const total = monthEntries.reduce((sum, f) => sum + f.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount.replace(',', '.')))) return alert('Valor inválido!');
    if (!description.trim()) return alert('Informe uma descrição!');
    
    addMaintenanceEntry(Number(amount.replace(',', '.')), today.toISOString().split('T')[0], description);
    setIsAdding(false);
    setAmount('');
    setDescription('');
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-6">
      <BackHeader title="Manutenção de Carro" onBack={onBack} />
      
      <div className="bg-orange-50 p-6 rounded-3xl border border-orange-100 flex flex-col items-center justify-center relative overflow-hidden">
        <Wrench className="w-24 h-24 text-orange-500/10 absolute -right-4 -bottom-4" />
        <div className="text-sm font-medium text-orange-800 mb-1 relative z-10">TOTAL MANUTENÇÃO (MÊS)</div>
        <div className="text-4xl font-bold text-orange-600 relative z-10">{formatCurrency(total)}</div>
      </div>

      <div className="flex justify-between items-center px-1">
        <h3 className="font-semibold text-slate-800">Histórico do Mês</h3>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1 text-sm font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" /> Adicionar
        </button>
      </div>

      <div className="space-y-3 pb-safe">
        {monthEntries.length === 0 && (
          <div className="text-center py-6 text-slate-400 text-sm">Nenhuma manutenção registrada este mês.</div>
        )}
        {monthEntries.map(entry => (
          <div key={entry.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
               <div className="bg-orange-50 p-2 rounded-lg text-orange-500"><Wrench className="w-5 h-5"/></div>
               <div>
                  <div className="font-bold text-slate-800">{formatCurrency(entry.amount)}</div>
                  <div className="text-xs text-slate-700 font-medium">{entry.description}</div>
                  <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-1">
                     <Calendar className="w-3 h-3" /> {format(parseISO(entry.date), "dd 'de' MMM", { locale: ptBR })}
                  </div>
               </div>
            </div>
            <button onClick={() => deleteMaintenanceEntry(entry.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors">
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[100] bg-white flex flex-col pt-safe"
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white">
              <h2 className="text-lg font-semibold text-slate-800">Nova Manutenção</h2>
              <button onClick={() => setIsAdding(false)} className="p-2 -mr-2 text-slate-400 hover:bg-slate-50 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-600 block">Descrição</label>
                  <input 
                    autoFocus
                    required 
                    type="text" 
                    placeholder="Ex: Troca de óleo, Pneus..."
                    className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-medium"
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-600 block text-center">Valor</label>
                  <input 
                    required 
                    type="text" 
                    inputMode="decimal" 
                    placeholder="0,00"
                    className="w-full py-4 text-4xl font-bold text-center bg-slate-50 rounded-2xl border-2 border-transparent focus:border-orange-200 focus:bg-orange-50 text-orange-600 placeholder:text-orange-200 outline-none transition-all" 
                    value={amount} 
                    onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} 
                  />
                </div>
              </div>

              <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-semibold rounded-xl text-center shadow-lg shadow-emerald-200 active:bg-emerald-600 transition-all text-lg mt-auto">
                Salvar Manutenção
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
// -----------------------------------------------------
// Resumo Semanal View
// -----------------------------------------------------
function ResumoSemanalView({ onBack }: { onBack: () => void }) {
  const { orders, clients, goals } = useStore();
  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const today = new Date();
  const weeks = eachWeekOfInterval({
    start: subMonths(today, 1),
    end: today
  }, { weekStartsOn: 1 }).reverse();

  const weeklyData = weeks.map(weekStart => {
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const weekOrders = orders.filter(o => {
      const orderDate = parseISO(o.date);
      return isWithinInterval(orderDate, { start: weekStart, end: weekEnd });
    });

    const totalRevenue = weekOrders.reduce((sum, o) => sum + o.amount, 0);
    const totalProfit = totalRevenue * (goals.commissionRate / 100);
    
    const customers = Array.from(new Set(weekOrders.map(o => {
      const client = clients.find(c => c.id === o.clientId);
      return client ? client.name : 'Cliente Desconhecido';
    })));

    return {
      weekStart,
      weekEnd,
      totalRevenue,
      totalProfit,
      customers,
      weekOrders
    };
  }).filter(w => w.totalRevenue > 0);

  const handleDownload = (data: any) => {
    const dateRange = `${format(data.weekStart, 'dd/MM')} a ${format(data.weekEnd, 'dd/MM')}`;
    
    let content = `RESUMO SEMANAL - ${dateRange}\n`;
    content += `============================================================\n`;
    content += `FATURAMENTO TOTAL: ${formatCurrency(data.totalRevenue)}\n`;
    content += `LUCRO (COMISSÃO): ${formatCurrency(data.totalProfit)}\n`;
    content += `TOTAL DE CLIENTES: ${data.customers.length}\n`;
    content += `============================================================\n\n`;
    
    content += `DETALHAMENTO DE VENDAS:\n`;
    content += `DATA       | VALOR      | CLIENTE\n`;
    content += `-----------|------------|------------------------------------\n`;
    
    data.weekOrders.sort((a: any, b: any) => parseISO(a.date).getTime() - parseISO(b.date).getTime()).forEach((o: any) => {
      const client = clients.find(c => c.id === o.clientId);
      const name = client ? client.name : 'Desconhecido';
      const date = format(parseISO(o.date), 'dd/MM/yyyy');
      const value = formatCurrency(o.amount).padEnd(10);
      content += `${date} | ${value} | ${name}\n`;
    });

    content += `\n============================================================\n`;
    content += `Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Resumo_Semanal_${format(data.weekStart, 'yyyy_MM_dd')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <BackHeader title="Resumo Semanal" onBack={onBack} />
      
      <div className="space-y-4 pb-10">
        {weeklyData.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            <Calculator className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>Nenhuma venda registrada nas últimas semanas.</p>
          </div>
        )}

        {weeklyData.map((data, idx) => (
          <div key={idx} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Semana {format(data.weekStart, 'dd/MM')} - {format(data.weekEnd, 'dd/MM')}
              </span>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleDownload(data)}
                  className="bg-white p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 transition-colors"
                  title="Baixar Resumo"
                >
                  <Download className="w-4 h-4" />
                </button>
                <div className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                  {data.customers.length} Clientes
                </div>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <div className="text-xs text-slate-400 mb-1">Faturamento</div>
                  <div className="text-xl font-bold text-slate-800">{formatCurrency(data.totalRevenue)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-emerald-600/60 mb-1">Lucro (Comissão)</div>
                  <div className="text-xl font-black text-emerald-600">{formatCurrency(data.totalProfit)}</div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest flex items-center gap-2">
                  <Users className="w-3 h-3" /> Clientes da Semana
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.customers.map((name, i) => (
                    <span key={i} className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MetasView({ onBack }: { onBack: () => void }) {
  const { goals, orders, updateGoals } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const [newGoal, setNewGoal] = useState(goals.monthlyGoal.toString());

  const handleSave = () => {
    updateGoals({ monthlyGoal: Number(newGoal) });
    setIsEditing(false);
  };
  
  const monthOrders = orders.filter(o => new Date(o.date) >= startOfMonth(new Date()));
  const totalSoldMonth = monthOrders.reduce((sum, order) => sum + order.amount, 0);

  const goalProgress = Math.min(100, (totalSoldMonth / goals.monthlyGoal) * 100);
  const remaining = Math.max(0, goals.monthlyGoal - totalSoldMonth);

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-6">
      <BackHeader title="Minhas Metas" onBack={onBack} />
      
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center">
        <div className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-2">Meta Mensal</div>
        
        {isEditing ? (
          <div className="flex items-center justify-center gap-2 mt-2">
            <input 
              type="number" 
              value={newGoal} 
              onChange={e => setNewGoal(e.target.value)}
              className="text-2xl font-bold bg-transparent text-center w-36 border-b-2 border-emerald-500 outline-none pb-1"
              autoFocus
            />
            <button onClick={handleSave} className="p-2 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200">
              <Check className="w-5 h-5" />
            </button>
            <button onClick={() => { setIsEditing(false); setNewGoal(goals.monthlyGoal.toString()); }} className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200">
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <div className="text-4xl font-bold text-slate-800">{formatCurrency(goals.monthlyGoal)}</div>
            <button onClick={() => setIsEditing(true)} className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-full transition-colors ml-[-40px] translate-x-12">
              <Edit2 className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      <div className="bg-[#0f172a] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex justify-between items-end mb-4">
            <div>
              <div className="text-sm font-medium text-slate-400 mb-1">Total Vendido</div>
              <div className="text-3xl font-bold text-emerald-400">{formatCurrency(totalSoldMonth)}</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{goalProgress.toFixed(1)}%</div>
            </div>
          </div>
          
          <div className="h-3 bg-white/10 rounded-full overflow-hidden mb-4">
            <div 
              className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-1000"
              style={{ width: `${goalProgress}%` }}
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-300 bg-white/5 p-3 rounded-xl">
             <Target className="w-4 h-4 text-emerald-400" />
             <span>Faltam <strong className="text-white">{formatCurrency(remaining)}</strong> para bater a meta.</span>
          </div>
        </div>
      </div>
      
    </div>
  );
}

// -----------------------------------------------------
// Comissão View
// -----------------------------------------------------
function ComissaoView({ onBack }: { onBack: () => void }) {
  const { goals, orders, fuelEntries, maintenanceEntries } = useStore();
  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const monthOrders = orders.filter(o => new Date(o.date) >= startOfMonth(new Date()));
  const totalSoldMonth = monthOrders.reduce((sum, order) => sum + order.amount, 0);
  
  const todayOrders = orders.filter(o => isSameDay(new Date(o.date), new Date()));
  const totalSoldDay = todayOrders.reduce((sum, order) => sum + order.amount, 0);

  const monthCommission = totalSoldMonth * (goals.commissionRate / 100);
  const dayCommission = totalSoldDay * (goals.commissionRate / 100);

  const actualFuelExpense = fuelEntries
    .filter(f => new Date(f.date) >= startOfMonth(new Date()))
    .reduce((sum, f) => sum + f.amount, 0);

  const actualMaintenanceExpense = maintenanceEntries
    .filter(f => new Date(f.date) >= startOfMonth(new Date()))
    .reduce((sum, f) => sum + f.amount, 0);

  const totalExpenses = actualFuelExpense + actualMaintenanceExpense;
  const netCommission = monthCommission - totalExpenses;

  return (
    <div className="space-y-6">
      <BackHeader title="Comissão e Ganhos" onBack={onBack} />
      
      <div className="bg-emerald-500 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="relative z-10 text-center">
          <div className="text-sm font-medium text-emerald-100 uppercase tracking-widest mb-1">Comissão Acumulada Mês</div>
          <div className="text-5xl font-bold tracking-tight">{formatCurrency(monthCommission)}</div>
          <div className="mt-2 text-emerald-100 text-sm">Taxa: {goals.commissionRate}%</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="text-xs text-slate-500 font-medium tracking-wide uppercase mb-1">Hoje</div>
          <div className="text-xl font-bold text-slate-800">{formatCurrency(dayCommission)}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="text-xs text-slate-500 font-medium tracking-wide uppercase mb-1">Líquido (Mês)</div>
          <div className={cn("text-xl font-bold", netCommission < 0 ? "text-rose-500" : "text-slate-800")}>
            {formatCurrency(netCommission)}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100 flex items-center gap-4">
          <div className="bg-white p-3 rounded-xl shrink-0"><Fuel className="text-rose-500 w-6 h-6" /></div>
          <div>
            <div className="text-sm font-medium text-rose-800 mb-1">Desconto: Gasolina (Mensal)</div>
            <div className="text-lg font-bold text-rose-600">-{formatCurrency(actualFuelExpense)}</div>
          </div>
        </div>

        <div className="bg-orange-50 p-5 rounded-2xl border border-orange-100 flex items-center gap-4">
          <div className="bg-white p-3 rounded-xl shrink-0"><Wrench className="text-orange-500 w-6 h-6" /></div>
          <div>
            <div className="text-sm font-medium text-orange-800 mb-1">Desconto: Manutenção (Mensal)</div>
            <div className="text-lg font-bold text-orange-600">-{formatCurrency(actualMaintenanceExpense)}</div>
          </div>
        </div>
      </div>
      
    </div>
  );
}

// -----------------------------------------------------
// Configurações View
// -----------------------------------------------------
function ConfigView({ onBack }: { onBack: () => void }) {
  const { goals, updateGoals, addClient, clearClients, importClients } = useStore();
  const [formData, setFormData] = useState({
    commissionRate: goals.commissionRate.toString()
  });
  const [confirmText, setConfirmText] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals({
      commissionRate: Number(formData.commissionRate)
    });
    alert('Configurações salvas!');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      try {
        const lines = text.split('\n');
        const newClients = [];
        
        // Skip header if it exists (simple check)
        const startIdx = lines[0].toLowerCase().includes('nome') ? 1 : 0;

        for (let i = startIdx; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Split by comma or semicolon
          const parts = line.split(/[;,]/);
          if (parts.length < 1) continue;

          newClients.push({
            name: parts[0]?.trim() || '',
            responsible: parts[1]?.trim() || '',
            whatsapp: parts[2]?.trim() || '',
            neighborhood: parts[3]?.trim() || '',
            street: parts[4]?.trim() || '',
            number: parts[5]?.trim() || '',
            notes: parts[6]?.trim() || ''
          });
        }

        if (newClients.length > 0) {
          importClients(newClients);
          alert(`${newClients.length} clientes importados com sucesso!`);
        } else {
          alert('Nenhum dado válido encontrado no CSV.');
        }
      } catch (err) {
        console.error(err);
        alert('Erro ao processar o arquivo CSV.');
      }
      
      // Reset input
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleImportLegacy = () => {
    if (!window.confirm('Tem certeza que deseja importar os clientes agora? Clientes já existentes não serão apagados.')) return;
    
    let count = 0;
    const lines = rawClientsData.split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      const [name, whatsapp, address] = line.split('\t');
      if (!address) continue;
      
      const parts = address.split(', ');
      let street = parts[0] || '';
      let number = parts[1] || '';
      let neighborhood = parts[2] || '';
      
      if (number.startsWith('Nº ')) {
         number = number.substring(3).trim();
      }

      addClient({
        name: name.trim(),
        responsible: '',
        whatsapp: whatsapp.trim() || '',
        neighborhood: neighborhood.trim(),
        street: street.trim(),
        number: number.trim(),
        notes: ''
      });
      count++;
    }
    
    alert(`Importação concluída! ${count} clientes adicionados.`);
  };

  const handleClearAll = () => {
    if (confirmText === 'CONFIRMAR') {
      clearClients();
      setShowClearConfirm(false);
      setConfirmText('');
      alert('Todos os dados foram excluídos.');
    } else {
      alert('Digite CONFIRMAR exatamente para prosseguir.');
    }
  };

  return (
    <div className="space-y-6">
      <BackHeader title="Configurações" onBack={onBack} />
      
      <form onSubmit={handleSubmit} className="space-y-5 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-800 border-b border-slate-50 pb-2 mb-2">Geral</h3>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700">Percentual de Comissão (%)</label>
          <input type="number" step="0.1"
            className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
            value={formData.commissionRate} onChange={(e) => setFormData({...formData, commissionRate: e.target.value})}
          />
        </div>

        <button type="submit" className="w-full py-4 mt-4 bg-slate-800 text-white font-semibold rounded-xl transition-all active:scale-[0.98]">
           Salvar Alterações
        </button>
      </form>
      
      <div className="space-y-4">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-bold text-slate-800">Importar Clientes (CSV)</div>
              <div className="text-xs text-slate-500">Selecione um arquivo .csv</div>
            </div>
            <label className="bg-emerald-50 text-emerald-600 p-3 rounded-xl hover:bg-emerald-100 transition-colors cursor-pointer">
              <Upload className="w-6 h-6" />
              <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
          <div className="text-[10px] text-slate-400 bg-slate-50 p-2 rounded-lg leading-relaxed">
            Format: Nome, Responsável, WhatsApp, Bairro, Rua, Número, Notas
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
             <div className="font-bold text-slate-800">Carga Inicial</div>
             <div className="text-xs text-slate-500">Importar lista padrão de clientes.</div>
          </div>
          <button type="button" onClick={handleImportLegacy} className="bg-indigo-50 text-indigo-600 p-3 rounded-xl hover:bg-indigo-100 transition-colors">
            <DownloadCloud className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100">
          <div className="flex items-center justify-between mb-4">
            <div>
               <div className="font-bold text-rose-800">Zona de Perigo</div>
               <div className="text-xs text-rose-500">Excluir todos os dados permanentemente.</div>
            </div>
            <button 
              type="button" 
              onClick={() => setShowClearConfirm(true)}
              className="bg-rose-100 text-rose-600 p-3 rounded-xl hover:bg-rose-200 transition-colors"
            >
              <Trash2 className="w-6 h-6" />
            </button>
          </div>

          <AnimatePresence>
            {showClearConfirm && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden space-y-3"
              >
                <div className="text-xs font-bold text-rose-600 uppercase mb-1">Digite CONFIRMAR para excluir tudo:</div>
                <div className="flex gap-2">
                  <input 
                    autoFocus
                    type="text"
                    className="flex-1 px-4 py-2 rounded-xl border border-rose-200 outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                    placeholder="CONFIRMAR"
                    value={confirmText}
                    onChange={e => setConfirmText(e.target.value)}
                  />
                  <button 
                    onClick={handleClearAll}
                    disabled={confirmText !== 'CONFIRMAR'}
                    className="px-4 py-2 bg-rose-600 text-white font-bold rounded-xl disabled:opacity-50"
                  >
                    Excluir
                  </button>
                  <button 
                    onClick={() => { setShowClearConfirm(false); setConfirmText(''); }}
                    className="px-4 py-2 bg-slate-200 text-slate-600 font-bold rounded-xl"
                  >
                    X
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
