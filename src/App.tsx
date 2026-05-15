import { useState, useEffect } from 'react';
import { useStore } from './store';
import { rawClientsData } from './initialData';
import { Dashboard } from './views/Dashboard';
import { Agenda } from './views/Agenda';
import { Clients } from './views/Clients';
import { Orders } from './views/Orders';
import { Menu } from './views/Menu';
import { MobileLayout, Tab as LayoutTab } from './components/MobileLayout';

export default function App() {
  const [activeTab, setActiveTab] = useState<LayoutTab>('dashboard');
  const { clients, addClient } = useStore();

  useEffect(() => {
    // Importa automaticamente apenas se a lista estiver vazia e uma flag não estiver setada
    if (clients.length === 0 && localStorage.getItem('has_imported_initial_clients') !== 'true') {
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
      if (count > 0) {
        localStorage.setItem('has_imported_initial_clients', 'true');
      }
    }
  }, [clients.length, addClient]);

  return (
    <MobileLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'dashboard' && <Dashboard />}
      {activeTab === 'agenda' && <Agenda />}
      {activeTab === 'clientes' && <Clients />}
      {activeTab === 'pedidos' && <Orders />}
      {activeTab === 'menu' && <Menu />}
    </MobileLayout>
  );
}
