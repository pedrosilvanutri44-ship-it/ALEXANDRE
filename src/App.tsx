import { useState, useEffect } from 'react';
import { useStore } from './store';
import { Dashboard } from './views/Dashboard';
import { Agenda } from './views/Agenda';
import { Clients } from './views/Clients';
import { Orders } from './views/Orders';
import { Menu } from './views/Menu';
import { Login } from './views/Login';
import { MobileLayout, Tab as LayoutTab } from './components/MobileLayout';
import { AdminPanel } from './views/AdminPanel';
import { Bell, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { createVendedorLogin } from './lib/supabase';

export default function App() {
  const [activeTab, setActiveTab] = useState<LayoutTab>('dashboard');
  const { clients, currentUser, setCurrentUser } = useStore();
  const notifications = useStore(state => state.notifications);
  
  const [activeToast, setActiveToast] = useState<{ id: string; title: string; body: string } | null>(null);
  const [prevNotiCount, setPrevNotiCount] = useState(notifications?.length || 0);

  // Auto-cria o administrador 'adm2ms' no Supabase se não existir
  useEffect(() => {
    const seedInitialAccounts = async () => {
      try {
        await createVendedorLogin('adm2ms', '046270', true);
      } catch (err) {
        console.warn('Silent registration failed for "adm2ms". Username might already exist.', err);
      }
    };
    seedInitialAccounts();
  }, []);

  // Sync / refresh current session variables and seed structures for existing logged-in users on boot
  useEffect(() => {
    if (currentUser) {
      setCurrentUser(currentUser);
    }
  }, []);

  // Periodic automatic sync with Supabase (every 30 seconds) to ensure multi-device sync
  useEffect(() => {
    if (!currentUser) return;

    // Pull from Supabase immediately on boot / login
    const triggerSync = async () => {
      try {
        const state = useStore.getState();
        await state.syncWithSupabase();
      } catch (err) {
        console.warn('Silent startup pull sync failed', err);
      }
    };
    triggerSync();

    const interval = setInterval(async () => {
      try {
        const state = useStore.getState();
        await state.syncWithSupabase();
      } catch (err) {
        console.warn('Periodic pull sync failed', err);
      }
    }, 30000); // 30 seconds interval

    return () => clearInterval(interval);
  }, [currentUser]);

  // Ask for native browser notifications permissions on app startup or user login
  useEffect(() => {
    if (currentUser) {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'default') {
          Notification.requestPermission();
        }
      }
    }
  }, [currentUser]);

  // Handle active slide-down toast notification triggers
  useEffect(() => {
    if (notifications && notifications.length > prevNotiCount) {
      const latest = notifications[0];
      if (latest && !latest.read) {
        const ageMs = Date.now() - new Date(latest.timestamp).getTime();
        // Trigger only if published in the last 15 seconds (avoid popup spam on mount/history sync)
        if (ageMs < 15000) {
          setActiveToast({
            id: latest.id,
            title: latest.title,
            body: latest.body
          });

          // Auto-hide the popup banner after 7 seconds
          const timer = setTimeout(() => {
            setActiveToast(null);
          }, 7000);
          return () => clearTimeout(timer);
        }
      }
    }
    setPrevNotiCount(notifications?.length || 0);
  }, [notifications, prevNotiCount]);

  useEffect(() => {
    const state = useStore.getState();
    if (!state.cities || state.cities.length === 0) {
      const cityRgId = 'city-rg';
      const cityPelId = 'city-pel';
      const citySjnId = 'city-sjn';

      const defaultCities = [
        { id: cityRgId, name: 'RIO GRANDE' },
        { id: cityPelId, name: 'PELOTAS' },
        { id: citySjnId, name: 'SÃO JOSÉ DO NORTE' }
      ];

      const defaultNeighborhoods = [
        // Rio Grande
        ...[
          "América", "Barra", "Bernadeth", "Boa Vista", "Bolaxa", "Bosque", "Buchholz",
          "Carreiros", "Cassino", "Castelo Branco", "Centro", "Cidade de Águeda",
          "Cidade Nova", "Cohab 1", "Cohab 2", "Getúlio Vargas", "Hidráulica",
          "Humaitá", "Jardim do Sol", "Junção", "Lagoa", "Lar Gaúcho", "Mangueira",
          "Miguel de Castro Moreira", "Nossa Senhora de Fátima", "Parque", "Parque Coelho",
          "Parque Guanabara", "Parque Marinha", "Parque São Pedro", "Povo Novo", "Prado",
          "Profilurb", "Querência", "Recreio", "Rural", "Santa Rita de Cássia", "Santa Rosa",
          "Santa Tereza", "Santos Dumont", "São João", "São Miguel", "São Paulo", "Senandes",
          "Sítio Santa Cruz", "Trevo", "Vila da Quinta", "Vila Maria", "Vila Militar", "Zona Portuária"
        ].map((name, i) => ({ id: `rg-${i}`, name, cityId: cityRgId })),
        // Pelotas
        ...[
          "Centro", "Areal", "Fragata", "Três Vendas", "Laranjal", "Porto", 
          "Guabiroba", "Cohab", "Colina Verde", "Recanto de Portugal", "Bairros Gerais", "Rural"
        ].map((name, i) => ({ id: `pel-${i}`, name, cityId: cityPelId })),
        // São José do Norte
        ...[
          "Centro", "Altos do Norte", "Areias", "Promorar", "Bairro do Farol", "Tamandaré", 
          "Garibaldi", "Vila Guarida", "Rural"
        ].map((name, i) => ({ id: `sjn-${i}`, name, cityId: citySjnId }))
      ];

      useStore.setState({
        cities: defaultCities,
        neighborhoods: defaultNeighborhoods
      });
    }
  }, []);

  useEffect(() => {
    // One-time migration to distribute creation dates of existing clients if they all share the exact same day (e.g. they were all imported today)
    if (clients.length > 0) {
      const dates = clients.map(c => c.createdAt ? c.createdAt.split('T')[0] : '');
      const uniqueDates = Array.from(new Set(dates.filter(Boolean)));
      const todayStr = new Date().toISOString().split('T')[0];
      if (uniqueDates.length === 1 && uniqueDates[0] === todayStr) {
        const updatedClients = clients.map((c, index) => {
          let pastDays = 0;
          if (index % 10 === 0) pastDays = 65; // High Alert (+60 days)
          else if (index % 10 === 1) pastDays = 75; // High Alert (+60 days)
          else if (index % 10 === 2) pastDays = 35; // Medium Alert (+30 days)
          else if (index % 10 === 3) pastDays = 45; // Medium Alert (+30 days)
          else if (index % 10 === 4) pastDays = 18; // Inactive (+15 days)
          else pastDays = 5;

          const pastDate = new Date();
          pastDate.setDate(pastDate.getDate() - pastDays);
          return {
            ...c,
            createdAt: pastDate.toISOString()
          };
        });
        useStore.setState({ clients: updatedClients });
      }
    }
  }, [clients]);

  if (!currentUser) {
    return <Login onLoginSuccess={setCurrentUser} />;
  }

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  const isAdmin = currentUser.toLowerCase() === 'adm2ms';

  if (isAdmin) {
    return <AdminPanel onLogout={handleLogout} />;
  }

  return (
    <>
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ y: -120, opacity: 0, scale: 0.92 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -120, opacity: 0, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            onClick={() => {
              setActiveTab('dashboard');
              setActiveToast(null);
            }}
            className="fixed top-5 left-4 right-4 z-[9999] max-w-sm sm:max-w-md mx-auto bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 p-4 rounded-[24px] shadow-[0_12px_40px_rgba(0,0,0,0.4)] text-white cursor-pointer hover:border-emerald-500/30 transition-all active:scale-[0.98]"
          >
            <div className="flex gap-3.5 items-start">
              {/* App Icon/Design Badge */}
              <div className="relative flex-shrink-0">
                <div className="p-2.5 bg-emerald-500 rounded-2xl shadow-[0_4px_12px_rgba(16,185,129,0.30)]">
                  <Bell className="w-5 h-5 text-white animate-bounce" />
                </div>
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
              </div>

              {/* Message Details */}
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-emerald-400 tracking-wider uppercase">Vendedor Pro</span>
                  <span className="text-[9px] text-slate-400 font-medium font-mono">• agora mesmo</span>
                </div>
                <h4 className="text-sm font-black text-white truncate mt-0.5">{activeToast.title}</h4>
                <p className="text-xs text-slate-300 font-medium mt-0.5 line-clamp-2 leading-relaxed">{activeToast.body}</p>
              </div>

              {/* Dismiss Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveToast(null);
                }}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {/* Slide down visual indicator bar */}
            <div className="absolute bottom-0 left-6 right-6 h-1 bg-emerald-500 rounded-full shadow-[0_2px_8px_rgba(16,185,129,0.4)] animate-pulse" />
          </motion.div>
        )}
      </AnimatePresence>

      <MobileLayout activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'agenda' && <Agenda />}
        {activeTab === 'clientes' && <Clients />}
        {activeTab === 'pedidos' && <Orders />}
        {activeTab === 'menu' && <Menu onLogout={handleLogout} />}
      </MobileLayout>
    </>
  );
}
