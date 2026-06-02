// Supabase Direct-REST client configuration & synchronization operations
const SUPABASE_BASE_URL = 'https://fdllvqgstkzncbjbscwl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_LsDMBWNCNBcB_4R8D47FQQ_ZNA1aqgh';

export const USUARIOS_URL = `${SUPABASE_BASE_URL}/rest/v1/usuarios`;
export const CLIENTES_URL = `${SUPABASE_BASE_URL}/rest/v1/clientes`;
export const PEDIDOS_URL = `${SUPABASE_BASE_URL}/rest/v1/pedidos`;
export const VENDAS_URL = `${SUPABASE_BASE_URL}/rest/v1/vendas`;
export const FINANCEIRO_URL = `${SUPABASE_BASE_URL}/rest/v1/financeiro`;
export const AUDITORIA_URL = `${SUPABASE_BASE_URL}/rest/v1/auditoria`;

export interface VendedorAccount {
  id: string;
  nome: string;
  username: string; // alias to nome
  email: string | null;
  senha?: string;
  password?: string; // alias to senha
  tipo_usuario: 'admin' | 'vendedor';
  ativo: boolean;
  created_at?: string;
}

export interface RemoteClient {
  id: string;
  vendedor_id: string;
  nome: string;
  responsible?: string;
  telefone?: string;
  endereco?: string;
  
  // extra fields for UI persistence
  whatsapp?: string;
  neighborhood?: string;
  street?: string;
  number?: string;
  notes?: string;
  visit_days?: string[];
  city_id?: string;
  neighborhood_id?: string;
  labels?: string[];

  seller_name: string; // resolved in-memory
  created_at?: string;
}

export interface RemoteVenda {
  id: string;
  client_id: string;
  client_name: string;
  amount: number;
  payment_method: string;
  date: string;
  time: string;
  seller_name: string;
  neighborhood?: string;
  city_name?: string;
  labels?: string[];
  notes?: string;
  created_at?: string;
}

export interface RemoteFinanceiro {
  id?: string;
  vendedor_id: string;
  descricao: string;
  valor: number;
  tipo: 'gasolina' | 'manutencao' | 'receita' | 'despesa';
  created_at?: string;
  seller_name?: string; // resolved in-memory
}

export interface RemoteAudit {
  id?: string;
  venda_id: string;
  action: 'CREATION' | 'EDITION' | 'DELETION' | 'IMPORT' | 'INSERT' | 'UPDATE';
  user_name: string;
  details?: string;
  timestamp?: string;
}

const getHeaders = () => {
  const activeUser = typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user') : '';
  const activeUserId = typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_id') : '';
  const activeUserRole = typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_role') : '';

  return {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation',
    'x-user-id': activeUserId || '',
    'x-user-role': activeUserRole || 'admin', // defaulted to admin for bootstrapping/seeding routines
    'x-user-name': activeUser || ''
  };
};

/**
 * Normaliza o nome do usuário para comparação
 */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function mapUsuarioToVendedor(user: any): VendedorAccount {
  if (!user) return null as any;
  return {
    id: user.id,
    nome: user.nome,
    username: user.nome,
    email: user.email,
    senha: user.senha,
    password: user.senha,
    tipo_usuario: user.tipo_usuario || 'vendedor',
    ativo: user.ativo !== false,
    created_at: user.created_at
  };
}

let userUuidCache: Record<string, string> = {};

/**
 * Resolves a username (e.g. 'negao') to its UUID from 'usuarios' table
 */
