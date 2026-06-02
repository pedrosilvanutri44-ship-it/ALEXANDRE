import { ReactNode } from 'react';
import { LayoutDashboard, Calendar, Users, ShoppingCart, MenuIcon, LogOut } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export type Tab = 'dashboard' | 'agenda' | 'clientes' | 'pedidos' | 'menu';

interface MobileLayoutProps {
  children: ReactNode;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onLogout?: () => void;
}

export function MobileLayout({ children, activeTab, onTabChange, onLogout }: MobileLayoutProps) {
  const tabs = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Resumo' },
    { id: 'agenda', icon: Calendar, label: 'Agenda' },
    { id: 'clientes', icon: Users, label: 'Clientes' },
    { id: 'pedidos', icon: ShoppingCart, label: 'Pedidos' },
    { id: 'menu', icon: MenuIcon, label: 'Mais' },
  ] as const;

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-slate-800 overflow-hidden font-sans">
      {/* Top Header */}
      <header className="bg-[#0f172a] text-white p-4 shadow-md z-10 flex-shrink-0 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">2'MS <span className="text-emerald-400">EMBALAGENS</span></h1>
        {onLogout && (
          <button 
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-700/50 hover:border-rose-900/40 text-xs font-bold transition-all active:scale-95 cursor-pointer text-slate-300"
            title="Sair do aplicativo"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto w-full max-w-2xl mx-auto pb-24 px-4 pt-4 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="min-h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full bg-white border-t border-slate-200 pb-safe z-50">
        <div className="max-w-2xl mx-auto flex justify-between items-center px-2 py-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id as Tab)}
                className={cn(
                  "flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200",
                  isActive ? "text-emerald-600 font-medium" : "text-slate-400 hover:bg-slate-50"
                )}
              >
                <div className="relative">
                  <Icon className={cn("w-6 h-6 mb-1 transition-all", isActive ? "stroke-[2.5px]" : "stroke-[2px]")} />
                  {isActive && (
                    <motion.div 
                      layoutId="nav-indicator"
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" 
                    />
                  )}
                </div>
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
