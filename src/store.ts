import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';
import { rawClientsData } from './initialData';
import { 
  upsertRemoteClient, 
  deleteRemoteClient, 
  upsertRemoteVenda, 
  deleteRemoteVenda, 
  insertAuditEvent, 
  getAllRemoteClients, 
  getAllRemoteVendas,
  getAllRemoteFinanceiros,
  upsertRemoteFinanceiro,
  deleteRemoteFinanceiro
} from './lib/supabase';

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
  visitDays?: string[]; // e.g., ['Segunda-feira', 'Terça-feira', ...]
  cityId?: string;
  neighborhoodId?: string;
  labels?: string[]; // e.g., ['Aniversário', 'Antigo', ...]
}

export interface City {
  id: string;
  name: string;
}

export interface Neighborhood {
  id: string;
  name: string;
  cityId: string;
}

export interface Promotion {
  title: string;
  description: string;
  validUntil: string;
  imageUrl?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  type: 'promotion' | 'system';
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
  currentUser: string | null;
  currentUserId: string | null;
  currentUserRole: string | null;
  userStores: {
    [username: string]: {
      clients: Client[];
      visits: Visit[];
      orders: Order[];
      fuelEntries: FuelEntry[];
      maintenanceEntries: MaintenanceEntry[];
      cities: City[];
      neighborhoods: Neighborhood[];
      weeklyPromotion: Promotion | null;
      weeklyPromotions?: Promotion[];
      goals: {
        monthlyGoal: number;
        commissionRate: number; // percentage, e.g. 10
        fuelExpense: number; // legacy/fixed
      };
    };
  };
  clients: Client[];
  visits: Visit[];
  orders: Order[];
  fuelEntries: FuelEntry[];
  maintenanceEntries: MaintenanceEntry[];
  cities: City[];
  neighborhoods: Neighborhood[];
  weeklyPromotion: Promotion | null;
  weeklyPromotions?: Promotion[];
  notifications: AppNotification[];
  goals: {
    monthlyGoal: number;
    commissionRate: number; // percentage, e.g. 10
    fuelExpense: number; // legacy/fixed
  };
  setCurrentUser: (username: string | null, id?: string | null, role?: string | null) => void;
  addClient: (client: Omit<Client, 'id' | 'createdAt'> & { createdAt?: string }) => void;
  importClients: (clients: (Omit<Client, 'id' | 'createdAt'> & { createdAt?: string })[]) => void;
  updateClient: (id: string, client: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  clearClients: () => void;
  
  addVisit: (visit: Omit<Visit, 'id'>) => void;
  updateVisitStatus: (id: string, status: VisitStatus) => void;
  deleteVisit: (id: string) => void;
  clearDayVisits: (date: string) => void;
  
  addOrder: (order: Omit<Order, 'id'>) => void;
  updateOrder: (id: string, updates: Partial<Order>) => void;
  deleteOrder: (id: string) => void;
  clearOrdersFromMonth: (yearMonth: string) => void;
  
  addFuelEntry: (amount: number, date: string) => void;
  deleteFuelEntry: (id: string) => void;

  addMaintenanceEntry: (amount: number, date: string, description: string) => void;
  deleteMaintenanceEntry: (id: string) => void;

  updateGoals: (goals: Partial<AppState['goals']>) => void;

  addCity: (name: string) => void;
  deleteCity: (id: string) => void;
  addNeighborhood: (name: string, cityId: string) => void;
  deleteNeighborhood: (id: string) => void;
  updatePromotion: (promo: Promotion | null, promos?: Promotion[]) => void;
  addNotification: (noti: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;
  importSales: (sales: {
    clientName: string;
    neighborhood: string;
    cityName: string;
    date: string; // YYYY-MM-DD
    amount: number;
    sellerName: string;
    paymentMethod?: PaymentMethod;
    notes?: string;
  }[]) => { successCount: number; errorCount: number; duplicatesCount: number; errors: string[] };
  syncWithSupabase: () => Promise<void>;
  reconcileLocalToSupabase: () => Promise<void>;
}

export const DEFAULT_CITIES = [
  { id: 'city-rg', name: 'RIO GRANDE' },
  { id: 'city-pel', name: 'PELOTAS' },
  { id: 'city-sjn', name: 'SÃO JOSÉ DO NORTE' }
];

export const DEFAULT_NEIGHBORHOODS = [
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
  ].map((name, i) => ({ id: `rg-${i}`, name, cityId: 'city-rg' })),
  // Pelotas
  ...[
    "Centro", "Areal", "Fragata", "Três Vendas", "Laranjal", "Porto", 
    "Guabiroba", "Cohab", "Colina Verde", "Recanto de Portugal", "Bairros Gerais", "Rural"
  ].map((name, i) => ({ id: `pel-${i}`, name, cityId: 'city-pel' })),
  // São José do Norte
  ...[
    "Centro", "Altos do Norte", "Areias", "Promorar", "Bairro do Farol", "Tamandaré", 
    "Garibaldi", "Vila Guarida", "Rural"
  ].map((name, i) => ({ id: `sjn-${i}`, name, cityId: 'city-sjn' }))
];

export function getParsedSeedClients(): Client[] {
  try {
    return rawClientsData.split('\n').map((line, idx) => {
      const tparts = line.split('\t');
      if (tparts.length < 2) return null;
      const name = tparts[0]?.trim() || '';
      const whatsapp = tparts[1]?.trim() || '';
      const addressStr = tparts[2]?.trim() || '';
      
      // Parse address: AV PELOTAS, Nº 1004 (CASA), MIGUEL DE CASTRO MOREIRA, RIO GRANDE/RS
      const addrParts = addressStr.split(',').map(p => p.trim());
      const street = addrParts[0] || '';
      const number = addrParts[1] || '';
      const neighborhood = addrParts[2] || '';
      const cityState = addrParts[3] || '';
      
      let cityId = 'city-rg'; // default RIO GRANDE
      if (cityState.toUpperCase().includes('PELOTAS')) {
        cityId = 'city-pel';
      } else if (cityState.toUpperCase().includes('SÃO JOSÉ DO NORTE') || cityState.toUpperCase().includes('NORTE')) {
        cityId = 'city-sjn';
      }

      // Find neighborhood match (case-insensitive)
      const normNeigh = neighborhood.toLowerCase();
      const foundNeigh = DEFAULT_NEIGHBORHOODS.find(
        n => {
          return n.cityId === cityId && n.name.toLowerCase() === normNeigh;
        }
      );
      const neighborhoodId = foundNeigh ? foundNeigh.id : undefined;

      return {
        id: `client-seed-${idx}`,
        name,
        responsible: name,
        whatsapp,
        neighborhood,
        street,
        number,
        notes: 'Carga inicial de clientes',
        createdAt: new Date().toISOString(),
        cityId,
        neighborhoodId,
        visitDays: [],
        labels: []
      };
    }).filter(Boolean) as Client[];
  } catch (error) {
    console.error('Error parsing seed clients:', error);
    return [];
  }
}

const syncUserStores = (state: AppState, updates: Partial<AppState>) => {
  const updatedUserStores = { ...state.userStores };
  if (state.currentUser) {
    const canonCurrent = state.currentUser.toLowerCase();
    
    // Get existing or initialize with default values
    const existingStore = updatedUserStores[canonCurrent] || {
      clients: state.clients || [],
      visits: state.visits || [],
      orders: state.orders || [],
      fuelEntries: state.fuelEntries || [],
      maintenanceEntries: state.maintenanceEntries || [],
      cities: state.cities && state.cities.length > 0 ? state.cities : DEFAULT_CITIES,
      neighborhoods: state.neighborhoods && state.neighborhoods.length > 0 ? state.neighborhoods : DEFAULT_NEIGHBORHOODS,
      weeklyPromotion: state.weeklyPromotion || null,
      weeklyPromotions: state.weeklyPromotions || [],
      goals: state.goals || {
        monthlyGoal: 135000,
        commissionRate: 10,
        fuelExpense: 0,
      }
    };

    updatedUserStores[canonCurrent] = {
      ...existingStore,
      ...('clients' in updates ? { clients: updates.clients! } : {}),
      ...('visits' in updates ? { visits: updates.visits! } : {}),
      ...('orders' in updates ? { orders: updates.orders! } : {}),
      ...('fuelEntries' in updates ? { fuelEntries: updates.fuelEntries! } : {}),
      ...('maintenanceEntries' in updates ? { maintenanceEntries: updates.maintenanceEntries! } : {}),
      ...('cities' in updates ? { cities: updates.cities! } : {}),
      ...('neighborhoods' in updates ? { neighborhoods: updates.neighborhoods! } : {}),
      ...('weeklyPromotion' in updates ? { weeklyPromotion: updates.weeklyPromotion! } : {}),
      ...('weeklyPromotions' in updates ? { weeklyPromotions: updates.weeklyPromotions! } : {}),
      ...('goals' in updates ? { goals: { ...existingStore.goals, ...updates.goals } } : {})
    };
  }
  return {
    ...updates,
    userStores: updatedUserStores
  };
};

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      currentUser: typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user') : null,
      currentUserId: typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_id') : null,
      currentUserRole: typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_role') : null,
      userStores: {},
      clients: [],
      visits: [],
      orders: [],
      fuelEntries: [],
      maintenanceEntries: [],
      cities: DEFAULT_CITIES,
      neighborhoods: DEFAULT_NEIGHBORHOODS,
      weeklyPromotion: null,
      weeklyPromotions: [],
      notifications: [],
      goals: {
        monthlyGoal: 135000,
        commissionRate: 10,
        fuelExpense: 0,
      },
      setCurrentUser: (username, id, role) =>
        set((state) => {
          const updatedUserStores = { ...state.userStores };
          
          if (state.currentUser) {
            const canonCurrent = state.currentUser.toLowerCase();
            updatedUserStores[canonCurrent] = {
              clients: state.clients || [],
              visits: state.visits || [],
              orders: state.orders || [],
              fuelEntries: state.fuelEntries || [],
              maintenanceEntries: state.maintenanceEntries || [],
              cities: state.cities && state.cities.length > 0 ? state.cities : DEFAULT_CITIES,
              neighborhoods: state.neighborhoods && state.neighborhoods.length > 0 ? state.neighborhoods : DEFAULT_NEIGHBORHOODS,
              weeklyPromotion: state.weeklyPromotion || null,
              weeklyPromotions: state.weeklyPromotions || [],
              goals: state.goals || {
                monthlyGoal: 135000,
                commissionRate: 10,
                fuelExpense: 0,
              },
            };
          }

          if (!username) {
            if (typeof localStorage !== 'undefined') {
              localStorage.removeItem('login_session_user');
              localStorage.removeItem('login_session_user_id');
              localStorage.removeItem('login_session_user_role');
            }
            return {
              currentUser: null,
              currentUserId: null,
              currentUserRole: null,
              userStores: updatedUserStores,
              clients: [],
              visits: [],
              orders: [],
              fuelEntries: [],
              maintenanceEntries: [],
              cities: DEFAULT_CITIES,
              neighborhoods: DEFAULT_NEIGHBORHOODS,
              weeklyPromotion: state.weeklyPromotion,
              weeklyPromotions: state.weeklyPromotions || [],
              notifications: state.notifications || [],
              goals: {
                monthlyGoal: 135000,
                commissionRate: 10,
                fuelExpense: 0,
              },
            };
          }

          const normalizedUser = username.toLowerCase();
          const resolvedId = id || state.currentUserId || (typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_id') : null);
          const resolvedRole = role || state.currentUserRole || (typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_role') : null);

          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('login_session_user', normalizedUser);
            if (resolvedId) localStorage.setItem('login_session_user_id', resolvedId);
            if (resolvedRole) localStorage.setItem('login_session_user_role', resolvedRole);
          }

          const userData = updatedUserStores[normalizedUser] || {
            clients: [],
            visits: [],
            orders: [],
            fuelEntries: [],
            maintenanceEntries: [],
            cities: DEFAULT_CITIES,
            neighborhoods: DEFAULT_NEIGHBORHOODS,
            weeklyPromotion: null,
            goals: {
              monthlyGoal: 135000,
              commissionRate: 10,
              fuelExpense: 0,
            },
          };

          // Auto-seed clients for user negao
          if (normalizedUser === 'negao') {
            if (!userData.clients || userData.clients.length === 0) {
              userData.clients = getParsedSeedClients();
            }
            if (!userData.orders) {
              userData.orders = [];
            }

            // Seed requested June 2026 sales for negao
            const jSales = [
              { clientName: 'LOJAS ROTANA', amount: 116.90, date: '2026-06-01' },
              { clientName: 'MARMITX DA LILI340', amount: 575.00, date: '2026-06-01' },
              { clientName: 'RAFAEL STEREZA', amount: 167.00, date: '2026-06-01' },
              { clientName: 'MARGARIDA MARGARIDA', amount: 167.00, date: '2026-06-01' },
              { clientName: 'ZK IDIOMAS', amount: 389.45, date: '2026-06-01' },
              { clientName: 'CCMAR FURG CARREIROS', amount: 3440.00, date: '2026-06-01' },
              { clientName: 'CCMAR PARANAGUA', amount: 830.40, date: '2026-06-01' }
            ];

            jSales.forEach((sale, i) => {
              let cl = userData.clients.find(c => c.name.toLowerCase() === sale.clientName.toLowerCase());
              if (!cl) {
                cl = {
                  id: `client-seed-negao-${i}-${uuidv4()}`,
                  name: sale.clientName,
                  responsible: sale.clientName,
                  whatsapp: '',
                  neighborhood: 'CENTRO',
                  street: '',
                  number: '',
                  notes: 'Cliente de venda histórica',
                  createdAt: `${sale.date}T12:00:00.000Z`,
                  cityId: 'city-rg',
                  neighborhoodId: 'rg-10', // Centro
                  visitDays: [],
                  labels: []
                };
                userData.clients.push(cl);
              }

              const hasOrder = userData.orders.some(
                o => o.clientId === cl!.id && o.date === sale.date && Math.abs(o.amount - sale.amount) < 0.01
              );
              if (!hasOrder) {
                userData.orders.push({
                  id: `order-seed-negao-${i}-${uuidv4()}`,
                  clientId: cl.id,
                  amount: sale.amount,
                  paymentMethod: 'boleto',
                  date: sale.date,
                  time: '12:00'
                });
              }
            });

            updatedUserStores[normalizedUser] = {
              ...userData,
              clients: userData.clients,
              orders: userData.orders
            };
          }

          // Garante que se o usuário existir mas as cidades/bairros estiverem vazias ou ausentes, usará os valores padrões
          const resolvedCities = userData.cities && userData.cities.length > 0 ? userData.cities : DEFAULT_CITIES;
          const resolvedNeighborhoods = userData.neighborhoods && userData.neighborhoods.length > 0 ? userData.neighborhoods : DEFAULT_NEIGHBORHOODS;

          return {
            currentUser: normalizedUser,
            userStores: updatedUserStores,
            ...userData,
            cities: resolvedCities,
            neighborhoods: resolvedNeighborhoods,
            weeklyPromotion: state.weeklyPromotion,
            weeklyPromotions: state.weeklyPromotions || (state.weeklyPromotion ? [state.weeklyPromotion] : []),
            notifications: state.notifications || [],
          };
        }),
      addClient: (client) =>
        set((state) => {
          const id = uuidv4();
          const targetClient: Client = { ...client, id, createdAt: client.createdAt || new Date().toISOString() };
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              await upsertRemoteClient({
                id,
                name: client.name,
                responsible: client.responsible || client.name,
                whatsapp: client.whatsapp || '',
                neighborhood: client.neighborhood || '',
                street: client.street || '',
                number: client.number || '',
                notes: client.notes || '',
                created_at: targetClient.createdAt,
                visit_days: client.visitDays || [],
                city_id: client.cityId,
                neighborhood_id: client.neighborhoodId,
                labels: client.labels || [],
                seller_name: activeUser
              });
            } catch (err) {
              console.warn('Silent sync error: client creation was offline but saved locally.', err);
            }
          })();

