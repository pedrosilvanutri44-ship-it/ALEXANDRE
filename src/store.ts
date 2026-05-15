import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

export interface Client {
  id: string;
  name: string;
  responsible: string;
  whatsapp: string;
  neighborhood: string;
  street: string;
  number: string;
  notes: string;
  createdAt: string;
}

export type VisitStatus = 'pending' | 'attended' | 'not_attended';

export interface Visit {
  id: string;
  clientId: string;
  date: string; // YYYY-MM-DD
  status: VisitStatus;
}

export type PaymentMethod = 'dinheiro' | 'boleto';

export interface Order {
  id: string;
  clientId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
}

export interface FuelEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
}

export interface MaintenanceEntry {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
}

export interface AppState {
  clients: Client[];
  visits: Visit[];
  orders: Order[];
  fuelEntries: FuelEntry[];
  maintenanceEntries: MaintenanceEntry[];
  goals: {
    monthlyGoal: number;
    commissionRate: number; // percentage, e.g. 10
    fuelExpense: number; // legacy/fixed
  };
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => void;
  importClients: (clients: Omit<Client, 'id' | 'createdAt'>[]) => void;
  updateClient: (id: string, client: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  clearClients: () => void;
  
  addVisit: (visit: Omit<Visit, 'id'>) => void;
  updateVisitStatus: (id: string, status: VisitStatus) => void;
  deleteVisit: (id: string) => void;
  clearDayVisits: (date: string) => void;
  
  addOrder: (order: Omit<Order, 'id'>) => void;
  
  addFuelEntry: (amount: number, date: string) => void;
  deleteFuelEntry: (id: string) => void;

  addMaintenanceEntry: (amount: number, date: string, description: string) => void;
  deleteMaintenanceEntry: (id: string) => void;

  updateGoals: (goals: Partial<AppState['goals']>) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      clients: [],
      visits: [],
      orders: [],
      fuelEntries: [],
      maintenanceEntries: [],
      goals: {
        monthlyGoal: 135000,
        commissionRate: 10,
        fuelExpense: 0,
      },
      addClient: (client) =>
        set((state) => ({
          clients: [
            ...state.clients,
            { ...client, id: uuidv4(), createdAt: new Date().toISOString() },
          ],
        })),
      importClients: (newClients) =>
        set((state) => ({
          clients: [
            ...state.clients,
            ...newClients.map(c => ({ ...c, id: uuidv4(), createdAt: new Date().toISOString() }))
          ],
        })),
      updateClient: (id, client) =>
        set((state) => ({
          clients: state.clients.map((c) => (c.id === id ? { ...c, ...client } : c)),
        })),
      deleteClient: (id) =>
        set((state) => ({
          clients: state.clients.filter((c) => c.id !== id),
          // Also cleanup related data
          visits: state.visits.filter((v) => v.clientId !== id),
          orders: state.orders.filter((o) => o.clientId !== id),
        })),
      clearClients: () =>
        set(() => ({
          clients: [],
          visits: [],
          orders: [],
        })),
      addVisit: (visit) =>
        set((state) => ({
          visits: [...state.visits, { ...visit, id: uuidv4() }],
        })),
      updateVisitStatus: (id, status) =>
        set((state) => ({
          visits: state.visits.map((v) => (v.id === id ? { ...v, status } : v)),
        })),
      deleteVisit: (id) =>
        set((state) => ({
          visits: state.visits.filter((v) => v.id !== id),
        })),
      clearDayVisits: (date) =>
        set((state) => ({
          visits: state.visits.filter((v) => v.date !== date),
        })),
      addOrder: (order) =>
        set((state) => ({
          orders: [...state.orders, { ...order, id: uuidv4() }],
        })),
      addFuelEntry: (amount, date) =>
        set((state) => ({
          fuelEntries: [...state.fuelEntries, { id: uuidv4(), amount, date }],
        })),
      deleteFuelEntry: (id) =>
        set((state) => ({
          fuelEntries: state.fuelEntries.filter((e) => e.id !== id),
        })),
      addMaintenanceEntry: (amount, date, description) =>
        set((state) => ({
          maintenanceEntries: [...state.maintenanceEntries, { id: uuidv4(), amount, date, description }],
        })),
      deleteMaintenanceEntry: (id) =>
        set((state) => ({
          maintenanceEntries: state.maintenanceEntries.filter((e) => e.id !== id),
        })),
      updateGoals: (goals) =>
        set((state) => ({ goals: { ...state.goals, ...goals } })),
    }),
    {
      name: 'vendedor-pro-storage',
    }
  )
);