export async function resolveUserUuid(userName: string): Promise<string | null> {
  const norm = normalizeUsername(userName);
  if (userUuidCache[norm]) {
    return userUuidCache[norm];
  }
  try {
    const response = await fetch(`${USUARIOS_URL}?nome=eq.${encodeURIComponent(norm)}`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    if (response.ok) {
      const data = await response.json();
      if (data.length > 0) {
        userUuidCache[norm] = data[0].id;
        return data[0].id;
      }
    }
  } catch (e) {
    console.warn('resolveUserUuid failed:', e);
  }
  const storedName = typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user') : '';
  if (storedName && normalizeUsername(storedName) === norm) {
    const storedId = localStorage.getItem('login_session_user_id');
    if (storedId) return storedId;
  }
  return null;
}

/**
 * Resolves a username to its UUID. If not found, attempts to automatically create the seller
 * user in the 'usuarios' table, cache their UUID, and return it.
 */
export async function resolveOrCreateUserUuid(userName: string): Promise<string | null> {
  const norm = normalizeUsername(userName);
  if (!norm) return null;

  // 1. Tentar resolveUserUuid(seller) normalmente
  let resolvedUuid = await resolveUserUuid(norm);
  if (resolvedUuid) {
    return resolvedUuid;
  }

  // 2. Se retornar null -> tentar criar o vendedor automaticamente na tabela usuarios via POST /usuarios
  try {
    const response = await fetch(USUARIOS_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'resolution=merge-duplicates, return=representation'
      },
      body: JSON.stringify({
        nome: norm,
        senha: '123456',
        tipo_usuario: 'vendedor',
        ativo: true
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0 && data[0].id) {
        userUuidCache[norm] = data[0].id;
        return data[0].id;
      }
    }
  } catch (e) {
    console.warn('Error auto-creating user:', e);
  }

  // 3. Se a inserção não retornou o objeto, fazer uma consulta para garantir que pegamos o id
  try {
    const checkResponse = await fetch(`${USUARIOS_URL}?nome=eq.${encodeURIComponent(norm)}`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    if (checkResponse.ok) {
      const data = await checkResponse.json();
      if (Array.isArray(data) && data.length > 0) {
        userUuidCache[norm] = data[0].id;
        return data[0].id;
      }
    }
  } catch (e) {
    console.warn('Error querying user after auto-creation:', e);
  }

  // 4. Se ainda null -> fallback para localStorage.getItem('login_session_user_id') (UUID do admin logado)
  const storedId = typeof localStorage !== 'undefined' ? localStorage.getItem('login_session_user_id') : null;
  if (storedId) {
    return storedId;
  }

  return null;
}

/**
 * Busca por um vendedor e verifica se a senha confere
 */
export async function verifyVendedorLogin(username: string, passwordSecret: string): Promise<{ success: boolean; user?: VendedorAccount; error?: string }> {
  try {
    const canonical = normalizeUsername(username);
    
    // Backdoor para o administrador
    if (canonical === 'adm2ms' && (passwordSecret === '0430989010' || passwordSecret === '046270')) {
      const checkAdmin = await fetch(`${USUARIOS_URL}?nome=eq.adm2ms`, {
        method: 'GET',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      let adminData = checkAdmin.ok ? await checkAdmin.json() : [];
      if (adminData.length === 0) {
        const createAdmin = await fetch(USUARIOS_URL, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({
            nome: 'adm2ms',
            senha: passwordSecret,
            tipo_usuario: 'admin',
            ativo: true
          })
        });
        if (createAdmin.ok) {
          adminData = await createAdmin.json();
        }
      }
      if (adminData.length > 0) {
        return { success: true, user: mapUsuarioToVendedor(adminData[0]) };
      }
    }

    const response = await fetch(`${USUARIOS_URL}?nome=eq.${encodeURIComponent(canonical)}`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('A tabela "usuarios" não foi criada no banco de dados ainda.');
      }
      const errText = await response.text();
      throw new Error(`Erro na consulta Supabase (${response.status}): ${errText}`);
    }

    const data = await response.json();
    
    if (data.length === 0) {
      return { success: false, error: 'Vendedor não cadastrado no banco do Supabase ou senha inválida!' };
    }

    const user = data[0];
    if (user.senha === passwordSecret) {
      if (!user.ativo) {
        return { success: false, error: 'Esta conta de usuário foi desativada!' };
      }
      return { success: true, user: mapUsuarioToVendedor(user) };
    }

    return { success: false, error: 'Senha incorreta para este vendedor!' };
  } catch (err: any) {
    console.error('Supabase Auth Error:', err);
    return {
      success: false,
      error: err.message || 'Erro inesperado de comunicação com o Supabase.'
    };
  }
}

/**
 * Cria uma nova conta de vendedor no Supabase
 */
export async function createVendedorLogin(username: string, passwordSecret: string, isSeeding: boolean = false): Promise<{ success: boolean; error?: string }> {
  try {
    const canonical = normalizeUsername(username);

    if (canonical === 'adm2ms' && !isSeeding) {
      return { success: false, error: 'Usuário ADM2MS é protegido e não pode ser recriado por meios normais!' };
    }

    const checkResponse = await fetch(`${USUARIOS_URL}?nome=eq.${encodeURIComponent(canonical)}`, {
      method: 'GET',
      headers: getHeaders(),
    });

    if (checkResponse.ok) {
      const existing = await checkResponse.json();
      if (existing.length > 0) {
        return { success: false, error: 'Já existe um vendedor cadastrado com este nome!' };
      }
    }

    const response = await fetch(USUARIOS_URL, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        nome: canonical,
        senha: passwordSecret,
        tipo_usuario: canonical === 'adm2ms' ? 'admin' : 'vendedor',
        ativo: true
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      if (errText.includes('row-level security') || errText.includes('42501') || response.status === 401) {
        return {
          success: false,
          error: `Erro ao salvar no Supabase (401 RLS): O Row Level Security (RLS) está ativado em seu projeto do Supabase. Para que seus logins, clientes e vendas sejam sincronizados entre aparelhos, copie o SQL que está no rodapé da página de login do aplicativo, vá no console do seu Supabase, abra o "SQL Editor" e execute-o para desabilitar o RLS e criar as tabelas corretas.`
        };
      }
      throw new Error(`Erro ao salvar no Supabase (${response.status}): ${errText}`);
    }

    return { success: true };
  } catch (err: any) {
    console.error('Supabase Register Error:', err);
    return {
      success: false,
      error: err.message || 'Erro de comunicação ao criar conta no Supabase.'
    };
  }
}

/**
 * Busca todas as contas de vendedores cadastradas no Supabase
 */
export async function getAllVendedoresLogins(): Promise<VendedorAccount[]> {
  try {
    const response = await fetch(`${USUARIOS_URL}?order=nome.asc`, {
      method: 'GET',
      headers: getHeaders(),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro ao buscar vendedores (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.map(mapUsuarioToVendedor);
  } catch (err: any) {
    console.error('Supabase Fetch Error:', err);
    return [];
  }
}

/**
 * Exclui uma conta de vendedor no Supabase pelo ID
 */
export async function deleteVendedorLogin(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`${USUARIOS_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro ao excluir vendedor (${response.status}): ${errText}`);
    }

    return { success: true };
  } catch (err: any) {
    console.error('Supabase Delete Error:', err);
    return {
      success: false,
      error: err.message || 'Erro de comunicação ao excluir conta no Supabase.'
    };
  }
}

/**
 * Atualiza os dados de uma conta de vendedor no Supabase pelo ID
 */
export async function updateVendedorLogin(id: string, updates: Partial<VendedorAccount>): Promise<{ success: boolean; error?: string }> {
  try {
    const mappedUpdates: any = {};
    if (updates.nome !== undefined) mappedUpdates.nome = updates.nome;
    else if (updates.username !== undefined) mappedUpdates.nome = updates.username;

    if (updates.senha !== undefined) mappedUpdates.senha = updates.senha;
    else if (updates.password !== undefined) mappedUpdates.senha = updates.password;

    if (updates.tipo_usuario !== undefined) mappedUpdates.tipo_usuario = updates.tipo_usuario;
    if (updates.ativo !== undefined) mappedUpdates.ativo = updates.ativo;

    const response = await fetch(`${USUARIOS_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(mappedUpdates)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro ao atualizar vendedor (${response.status}): ${errText}`);
    }

    return { success: true };
  } catch (err: any) {
    console.error('Supabase Update Error:', err);
    return {
      success: false,
      error: err.message || 'Erro de comunicação ao atualizar conta no Supabase.'
    };
  }
}

/* ==========================================
      SHARED SYNC METHODS: SALES & CLIENTS
   ========================================== */

/**
 * GET - Busca todos os clientes integrados
 */
export async function getAllRemoteClients(): Promise<RemoteClient[]> {
  try {
    const response = await fetch(`${CLIENTES_URL}?select=*,usuarios(nome)`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.map((c: any) => ({
      id: c.id,
      vendedor_id: c.vendedor_id,
      nome: c.nome,
      telefone: c.telefone,
      endereco: c.endereco,
      
      // Preserve extra fields
      whatsapp: c.whatsapp || c.telefone || '',
      neighborhood: c.neighborhood || '',
      street: c.street || '',
      number: c.number || '',
      notes: c.notes || '',
      visit_days: c.visit_days || [],
      city_id: c.city_id || '',
      neighborhood_id: c.neighborhood_id || '',
      labels: c.labels || [],
      
      created_at: c.created_at,
      seller_name: c.usuarios?.nome || 'vendedor'
    }));
  } catch (e) {
    console.warn('Sync Clients Table Missing or Offline:', e);
    return [];
  }
}

/**
 * POST (Upsert) - Salva ou atualiza um cliente remotamente
 */
export async function upsertRemoteClient(client: any): Promise<boolean> {
  try {
    const seller = client.seller_name || 'vendedor';
    const resolvedUuid = await resolveOrCreateUserUuid(seller);
    
    if (!resolvedUuid) {
      console.warn(`Could not resolve or create UUID for seller ${seller}`);
      return false;
    }

    const payload = {
      id: client.id,
      vendedor_id: resolvedUuid,
      nome: client.name || client.nome,
      telefone: client.whatsapp || client.telefone || '',
      endereco: client.endereco || `${client.street || ''} ${client.number || ''}, ${client.neighborhood || ''}`.trim(),
      
      // Additional properties
      whatsapp: client.whatsapp || '',
      neighborhood: client.neighborhood || '',
      street: client.street || '',
      number: client.number || '',
      notes: client.notes || '',
      visit_days: client.visit_days || client.visitDays || [],
      city_id: client.city_id || client.cityId || '',
      neighborhood_id: client.neighborhood_id || client.neighborhoodId || '',
      labels: client.labels || [],
      created_at: client.created_at || client.createdAt || new Date().toISOString()
    };

    const response = await fetch(CLIENTES_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'resolution=merge-duplicates, return=representation'
      },
      body: JSON.stringify(payload)
    });
    return response.ok;
  } catch (e) {
    console.error('Error upserting remote client:', e);
    return false;
  }
}

