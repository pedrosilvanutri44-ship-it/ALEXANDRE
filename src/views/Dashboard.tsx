import React from 'react';
import { useStore } from '../store';
import { startOfMonth, isSameDay, parseISO } from 'date-fns';
import { Users, CalendarCheck, TrendingUp, DollarSign, Target, Fuel, Wrench } from 'lucide-react';
import { cn } from '../lib/utils';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export function Dashboard() {
  const { clients, visits, orders, goals, fuelEntries, maintenanceEntries } = useStore();
  
  const today = new Date();
  const startOfCurrentMonth = startOfMonth(today);

  // Calculations
  const totalClients = clients.length;
  
  const todayVisits = visits.filter(v => v.date === today.toISOString().split('T')[0]);
  const attendedVisits = todayVisits.filter(v => v.status === 'attended').length;
  
  const monthOrders = orders.filter(o => new Date(o.date) >= startOfCurrentMonth);
  const totalSoldMonth = monthOrders.reduce((sum, order) => sum + order.amount, 0);

  const monthFuel = fuelEntries
    .filter(f => new Date(f.date) >= startOfCurrentMonth)
    .reduce((sum, f) => sum + f.amount, 0);

  const monthMaintenance = maintenanceEntries
    .filter(f => new Date(f.date) >= startOfCurrentMonth)
    .reduce((sum, f) => sum + f.amount, 0);

  const monthCommission = totalSoldMonth * (goals.commissionRate / 100);
  const goalProgress = Math.min(100, Math.round((totalSoldMonth / goals.monthlyGoal) * 100));

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-6">
      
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

        <MetricCard 
          icon={<Fuel className="w-5 h-5 text-rose-500" />}
          label="Gasolina"
          value={formatCurrency(monthFuel)}
        />

        <MetricCard 
          icon={<Wrench className="w-5 h-5 text-orange-500" />}
          label="Manutenção"
          value={formatCurrency(monthMaintenance)}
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
      
    </div>
  );
}

function MetricCard({ 
  label, value, icon, className, subtitle, valueClass 
}: { 
  label: string; value: string; icon: React.ReactNode; className?: string; subtitle?: string; valueClass?: string 
}) {
  return (
    <div className={cn("bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col", className)}>
      <div className="flex items-center gap-2 mb-3">
        <div className="p-2 bg-slate-50/10 rounded-lg">{icon}</div>
        <span className="text-sm font-medium opacity-80">{label}</span>
      </div>
      <div className={cn("text-2xl font-bold mt-auto tracking-tight", valueClass)}>{value}</div>
      {subtitle && <div className="text-xs mt-1 opacity-70">{subtitle}</div>}
    </div>
  );
}