          return syncUserStores(state, {
            clients: [
              ...state.clients,
              targetClient
            ],
          });
        }),
      importClients: (newClients) =>
        set((state) => {
          const mapped = newClients.map(c => ({ ...c, id: uuidv4(), createdAt: c.createdAt || new Date().toISOString() }));
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              for (const c of mapped) {
                await upsertRemoteClient({
                  id: c.id,
                  name: c.name,
                  responsible: c.responsible || c.name,
                  whatsapp: c.whatsapp || '',
                  neighborhood: c.neighborhood || '',
                  street: c.street || '',
                  number: c.number || '',
                  notes: c.notes || '',
                  created_at: c.createdAt,
                  visit_days: c.visitDays || [],
                  city_id: c.cityId,
                  neighborhood_id: c.neighborhoodId,
                  labels: c.labels || [],
                  seller_name: activeUser
                });
              }
            } catch (err) {
              console.warn('Silent sync error: bulk client import was offline but saved locally.', err);
            }
          })();

          return syncUserStores(state, {
            clients: [
              ...state.clients,
              ...mapped
            ],
          });
        }),
      updateClient: (id, client) =>
        set((state) => {
          const original = state.clients.find(c => c.id === id);
          if (!original) return state;
          const updated = { ...original, ...client };
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              await upsertRemoteClient({
                id,
                name: updated.name,
                responsible: updated.responsible || updated.name,
                whatsapp: updated.whatsapp || '',
                neighborhood: updated.neighborhood || '',
                street: updated.street || '',
                number: updated.number || '',
                notes: updated.notes || '',
                created_at: updated.createdAt,
                visit_days: updated.visitDays || [],
                city_id: updated.cityId,
                neighborhood_id: updated.neighborhoodId,
                labels: updated.labels || [],
                seller_name: activeUser
              });
            } catch (err) {
              console.warn('Silent sync error: updating client layout was offline but saved locally.', err);
            }
          })();

          return syncUserStores(state, {
            clients: state.clients.map((c) => (c.id === id ? updated : c)),
          });
        }),
      deleteClient: (id) =>
        set((state) => {
          (async () => {
            try {
              await deleteRemoteClient(id);
            } catch (err) {
              console.warn('Sync warning: deleteClient remote mismatch', err);
            }
          })();

          return syncUserStores(state, {
            clients: state.clients.filter((c) => c.id !== id),
            // Also cleanup related data
            visits: state.visits.filter((v) => v.clientId !== id),
            orders: state.orders.filter((o) => o.clientId !== id),
          });
        }),
      clearClients: () =>
        set((state) => syncUserStores(state, {
          clients: [],
          visits: [],
          orders: [],
        })),
      addVisit: (visit) =>
        set((state) => syncUserStores(state, {
          visits: [...state.visits, { ...visit, id: (visit as any).id || uuidv4() }],
        })),
      updateVisitStatus: (id, status) =>
        set((state) => syncUserStores(state, {
          visits: state.visits.map((v) => (v.id === id ? { ...v, status } : v)),
        })),
      deleteVisit: (id) =>
        set((state) => syncUserStores(state, {
          visits: state.visits.filter((v) => v.id !== id),
        })),
      clearDayVisits: (date) =>
        set((state) => syncUserStores(state, {
          visits: state.visits.filter((v) => v.date !== date),
        })),
      addOrder: (order) =>
        set((state) => {
          const id = uuidv4();
          const targetOrder: Order = { ...order, id };
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              const client = state.clients.find(c => c.id === order.clientId);
              const neighborhood = client?.neighborhood || '';
              const cityObj = state.cities?.find(c => c.id === client?.cityId);
              const cityName = cityObj?.name || '';
              const labels = client?.labels || [];

              await upsertRemoteVenda({
                id,
                client_id: order.clientId,
                client_name: client?.name || 'Cliente Sem Nome',
                amount: order.amount,
                payment_method: order.paymentMethod,
                date: order.date,
                time: order.time,
                seller_name: activeUser,
                neighborhood,
                city_name: cityName,
                labels,
                notes: 'Criado pelo aplicativo'
              });

              await insertAuditEvent({
                venda_id: id,
                action: 'CREATION',
                user_name: activeUser,
                details: `Venda criada de R$ ${order.amount} para o cliente ${client?.name || 'desconhecido'}`
              });
            } catch (err) {
              console.error('Unified background push failed:', err);
            }
          })();

          return syncUserStores(state, {
            orders: [...state.orders, targetOrder],
          });
        }),
      updateOrder: (id, updates) =>
        set((state) => {
          const original = state.orders.find(o => o.id === id);
          if (!original) return state;
          const updated = { ...original, ...updates };
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              const client = state.clients.find(c => c.id === updated.clientId);
              const neighborhood = client?.neighborhood || '';
              const cityObj = state.cities?.find(c => c.id === client?.cityId);
              const cityName = cityObj?.name || '';
              const labels = client?.labels || [];

              await upsertRemoteVenda({
                id,
                client_id: updated.clientId,
                client_name: client?.name || 'Cliente Sem Nome',
                amount: updated.amount,
                payment_method: updated.paymentMethod,
                date: updated.date,
                time: updated.time,
                seller_name: activeUser,
                neighborhood,
                city_name: cityName,
                labels,
                notes: 'Editado pelo aplicativo'
              });

              await insertAuditEvent({
                venda_id: id,
                action: 'EDITION',
                user_name: activeUser,
                details: `Venda editada de R$ ${original.amount} para R$ ${updated.amount} (${client?.name || 'cliente'})`
              });
            } catch (err) {
              console.error('Unified background update failed:', err);
            }
          })();

          return syncUserStores(state, {
            orders: state.orders.map((o) => (o.id === id ? updated : o)),
          });
        }),
      deleteOrder: (id) =>
        set((state) => {
          const original = state.orders.find(o => o.id === id);
          const activeUser = state.currentUser || 'vendedor';

          (async () => {
            try {
              await deleteRemoteVenda(id);
              await insertAuditEvent({
                venda_id: id,
                action: 'DELETION',
                user_name: activeUser,
                details: `Venda excluída de R$ ${original?.amount || 0}`
              });
            } catch (err) {
              console.error('Unified background delete failed:', err);
            }
          })();

          return syncUserStores(state, {
            orders: state.orders.filter((o) => o.id !== id),
          });
        }),
      clearOrdersFromMonth: (yearMonth) =>
        set((state) => syncUserStores(state, {
          orders: state.orders.filter((o) => !o.date.startsWith(yearMonth)),
        })),
      addFuelEntry: (amount, date) =>
        set((state) => {
          const id = uuidv4();
          const activeUser = state.currentUser || 'vendedor';
          (async () => {
            try {
              await upsertRemoteFinanceiro({
                id,
                descricao: 'Abastecimento de gasolina',
                valor: amount,
                tipo: 'gasolina',
                seller_name: activeUser,
                created_at: new Date(date + 'T12:00:00.000Z').toISOString()
              });
            } catch (err) {
              console.warn('Fuel sync error:', err);
            }
          })();

          return syncUserStores(state, {
            fuelEntries: [...state.fuelEntries, { id, amount, date }],
          });
        }),
      deleteFuelEntry: (id) =>
        set((state) => {
          (async () => {
            try {
              await deleteRemoteFinanceiro(id);
            } catch (err) {
              console.warn('Fuel delete sync error:', err);
            }
          })();

          return syncUserStores(state, {
            fuelEntries: state.fuelEntries.filter((e) => e.id !== id),
          });
        }),
      addMaintenanceEntry: (amount, date, description) =>
        set((state) => {
          const id = uuidv4();
          const activeUser = state.currentUser || 'vendedor';
          (async () => {
            try {
              await upsertRemoteFinanceiro({
                id,
                descricao: description || 'Manutenção veicular',
                valor: amount,
                tipo: 'manutencao',
                seller_name: activeUser,
                created_at: new Date(date + 'T12:00:00.000Z').toISOString()
              });
            } catch (err) {
              console.warn('Maintenance sync error:', err);
            }
          })();

          return syncUserStores(state, {
            maintenanceEntries: [...state.maintenanceEntries, { id, amount, date, description }],
          });
        }),
      deleteMaintenanceEntry: (id) =>
        set((state) => {
          (async () => {
            try {
              await deleteRemoteFinanceiro(id);
            } catch (err) {
              console.warn('Maintenance delete sync error:', err);
            }
          })();

          return syncUserStores(state, {
            maintenanceEntries: state.maintenanceEntries.filter((e) => e.id !== id),
          });
        }),
      updateGoals: (goals) =>
        set((state) => syncUserStores(state, { goals: { ...state.goals, ...goals } })),
      addCity: (name) =>
        set((state) => syncUserStores(state, {
          cities: [...(state.cities || []), { id: uuidv4(), name }],
        })),
      deleteCity: (id) =>
        set((state) => syncUserStores(state, {
          cities: (state.cities || []).filter((c) => c.id !== id),
          neighborhoods: (state.neighborhoods || []).filter((n) => n.cityId !== id),
        })),
      addNeighborhood: (name, cityId) =>
        set((state) => syncUserStores(state, {
          neighborhoods: [...(state.neighborhoods || []), { id: uuidv4(), name, cityId }],
        })),
      deleteNeighborhood: (id) =>
        set((state) => syncUserStores(state, {
          neighborhoods: (state.neighborhoods || []).filter((n) => n.id !== id),
        })),
      updatePromotion: (promo, promos) =>
        set((state) => {
          // Replicate to all userStores keys so that every user profile in local database has the updated promotion
          const updatedUserStores = { ...state.userStores };
          const resolvedPromos = promos || (promo ? [promo] : []);
          Object.keys(updatedUserStores).forEach((username) => {
            updatedUserStores[username] = {
              ...updatedUserStores[username],
              weeklyPromotion: promo,
            };
          });

          const newNotis = [...(state.notifications || [])];
          if (promo) {
            const id = uuidv4();
            const timestamp = new Date().toISOString();
            const title = `🔔 NOVA PROMOÇÃO LANÇADA!`;
            const body = `${promo.title} — Válido até ${promo.validUntil.split('-').reverse().join('/')}`;
            const newNoti: AppNotification = {
              id,
              title,
              body,
              timestamp,
              read: false,
              type: 'promotion',
            };
            newNotis.unshift(newNoti);

            // Trigger Real Browser/Mobile Native Push Notification
            if (typeof window !== 'undefined' && 'Notification' in window) {
              if (Notification.permission === 'granted') {
                try {
                  new Notification(title, { body });
                } catch (e) {
                  console.warn('Falha ao enviar notificação de teste:', e);
                }
              } else if (Notification.permission !== 'denied') {
                Notification.requestPermission().then((perm) => {
                  if (perm === 'granted') {
                    try {
                      new Notification(title, { body });
                    } catch (err) {
                      console.warn(err);
                    }
                  }
                });
              }
            }
          }

          return {
            weeklyPromotion: promo,
            weeklyPromotions: resolvedPromos,
            userStores: updatedUserStores,
            notifications: newNotis,
          };
        }),
      addNotification: (noti) =>
        set((state) => {
          const id = uuidv4();
          const timestamp = new Date().toISOString();
          const newNoti: AppNotification = {
            id,
            timestamp,
            read: false,
            ...noti,
          };
          return {
            notifications: [newNoti, ...(state.notifications || [])],
          };
        }),
      markNotificationAsRead: (id) =>
        set((state) => ({
          notifications: (state.notifications || []).map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),
      clearNotifications: () =>
        set({
          notifications: [],
        }),
      importSales: (sales) => {
        let successCount = 0;
        let errorCount = 0;
        let duplicatesCount = 0;
        const errors: string[] = [];

        set((state) => {
          const updatedUserStores = { ...state.userStores };
          const pendingSync: { client: any; order: any; seller: string; cityName: string }[] = [];

          sales.forEach((sale, index) => {
            try {
              // 1. Basic validation
              const clientName = sale.clientName?.trim();
              const neighborhood = sale.neighborhood?.trim();
              const cityName = sale.cityName?.trim();
              const date = sale.date?.trim(); // YYYY-MM-DD
              const amount = sale.amount;
              const sellerName = sale.sellerName?.trim() || 'sistema';

              if (!clientName || !neighborhood || !cityName || !date || isNaN(amount) || amount <= 0) {
                errorCount++;
                errors.push(`Linha ${index + 1}: Dados inválidos (Cliente: "${clientName || ''}", Valor: "${amount || ''}", Data: "${date || ''}", Bairro: "${neighborhood || ''}", Cidade: "${cityName || ''}")`);
                return;
              }

              const sellerCanon = sellerName.toLowerCase();

              // Initialize state if first time for seller
              if (!updatedUserStores[sellerCanon]) {
                updatedUserStores[sellerCanon] = {
                  clients: [],
                  visits: [],
                  orders: [],
                  fuelEntries: [],
                  maintenanceEntries: [],
                  cities: DEFAULT_CITIES,
                  neighborhoods: DEFAULT_NEIGHBORHOODS,
                  weeklyPromotion: null,
                  goals: {
                    monthlyGoal: 135000,
                    commissionRate: 10,
                    fuelExpense: 0,
                  }
                };
              }

              const sellerStore = updatedUserStores[sellerCanon];
              if (!sellerStore.clients) sellerStore.clients = [];
              if (!sellerStore.orders) sellerStore.orders = [];

              // 2. Resolve client (case-insensitive check)
              let existingClient = sellerStore.clients.find(
                (c) => c.name.toLowerCase() === clientName.toLowerCase()
              );

              // 3. Duplicate order detection
              if (existingClient) {
                const isDuplicate = sellerStore.orders.some(
                  (o) =>
                    o.clientId === existingClient!.id &&
                    o.date === date &&
                    Math.abs(o.amount - amount) < 0.01
                );
                if (isDuplicate) {
                  duplicatesCount++;
                  return; // Skip duplicate silently
                }
              }

              // If client doesn't exist, create one
              if (!existingClient) {
                // Find cityId
                let cityObj = (sellerStore.cities || DEFAULT_CITIES).find(
                  (c) => c.name.toLowerCase() === cityName.toLowerCase()
                );
                if (!cityObj) {
                  cityObj = (sellerStore.cities || DEFAULT_CITIES)[0]; // Default: RIO GRANDE
                }

                // Find neighborhoodId
                let neighObj = (sellerStore.neighborhoods || DEFAULT_NEIGHBORHOODS).find(
                  (n) => n.cityId === cityObj?.id && n.name.toLowerCase() === neighborhood.toLowerCase()
                );
                const neighborhoodId = neighObj ? neighObj.id : undefined;

                existingClient = {
                  id: `client-imported-${uuidv4()}`,
                  name: clientName,
                  responsible: clientName,
                  whatsapp: '',
                  neighborhood: neighborhood,
                  street: '',
                  number: '',
                  notes: sale.notes || 'Importado via planilha de vendas',
                  createdAt: `${date}T12:00:00.000Z`,
                  cityId: cityObj?.id,
                  neighborhoodId,
                  visitDays: [],
                  labels: []
                };
                sellerStore.clients.push(existingClient);
              }

              // 4. Create and append the new Order
              const newOrder: Order = {
                id: `order-imported-${uuidv4()}`,
                clientId: existingClient.id,
                amount: amount,
                paymentMethod: sale.paymentMethod || 'boleto',
                date: date,
                time: '12:00'
              };

              sellerStore.orders.push(newOrder);
              successCount++;

              // Enfileira para sincronizar com Supabase no background
              pendingSync.push({
                client: existingClient,
                order: newOrder,
                seller: sellerName,
                cityName
              });

            } catch (err: any) {
              errorCount++;
              errors.push(`Linha ${index + 1}: Erro inesperado - ${err.message || String(err)}`);
            }
          });

          // Disparar sincronização com Supabase em segundo plano para manter o banco centralizado
          (async () => {
            try {
              for (const item of pendingSync) {
                await upsertRemoteClient({
                  id: item.client.id,
                  name: item.client.name,
                  responsible: item.client.responsible || item.client.name,
                  whatsapp: item.client.whatsapp || '',
                  neighborhood: item.client.neighborhood || '',
                  street: item.client.street || '',
                  number: item.client.number || '',
                  notes: item.client.notes || '',
                  created_at: item.client.createdAt,
                  visit_days: item.client.visitDays || [],
                  city_id: item.client.cityId,
                  neighborhood_id: item.client.neighborhoodId,
                  labels: item.client.labels || [],
                  seller_name: item.seller
                });

                await upsertRemoteVenda({
                  id: item.order.id,
                  client_id: item.order.clientId,
                  client_name: item.client.name,
                  amount: item.order.amount,
                  payment_method: item.order.paymentMethod,
                  date: item.order.date,
                  time: item.order.time,
                  seller_name: item.seller,
                  neighborhood: item.client.neighborhood,
                  city_name: item.cityName,
                  labels: item.client.labels || [],
                  notes: 'Importado por planilha de vendas'
                });

                await insertAuditEvent({
                  venda_id: item.order.id,
                  action: 'IMPORT',
                  user_name: state.currentUser || 'adm2ms',
                  details: `Venda importada R$ ${item.order.amount} para ${item.client.name} (Vendedor: ${item.seller})`
                });
              }
            } catch (err) {
              console.warn('Erro ao salvar lote na nuvem do Supabase:', err);
            }
          })();

          // Sync current logged in user lists if updated
          const finalStateUpdates: Partial<AppState> = {
            userStores: updatedUserStores
          };

          if (state.currentUser) {
            const currentCanon = state.currentUser.toLowerCase();
            if (updatedUserStores[currentCanon]) {
              finalStateUpdates.clients = updatedUserStores[currentCanon].clients;
              finalStateUpdates.orders = updatedUserStores[currentCanon].orders;
              finalStateUpdates.visits = updatedUserStores[currentCanon].visits;
              finalStateUpdates.cities = updatedUserStores[currentCanon].cities || DEFAULT_CITIES;
              finalStateUpdates.neighborhoods = updatedUserStores[currentCanon].neighborhoods || DEFAULT_NEIGHBORHOODS;
            }
          }

          return finalStateUpdates;
        });

        return { successCount, errorCount, duplicatesCount, errors };
      },
      syncWithSupabase: async () => {
        try {
          const remoteClients = await getAllRemoteClients();
          const remoteVendas = await getAllRemoteVendas();
          const remoteFinanceiros = await getAllRemoteFinanceiros();

          // Ignora se estiver offline / vazio em todas as tabelas principais
          if ((!remoteClients || remoteClients.length === 0) && (!remoteVendas || remoteVendas.length === 0) && (!remoteFinanceiros || remoteFinanceiros.length === 0)) {
            return;
          }

          set((state) => {
            const updatedUserStores = { ...state.userStores };

            // Agrupa clientes por vendedor do banco remoto
            const clientsBySeller: { [seller: string]: Client[] } = {};
            remoteClients.forEach(rc => {
              const canonSeller = rc.seller_name.toLowerCase();
              if (!clientsBySeller[canonSeller]) clientsBySeller[canonSeller] = [];
              
              clientsBySeller[canonSeller].push({
                id: rc.id,
                name: rc.nome,
                responsible: rc.responsible || rc.nome,
                whatsapp: rc.whatsapp || '',
                neighborhood: rc.neighborhood || '',
                street: rc.street || '',
                number: rc.number || '',
                notes: rc.notes || '',
                createdAt: rc.created_at || new Date().toISOString(),
                visitDays: rc.visit_days || [],
                cityId: rc.city_id || undefined,
                neighborhoodId: rc.neighborhood_id || undefined,
                labels: rc.labels || []
              });
            });

            // Agrupa vendas por vendedor no banco remoto
            const ordersBySeller: { [seller: string]: Order[] } = {};
            remoteVendas.forEach(rv => {
              const canonSeller = rv.seller_name.toLowerCase();
              if (!ordersBySeller[canonSeller]) ordersBySeller[canonSeller] = [];

              ordersBySeller[canonSeller].push({
                id: rv.id,
                clientId: rv.client_id,
                amount: Number(rv.amount),
                paymentMethod: (rv.payment_method as any) || 'boleto',
                date: rv.date,
                time: rv.time
              });
            });

            // Agrupa despesas financeiras por vendedor do banco remoto
            const fuelBySeller: { [seller: string]: FuelEntry[] } = {};
            const maintenanceBySeller: { [seller: string]: MaintenanceEntry[] } = {};

            remoteFinanceiros.forEach(rf => {
              const canonSeller = (rf.seller_name || 'vendedor').toLowerCase();
              const datePart = rf.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10);
              
              if (rf.tipo === 'gasolina') {
                if (!fuelBySeller[canonSeller]) fuelBySeller[canonSeller] = [];
                fuelBySeller[canonSeller].push({
                  id: rf.id!,
                  amount: rf.valor,
                  date: datePart
                });
              } else if (rf.tipo === 'manutencao') {
                if (!maintenanceBySeller[canonSeller]) maintenanceBySeller[canonSeller] = [];
                maintenanceBySeller[canonSeller].push({
                  id: rf.id!,
                  amount: rf.valor,
                  date: datePart,
                  description: rf.descricao
                });
              }
            });

            // Une todos os vendedores
            const allSellers = new Set([
              ...Object.keys(clientsBySeller),
              ...Object.keys(ordersBySeller),
              ...Object.keys(fuelBySeller),
              ...Object.keys(maintenanceBySeller),
              ...Object.keys(updatedUserStores)
            ]);

            allSellers.forEach((seller) => {
              const sellerCanon = seller.toLowerCase();
              if (!updatedUserStores[sellerCanon]) {
                updatedUserStores[sellerCanon] = {
                  clients: [],
                  visits: [],
                  orders: [],
                  fuelEntries: [],
                  maintenanceEntries: [],
                  cities: DEFAULT_CITIES,
                  neighborhoods: DEFAULT_NEIGHBORHOODS,
                  weeklyPromotion: null,
                  goals: {
                    monthlyGoal: 135000,
                    commissionRate: 10,
                    fuelExpense: 0,
                  }
                };
              }

              const storeData = updatedUserStores[sellerCanon];

              // Safe merge for clients: preserves any local record not yet backed up elements
              const mergedClientsMap = new Map();
              (storeData.clients || []).forEach((c: any) => mergedClientsMap.set(c.id, c));
              (clientsBySeller[sellerCanon] || []).forEach((c: any) => mergedClientsMap.set(c.id, c));
              storeData.clients = Array.from(mergedClientsMap.values());

              // Safe merge for orders/vendas: preserves local orders
              const mergedOrdersMap = new Map();
              (storeData.orders || []).forEach((o: any) => mergedOrdersMap.set(o.id, o));
              (ordersBySeller[sellerCanon] || []).forEach((o: any) => mergedOrdersMap.set(o.id, o));
              storeData.orders = Array.from(mergedOrdersMap.values());

              // Safe merge for fuel entries
              const mergedFuelMap = new Map();
              (storeData.fuelEntries || []).forEach((f: any) => mergedFuelMap.set(f.id, f));
              (fuelBySeller[sellerCanon] || []).forEach((f: any) => mergedFuelMap.set(f.id, f));
              storeData.fuelEntries = Array.from(mergedFuelMap.values());

              // Safe merge for maintenance entries
              const mergedMaintenanceMap = new Map();
              (storeData.maintenanceEntries || []).forEach((m: any) => mergedMaintenanceMap.set(m.id, m));
              (maintenanceBySeller[sellerCanon] || []).forEach((m: any) => mergedMaintenanceMap.set(m.id, m));
              storeData.maintenanceEntries = Array.from(mergedMaintenanceMap.values());
            });

            const nextState: Partial<AppState> = {
              userStores: updatedUserStores
            };

            // Atualiza listas locais se houver usuário ativo
            if (state.currentUser) {
              const canonCurrent = state.currentUser.toLowerCase();
              if (updatedUserStores[canonCurrent]) {
                nextState.clients = updatedUserStores[canonCurrent].clients;
                nextState.orders = updatedUserStores[canonCurrent].orders;
                nextState.fuelEntries = updatedUserStores[canonCurrent].fuelEntries;
                nextState.maintenanceEntries = updatedUserStores[canonCurrent].maintenanceEntries;
              }
            }

            return nextState;
          });
        } catch (e) {
          console.warn('Ocorreu uma falha na sincronização automatica de dados:', e);
        }
      },
      reconcileLocalToSupabase: async () => {
        try {
          const state = useStore.getState();
          const userStores = state.userStores || {};

          for (const [sellerName, storeData] of Object.entries(userStores)) {
            const clients = storeData.clients || [];
            for (const client of clients) {
              await upsertRemoteClient({
                id: client.id,
                name: client.name,
                responsible: client.responsible || client.name,
                whatsapp: client.whatsapp || '',
                neighborhood: client.neighborhood || '',
                street: client.street || '',
                number: client.number || '',
                notes: client.notes || '',
                created_at: client.createdAt,
                visit_days: client.visitDays || [],
                city_id: client.cityId,
                neighborhood_id: client.neighborhoodId,
                labels: client.labels || [],
                seller_name: sellerName
              });
            }

            const orders = storeData.orders || [];
            for (const order of orders) {
              const client = clients.find(c => c.id === order.clientId);
              const neighborhood = client?.neighborhood || '';
              const cityObj = storeData.cities?.find(c => c.id === client?.cityId);
              const cityName = cityObj?.name || '';
              const labels = client?.labels || [];

              await upsertRemoteVenda({
                id: order.id,
                client_id: order.clientId,
                client_name: client?.name || 'Cliente Sem Nome',
                amount: order.amount,
                payment_method: order.paymentMethod,
                date: order.date,
                time: order.time,
                seller_name: sellerName,
                neighborhood,
                city_name: cityName,
                labels,
                notes: 'Sincronizado via reconciliação retroativa'
              });

              await insertAuditEvent({
                venda_id: order.id,
                action: 'IMPORT',
                user_name: 'sistema',
                details: `Reconciliado: Venda de R$ ${order.amount} do vendedor ${sellerName}`
              });
            }
          }

          // Depois de enviar tudo, roda um pull forçado para alinhar tudo
          await state.syncWithSupabase();
        } catch (e) {
          console.error('Error during reconciliation scan:', e);
        }
      },

    }),
    {
      name: 'vendedor-pro-storage',
    }
  )
);