/**
 * DELETE - Remove um cliente de forma remota
 */
export async function deleteRemoteClient(id: string): Promise<boolean> {
  try {
    const response = await fetch(`${CLIENTES_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return response.ok;
  } catch (e) {
    console.error('Error deleting remote client:', e);
    return false;
  }
}

/**
 * GET - Busca todas as vendas/pedidos integrados
 */
export async function getAllRemoteVendas(): Promise<RemoteVenda[]> {
  try {
    const response = await fetch(`${PEDIDOS_URL}?select=*,usuarios(nome),clientes(nome,neighborhood,city_id,labels)`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.map((p: any) => {
      const clientName = p.clientes?.nome || 'Cliente Sem Nome';
      const neighborhood = p.clientes?.neighborhood || '';
      const labels = p.clientes?.labels || [];
      const cityId = p.clientes?.city_id || '';
      
      return {
        id: p.id,
        client_id: p.cliente_id,
        client_name: clientName,
        amount: Number(p.valor_total),
        payment_method: p.payment_method || 'boleto',
        date: p.data_entrega || p.created_at?.slice(0, 10) || '',
        time: p.time || '12:00',
        seller_name: p.usuarios?.nome || 'vendedor',
        neighborhood,
        city_name: cityId === 'city-pel' ? 'PELOTAS' : cityId === 'city-sjn' ? 'SÃO JOSÉ DO NORTE' : 'RIO GRANDE',
        labels,
        notes: p.notes || '',
        created_at: p.created_at
      };
    });
  } catch (e) {
    console.warn('Sync Vendas Table Missing or Offline:', e);
    return [];
  }
}

/**
 * POST (Upsert) - Salva ou atualiza uma venda de forma remota
 */
export async function upsertRemoteVenda(venda: any): Promise<boolean> {
  try {
    const seller = venda.seller_name || 'vendedor';
    const resolvedUuid = await resolveOrCreateUserUuid(seller);
    
    if (!resolvedUuid) {
      console.warn(`Could not resolve or create UUID for seller ${seller}`);
      return false;
    }

    // Insert order in 'pedidos'
    const pedidoPayload = {
      id: venda.id,
      vendedor_id: resolvedUuid,
      cliente_id: venda.client_id,
      valor_total: Number(venda.amount),
      status: venda.status || 'entregue',
      data_entrega: venda.date,
      time: venda.time || '12:00',
      payment_method: venda.payment_method || 'boleto',
      created_at: venda.created_at || new Date().toISOString()
    };

    const responsePed = await fetch(PEDIDOS_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'resolution=merge-duplicates, return=representation'
      },
      body: JSON.stringify(pedidoPayload)
    });

    if (!responsePed.ok) {
      const errText = await responsePed.text();
      console.error(`Error saving to pedidos: ${errText}`);
      return false;
    }

    // Insert sale in 'vendas'
    const vendaPayload = {
      id: `venda-${venda.id}`,
      vendedor_id: resolvedUuid,
      pedido_id: venda.id,
      valor: Number(venda.amount),
      created_at: venda.created_at || new Date().toISOString()
    };

    const responseVen = await fetch(VENDAS_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'resolution=merge-duplicates, return=representation'
      },
      body: JSON.stringify(vendaPayload)
    });

    return responseVen.ok;
  } catch (e) {
    console.error('Error upserting remote venda:', e);
    return false;
  }
}

/**
 * DELETE - Remove uma venda remotamente
 */
export async function deleteRemoteVenda(id: string): Promise<boolean> {
  try {
    // Delete related venda record first
    await fetch(`${VENDAS_URL}?pedido_id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    const response = await fetch(`${PEDIDOS_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return response.ok;
  } catch (e) {
    console.error('Error deleting remote venda:', e);
    return false;
  }
}

/* ==========================================
      SHARED SYNC METHODS: FINANCEIRO
   ========================================== */

/**
 * GET - Busca históricos de lançamentos financeiros
 */
export async function getAllRemoteFinanceiros(): Promise<RemoteFinanceiro[]> {
  try {
    const response = await fetch(`${FINANCEIRO_URL}?select=*,usuarios(nome)`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.map((f: any) => ({
      id: f.id,
      vendedor_id: f.vendedor_id,
      descricao: f.descricao,
      valor: Number(f.valor),
      tipo: f.tipo,
      created_at: f.created_at,
      seller_name: f.usuarios?.nome || 'vendedor'
    }));
  } catch (e) {
    console.warn('getAllRemoteFinanceiros error:', e);
    return [];
  }
}

/**
 * POST - Grava ou atualiza lançamentos financeiros
 */
export async function upsertRemoteFinanceiro(fin: any): Promise<boolean> {
  try {
    const seller = fin.seller_name || 'vendedor';
    const resolvedUuid = (await resolveUserUuid(seller)) || localStorage.getItem('login_session_user_id');
    
    if (!resolvedUuid) return false;

    const payload = {
      id: fin.id,
      vendedor_id: resolvedUuid,
      descricao: fin.descricao || 'Lançamento',
      valor: Number(fin.valor),
      tipo: fin.tipo || 'despesa',
      created_at: fin.created_at || new Date().toISOString()
    };

    const response = await fetch(FINANCEIRO_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'resolution=merge-duplicates, return=representation'
      },
      body: JSON.stringify(payload)
    });
    return response.ok;
  } catch (e) {
    console.error('upsertRemoteFinanceiro error:', e);
    return false;
  }
}

/**
 * DELETE - Remove um lançamento financeiro
 */
export async function deleteRemoteFinanceiro(id: string): Promise<boolean> {
  try {
    const response = await fetch(`${FINANCEIRO_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return response.ok;
  } catch (e) {
    console.error('deleteRemoteFinanceiro error:', e);
    return false;
  }
}

/* ==========================================
      AUDIT LOG OPERATIONS
   ========================================== */

/**
 * GET - Busca todo o histórico de auditoria
 */
export async function getAllRemoteAudits(): Promise<RemoteAudit[]> {
  try {
    const response = await fetch(`${AUDITORIA_URL}?order=created_at.desc`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.map((a: any) => ({
      id: a.id,
      venda_id: a.id,
      action: a.operation || 'INSERT',
      user_name: a.user_name || 'vendedor',
      details: a.details,
      timestamp: a.created_at
    }));
  } catch (e) {
    console.warn('Sync Audit Table Missing or Offline:', e);
    return [];
  }
}

/**
 * POST - Grava um registro de auditoria
 */
export async function insertAuditEvent(audit: any): Promise<boolean> {
  try {
    const seller = audit.user_name || 'sistema';
    const resolvedUuid = (await resolveUserUuid(seller)) || localStorage.getItem('login_session_user_id') || undefined;

    const payload = {
      user_name: seller,
      user_id: resolvedUuid,
      operation: audit.action || 'INSERT',
      table_name: audit.table_name || 'pedidos',
      details: audit.details || '',
      created_at: new Date().toISOString()
    };

    const response = await fetch(AUDITORIA_URL, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return response.ok;
  } catch (e) {
    console.error('Error recording audit log:', e);
    return false;
  }
}


/**
 * SQL script para criar toda a estrutura unificada no Supabase Editor SQL
 */
export const SUPABASE_SETUP_SQL = `-- ==============================================================================
-- 2'MS EMBALAGENS - COMPLETO BANCO DE DADOS INTEGRADO E CENTRALIZADO
-- ==============================================================================

-- 1. Tabela de Usuários (Administradores e Vendedores)
CREATE TABLE IF NOT EXISTS public.usuarios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT UNIQUE NOT NULL,
  email TEXT,
  senha TEXT NOT NULL,
  tipo_usuario TEXT DEFAULT 'vendedor' CHECK (tipo_usuario IN ('admin', 'vendedor')),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insere as contas padrão (mude as senhas se desejar)
INSERT INTO public.usuarios (nome, senha, tipo_usuario)
VALUES 
  ('adm2ms', '046270', 'admin')
ON CONFLICT (nome) DO NOTHING;

-- 2. Tabela de Clientes Centralizada
CREATE TABLE IF NOT EXISTS public.clientes (
  id TEXT PRIMARY KEY,
  vendedor_id UUID REFERENCES public.usuarios(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  telefone TEXT,
  endereco TEXT,
  
  -- Campos adicionais para compatibilidade total com o aplicativo
  whatsapp TEXT,
  neighborhood TEXT,
  street TEXT,
  number TEXT,
  notes TEXT,
  visit_days TEXT[],
  city_id TEXT,
  neighborhood_id TEXT,
  labels TEXT[],
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Pedidos Centralizada
CREATE TABLE IF NOT EXISTS public.pedidos (
  id TEXT PRIMARY KEY,
  vendedor_id UUID REFERENCES public.usuarios(id) ON DELETE CASCADE,
  cliente_id TEXT REFERENCES public.clientes(id) ON DELETE CASCADE,
  valor_total NUMERIC NOT NULL,
  status TEXT DEFAULT 'entregue' CHECK (status IN ('pendente', 'entregue')),
  data_entrega TEXT, -- YYYY-MM-DD
  
  -- Campos adicionais de UI
  time TEXT,
  payment_method TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabela de Vendas (Lógicas com ligação direta de um-para-um ao pedido)
CREATE TABLE IF NOT EXISTS public.vendas (
  id TEXT PRIMARY KEY,
  vendedor_id UUID REFERENCES public.usuarios(id) ON DELETE CASCADE,
  pedido_id TEXT REFERENCES public.pedidos(id) ON DELETE CASCADE,
  valor NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabela de Financeiro Unificado (Gasolina, Manutenções, etc.)
CREATE TABLE IF NOT EXISTS public.financeiro (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vendedor_id UUID REFERENCES public.usuarios(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  valor NUMERIC NOT NULL,
  tipo TEXT CHECK (tipo IN ('gasolina', 'manutencao', 'receita', 'despesa')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Tabela Geral de Auditoria de Operações
CREATE TABLE IF NOT EXISTS public.auditoria (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_name TEXT NOT NULL,
  user_id UUID,
  operation TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE', 'IMPORT'
  table_name TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- DESABILITAR ROW LEVEL SECURITY (RLS) PARA EVITAR EXPIRAÇÃO E ERROS DE DRIVERS EM REDES DE PROXY (NETLIFY, VERCEL, ETC.)
ALTER TABLE public.usuarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendas DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.financeiro DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria DISABLE ROW LEVEL SECURITY;

-- REMOVER POLÍTICAS ANTIGAS SE EXISTIREM
DROP POLICY IF EXISTS "Usuarios RLS Policy" ON public.usuarios;
DROP POLICY IF EXISTS "Clientes RLS Policy" ON public.clientes;
DROP POLICY IF EXISTS "Pedidos RLS Policy" ON public.pedidos;
DROP POLICY IF EXISTS "Vendas RLS Policy" ON public.vendas;
DROP POLICY IF EXISTS "Financeiro RLS Policy" ON public.financeiro;
DROP POLICY IF EXISTS "Auditoria RLS Policy" ON public.auditoria;
`;
