import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { useStore, Client, Order, Visit, FuelEntry, MaintenanceEntry, PaymentMethod } from '../store';
import { getAllVendedoresLogins, createVendedorLogin, deleteVendedorLogin, updateVendedorLogin, getAllRemoteAudits } from '../lib/supabase';
import { 
  TrendingUp, 
  Users, 
  Calendar, 
  SlidersHorizontal, 
  ArrowUpRight, 
  TrendingDown, 
  FileText, 
  Search, 
  Sparkles, 
  RefreshCw, 
  LogOut, 
  MapPin, 
  User, 
  CircleDollarSign, 
  Percent, 
  Layers, 
  Check, 
  ChevronDown, 
  Trash2, 
  Plus, 
  Download, 
  Smartphone, 
  Printer, 
  X,
  Settings,
  Tag,
  Globe,
  Share2,
  Edit2,
  Save,
  Upload,
  CheckCircle2,
  AlertTriangle,
  History
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie, 
  Legend,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';

const LABELS_VARS = [
  'Aniversário',
  'Antigo',
  'Chamou Cliente',
  'Transferido',
  'Comprou',
  'Não Retornou',
  'Retornou'
];

interface MultiSelectProps {
  label: string;
  icon: React.ReactNode;
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}

function MultiSelect({ label, icon, options, selectedValues, onChange, placeholder }: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleOption = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter(v => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const handleSelectAll = () => onChange(options);
  const handleClearAll = () => onChange([]);

  const isAllSelected = selectedValues.length === options.length;

  return (
    <div ref={containerRef} className={cn("relative select-none text-left", isOpen ? "z-50" : "z-10")}>
      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">{label}</span>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-11 px-3 bg-[#0d1321] border border-slate-800 rounded-xl text-xs font-bold text-slate-200 flex items-center justify-between hover:border-emerald-500/50 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-2 truncate">
          {icon}
          <span className="truncate">
            {selectedValues.length === 0 ? placeholder : isAllSelected ? `Todos (${options.length})` : `${selectedValues.length} Selecionados`}
          </span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute left-0 right-0 mt-1.5 bg-[#0e172a] border border-slate-800 rounded-xl shadow-2xl z-50 p-2.5 max-h-60 overflow-y-auto space-y-1"
          >
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 text-[10px] uppercase font-black text-emerald-400">
              <button type="button" onClick={handleSelectAll} className="hover:text-emerald-300">Marcar Todos</button>
              <button type="button" onClick={handleClearAll} className="hover:text-rose-400">Limpar</button>
            </div>
            <div className="space-y-0.5">
              {options.map(option => {
                const isSelected = selectedValues.includes(option);
                return (
                  <label
                    key={option}
                    className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-800/60 rounded-lg cursor-pointer transition-colors text-xs font-semibold text-slate-300"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleOption(option)}
                      className="rounded border-slate-800 bg-[#070b13] text-emerald-500 focus:ring-transparent accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="capitalize">{option.toLowerCase()}</span>
                  </label>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface GroupedBairrosSelectProps {
  activeCities: any[];
  activeNeighborhoods: any[];
  selectedCities: string[];
  selectedNeighborhoods: string[];
  onChange: (values: string[]) => void;
}

function GroupedBairrosSelect({ 
  activeCities, 
  activeNeighborhoods, 
  selectedCities, 
  selectedNeighborhoods, 
  onChange 
}: GroupedBairrosSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayCities = useMemo(() => {
    if (selectedCities.length === 0) return activeCities;
    return activeCities.filter(c => selectedCities.includes(c.name));
  }, [activeCities, selectedCities]);

  const groupedData = useMemo(() => {
    const result: { cityName: string; cityId: string; items: any[] }[] = [];
    
    displayCities.forEach(city => {
      const cityNeighs = activeNeighborhoods.filter(n => n.cityId === city.id);
      if (cityNeighs.length > 0) {
        result.push({
          cityName: city.name,
          cityId: city.id,
          items: cityNeighs
        });
      }
    });

    return result;
  }, [displayCities, activeNeighborhoods]);

  const handleToggleNeighborhood = (name: string) => {
    if (selectedNeighborhoods.includes(name)) {
      onChange(selectedNeighborhoods.filter(v => v !== name));
    } else {
      onChange([...selectedNeighborhoods, name]);
    }
  };

  const handleSelectAllCity = (items: any[]) => {
    const names = items.map(n => n.name);
    const otherSelected = selectedNeighborhoods.filter(v => !names.includes(v));
    onChange([...otherSelected, ...names]);
  };

  const handleClearAllCity = (items: any[]) => {
    const names = items.map(n => n.name);
    onChange(selectedNeighborhoods.filter(v => !names.includes(v)));
  };

  const handleSelectAllGlobal = () => {
    const allNames = groupedData.flatMap(g => g.items.map(n => n.name));
    onChange(allNames);
  };

  const handleClearAllGlobal = () => {
    onChange([]);
  };

  const totalDisplayedNeighsCount = useMemo(() => {
    return groupedData.flatMap(g => g.items).length;
  }, [groupedData]);

  const displayedSelectedCount = useMemo(() => {
    const allDisplayedNames = groupedData.flatMap(g => g.items.map(n => n.name));
    return selectedNeighborhoods.filter(name => allDisplayedNames.includes(name)).length;
  }, [groupedData, selectedNeighborhoods]);

  const isAllSelected = totalDisplayedNeighsCount > 0 && displayedSelectedCount === totalDisplayedNeighsCount;

  return (
    <div ref={containerRef} className={cn("relative select-none text-left", isOpen ? "z-50" : "z-10")}>
      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Bairros</span>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-11 px-3 bg-[#0d1321] border border-slate-800 rounded-xl text-xs font-bold text-slate-200 flex items-center justify-between hover:border-emerald-500/50 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-2 truncate">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="truncate">
            {selectedNeighborhoods.length === 0 
              ? "Nenhum selecionado" 
              : isAllSelected 
                ? `Todos (${selectedNeighborhoods.length})` 
                : `${selectedNeighborhoods.length} Selecionados`}
          </span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute left-0 right-0 mt-1.5 bg-[#0e172a] border border-slate-800 rounded-xl shadow-2xl z-50 p-2.5 max-h-72 overflow-y-auto space-y-3"
          >
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 text-[10px] uppercase font-black text-emerald-400 font-sans">
              <span className="text-slate-400 font-semibold tracking-wide">Bairros por Cidade</span>
              <div className="flex gap-2.5">
                <button type="button" onClick={handleSelectAllGlobal} className="hover:text-emerald-300">Marcar Todos</button>
                <button type="button" onClick={handleClearAllGlobal} className="hover:text-rose-450">Limpar</button>
              </div>
            </div>

            {groupedData.length === 0 ? (
              <div className="text-[10px] text-slate-500 font-bold text-center py-2 uppercase tracking-wider">Ative cidades primeiro</div>
            ) : (
              <div className="space-y-3">
                {groupedData.map(group => {
                  const groupItemsNames = group.items.map(n => n.name);
                  const selectedInGroup = selectedNeighborhoods.filter(v => groupItemsNames.includes(v));
                  const isGroupAllSelected = selectedInGroup.length === group.items.length;

                  return (
                    <div key={group.cityId} className="border border-slate-800 bg-[#070b13]/60 rounded-xl p-2 space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 px-0.5 text-[10px] uppercase font-black text-slate-400">
                        <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                          <Globe className="w-3 h-3 text-emerald-450" />
                          {group.cityName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (isGroupAllSelected) {
                              handleClearAllCity(group.items);
                            } else {
                              handleSelectAllCity(group.items);
                            }
                          }}
                          className="hover:text-emerald-300 text-emerald-400 font-black cursor-pointer lowercase"
                        >
                          {isGroupAllSelected ? "desmarcar" : "marcar todos"}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pt-0.5">
                        {group.items.map(option => {
                          const isSelected = selectedNeighborhoods.includes(option.name);
                          return (
                            <label
                              key={option.id}
                              className="flex items-center gap-2 px-1 py-1 hover:bg-slate-800/40 rounded cursor-pointer transition-colors text-xs font-semibold text-slate-300"
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleNeighborhood(option.name)}
                                className="rounded border-slate-800 bg-[#070b13] text-emerald-500 focus:ring-transparent accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                              />
                              <span className="capitalize truncate text-[11px] text-slate-300 font-medium" title={option.name}>
                                {option.name.toLowerCase()}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface AdminPanelProps {
  onLogout: () => void;
}

export function AdminPanel({ onLogout }: AdminPanelProps) {
  const store = useStore();

  // Automatic real-time polling sync with Supabase
  useEffect(() => {
    // Run an initial sync immediately on mount
    store.syncWithSupabase();

    // Sincronização em tempo real a cada 6 segundos para manter o Painel Diretor 100% atualizado sem cache
    const interval = setInterval(() => {
      store.syncWithSupabase();
    }, 6000);

    return () => clearInterval(interval);
  }, [store.syncWithSupabase]);

  // Audit and reconciliation states
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isAuditLoading, setIsAuditLoading] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);

  // Function to load remote audit logs
  const loadAuditLogs = async () => {
    setIsAuditLoading(true);
    try {
      const logs = await getAllRemoteAudits();
      setAuditLogs(logs || []);
    } catch (e) {
      console.error('Falha ao listar logs de auditoria:', e);
    } finally {
      setIsAuditLoading(false);
    }
  };

  useEffect(() => {
    if (isAuditOpen) {
      loadAuditLogs();
    }
  }, [isAuditOpen]);

  // Primary filters lists available in system
  const sellersList = useMemo(() => Object.keys(store.userStores || {}), [store.userStores]);

  const activeCities = useMemo(() => {
    const list = [...(store.cities || [])];
    Object.values(store.userStores || {}).forEach(userStore => {
      if (userStore.cities) {
        userStore.cities.forEach(c => {
          if (!list.some(existing => existing.id === c.id)) list.push(c);
        });
      }
    });
    return list;
  }, [store.cities, store.userStores]);

  const activeNeighborhoods = useMemo(() => {
    const list = [...(store.neighborhoods || [])];
    Object.values(store.userStores || {}).forEach(userStore => {
      if (userStore.neighborhoods) {
        userStore.neighborhoods.forEach(n => {
          if (!list.some(existing => existing.id === n.id)) list.push(n);
        });
      }
    });
    return list;
  }, [store.neighborhoods, store.userStores]);

  // Filters State
  const [periodFilter, setPeriodFilter] = useState<'hoje' | 'ontem' | 'semana' | 'mes' | '30_dias' | 'ano' | 'personalizado'>('mes');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  const [selectedSellers, setSelectedSellers] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedNeighborhoods, setSelectedNeighborhoods] = useState<string[]>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>(LABELS_VARS);

  // Initialize and keep selected lists updated with new options as they appear in the database
  const lastSellersList = React.useRef<string[]>([]);
  useEffect(() => {
    const newSellers = sellersList.filter(s => !lastSellersList.current.includes(s));
    if (newSellers.length > 0) {
      setSelectedSellers(prev => {
        const toAdd = newSellers.filter(s => !prev.includes(s));
        return [...prev, ...toAdd];
      });
    }
    lastSellersList.current = sellersList;
  }, [sellersList]);

  const lastActiveCities = React.useRef<string[]>([]);
  useEffect(() => {
    const cityNames = activeCities.map(c => c.name);
    const newCities = cityNames.filter(c => !lastActiveCities.current.includes(c));
    if (newCities.length > 0) {
      setSelectedCities(prev => {
        const toAdd = newCities.filter(c => !prev.includes(c));
        return [...prev, ...toAdd];
      });
    }
    lastActiveCities.current = cityNames;
  }, [activeCities]);

  const lastActiveNeighborhoods = React.useRef<string[]>([]);
  useEffect(() => {
    const neighborhoodNames = activeNeighborhoods.map(n => n.name);
    const newNeighborhoods = neighborhoodNames.filter(n => !lastActiveNeighborhoods.current.includes(n));
    if (newNeighborhoods.length > 0) {
      setSelectedNeighborhoods(prev => {
        const toAdd = newNeighborhoods.filter(n => !prev.includes(n));
        return [...prev, ...toAdd];
      });
    }
    lastActiveNeighborhoods.current = neighborhoodNames;
  }, [activeNeighborhoods]);

  // Administration settings modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importStep, setImportStep] = useState<'upload' | 'config' | 'preview' | 'result'>('upload');
  const [importFile, setImportFile] = useState<File | null>(null);
  
  // Pre-import Config
  const [selectedSellerType, setSelectedSellerType] = useState<'existing' | 'custom'>('existing');
  const [importSellerDefault, setImportSellerDefault] = useState('');
  const [customSellerName, setCustomSellerName] = useState('');
  const [importDateDefault, setImportDateDefault] = useState(new Date().toISOString().split('T')[0]);
  const [importRefMonth, setImportRefMonth] = useState<number>(new Date().getMonth());
  const [importRefYear, setImportRefYear] = useState<number>(new Date().getFullYear());
  
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [importSummary, setImportSummary] = useState<{
    successCount: number;
    errorCount: number;
    duplicatesCount: number;
    errors: string[];
  } | null>(null);

  // Helper selectors
  const findRowValue = (row: any, candidates: string[]): any => {
    for (const c of candidates) {
      if (row[c] !== undefined) return row[c];
    }
    const keys = Object.keys(row);
    for (const k of keys) {
      const kNorm = k.toLowerCase().trim();
      for (const c of candidates) {
        if (kNorm === c.toLowerCase() || kNorm === c.toLowerCase().replace(/[\s_]+/g, '') || kNorm.includes(c.toLowerCase())) {
          return row[k];
        }
      }
    }
    return undefined;
  };

  const parseImportedDate = (val: any, fallbackDate: string, refMonthIdx: number, refYear: number): string => {
    if (val === undefined || val === null) return fallbackDate;

    if (val instanceof Date && !isNaN(val.getTime())) {
      return val.toISOString().split('T')[0];
    }

    if (typeof val === 'number') {
      try {
        const date = new Date((val - 25569) * 86400 * 1000);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0];
        }
      } catch (_) {}
    }

    const str = String(val).trim();
    if (!str) return fallbackDate;

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }

    let matches = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (matches) {
      const day = matches[1].padStart(2, '0');
      const month = matches[2].padStart(2, '0');
      const year = matches[3];
      return `${year}-${month}-${day}`;
    }

    matches = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
    if (matches) {
      const day = matches[1].padStart(2, '0');
      const month = matches[2].padStart(2, '0');
      const century = new Date().getFullYear().toString().slice(0, 2);
      const year = `${century}${matches[3].padStart(2, '0')}`;
      return `${year}-${month}-${day}`;
    }

    // Number matching the day of referential Month/Year
    const dayNum = parseInt(str, 10);
    if (!isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
      const day = String(dayNum).padStart(2, '0');
      const month = String(refMonthIdx + 1).padStart(2, '0');
      return `${refYear}-${month}-${day}`;
    }

    try {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().split('T')[0];
      }
    } catch (_) {}

    return fallbackDate;
  };

  const parseImportedAmount = (val: any): number => {
    if (val === undefined || val === null) return 0;
    if (typeof val === 'number') return val;

    const str = String(val).trim();
    let cleanStr = str.replace(/r\$/i, '').replace(/\s/g, '');
    
    if (cleanStr.includes('.') && cleanStr.includes(',')) {
      cleanStr = cleanStr.replace(/\./g, '').replace(/,/g, '.');
    } else if (cleanStr.includes(',')) {
      cleanStr = cleanStr.replace(/,/g, '.');
    }

    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const handleFileChange = (file: File) => {
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const resultBinary = e.target?.result;
        const workbook = XLSX.read(resultBinary, { type: 'binary', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json(sheet) as any[];

        if (!rawRows || rawRows.length === 0) {
          alert('O arquivo selecionado está vazio ou não possui registros válidos.');
          return;
        }

        const mapped = rawRows.map((row) => {
          const clientName = findRowValue(row, ["cliente", "nome", "nome do cliente", "client", "empresa", "sac"]);
          const dateVal = findRowValue(row, ["data", "data da venda", "data_venda", "date", "dia"]);
          const amountVal = findRowValue(row, ["valor", "valor da venda", "valor_venda", "amount", "preço", "preco", "total", "venda"]);
          const neighborhood = findRowValue(row, ["bairro", "neighborhood", "região", "regiao", "localidade"]);
          const cityName = findRowValue(row, ["cidade", "city", "município", "municipio"]);
          const sellerName = findRowValue(row, ["vendedor", "vendedor responsável", "vendedor_responsavel", "seller", "responsável", "responsavel"]);
          const notes = findRowValue(row, ["observações", "observacao", "observacoes", "obs", "notas", "nota"]);

          return {
            clientName: clientName ? String(clientName).trim() : '',
            dateVal: dateVal !== undefined && dateVal !== null ? dateVal : null,
            amountVal: amountVal !== undefined && amountVal !== null ? amountVal : null,
            neighborhood: neighborhood ? String(neighborhood).trim() : '',
            cityName: cityName ? String(cityName).trim() : '',
            sellerName: sellerName ? String(sellerName).trim() : '',
            notes: notes ? String(notes).trim() : ''
          };
        });

        setParsedRows(mapped);
        
        if (sellersList.length > 0 && !importSellerDefault) {
          setImportSellerDefault(sellersList[0]);
        }

        setImportStep('config');
      } catch (err) {
        alert('Erro ao processar o arquivo de planilha: ' + String(err));
      }
    };
    reader.readAsBinaryString(file);
  };

  const generatePreview = () => {
    const finalSeller = selectedSellerType === 'existing' ? importSellerDefault : customSellerName.trim();
    if (!finalSeller) {
      alert('Selecione ou informe um vendedor de referência para prosseguir!');
      return;
    }

    const preview = parsedRows.map((row, index) => {
      let finalDate = parseImportedDate(row.dateVal, importDateDefault, importRefMonth, importRefYear);
      let finalRowSeller = row.sellerName ? row.sellerName.trim() : finalSeller;
      let finalNeigh = row.neighborhood ? row.neighborhood.trim() : 'CENTRO';
      let finalCityName = row.cityName ? row.cityName.trim() : 'RIO GRANDE';
      let amount = parseImportedAmount(row.amountVal);

      const testSellerCanon = finalRowSeller.toLowerCase();
      const sellerStore = store.userStores?.[testSellerCanon];
      let isDuplicate = false;
      let isInvalid = !row.clientName || amount <= 0 || !finalDate;

      if (sellerStore && !isInvalid) {
        const client = sellerStore.clients?.find(
          c => c.name.toLowerCase() === row.clientName.toLowerCase()
        );
        if (client) {
          isDuplicate = sellerStore.orders?.some(
            o => o.clientId === client.id && o.date.substring(0, 10) === finalDate && Math.abs(o.amount - amount) < 0.01
          ) || false;
        }
      }

      return {
        id: index,
        clientName: row.clientName || 'Cliente Sem Nome',
        amount,
        date: finalDate,
        sellerName: finalRowSeller,
        neighborhood: finalNeigh,
        cityName: finalCityName,
        notes: row.notes,
        isDuplicate,
        isInvalid,
        errorMsg: isInvalid ? (!row.clientName ? 'Nome do cliente ausente' : amount <= 0 ? 'Valor inválido ou menor/igual a zero' : 'Data de venda inválida') : ''
      };
    });

    setPreviewRows(preview);
    setImportStep('preview');
  };

  const handleExecuteImport = () => {
    const validSalesToImport = previewRows.filter(r => !r.isInvalid && !r.isDuplicate).map(r => ({
      clientName: r.clientName,
      neighborhood: r.neighborhood,
      cityName: r.cityName,
      date: r.date,
      amount: r.amount,
      sellerName: r.sellerName,
      notes: r.notes || 'Venda antiga importada'
    }));

    if (validSalesToImport.length === 0) {
      alert('Nenhuma venda válida para importar (todos os registros são inválidos ou duplicados).');
      return;
    }

    const result = store.importSales(validSalesToImport);
    
    const invalidCount = previewRows.filter(r => r.isInvalid).length;
    const dupCount = previewRows.filter(r => r.isDuplicate).length;

    const processedErrors = [...result.errors];
    previewRows.forEach(r => {
      if (r.isInvalid) {
        processedErrors.push(`Venda ${r.id + 1}: ${r.clientName} - ${r.errorMsg}`);
      }
    });

    setImportSummary({
      successCount: result.successCount,
      errorCount: result.errorCount + invalidCount,
      duplicatesCount: result.duplicatesCount + dupCount,
      errors: processedErrors
    });

    setImportStep('result');
  };

  const activeSettingsTab = useState<'logins' | 'locations' | 'promotions' | 'android'>('logins')[0];
  const [activeSettingsTabReal, setActiveSettingsTab] = useState<'logins' | 'locations' | 'promotions' | 'android'>('logins');
  const [vendedorLogins, setVendedorLogins] = useState<any[]>([]);
  const [newSellerUser, setNewSellerUser] = useState('');
  const [newSellerPass, setNewSellerPass] = useState('');
  const [editingSellerId, setEditingSellerId] = useState<string | null>(null);
  const [editingSellerUser, setEditingSellerUser] = useState('');
  const [editingSellerPass, setEditingSellerPass] = useState('');
  const [newCityName, setNewCityName] = useState('');
  const [newNeighName, setNewNeighName] = useState('');
  const [selectedCityNeigh, setSelectedCityNeigh] = useState('');

  // Weekly promotion state
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoValid, setPromoValid] = useState('');
  const [promoImage, setPromoImage] = useState('');

  const [promotionsList, setPromotionsList] = useState<any[]>(() => 
    store.weeklyPromotions && store.weeklyPromotions.length > 0 
      ? store.weeklyPromotions 
      : (store.weeklyPromotion ? [store.weeklyPromotion] : [])
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 2 * 1024 * 1024) {
      alert('A imagem é muito grande! Escolha uma imagem de até 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPromoImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Android build config
  const [androidAppName, setAndroidAppName] = useState(() => localStorage.getItem('androidAppName') || 'Rotas Mobile');
  const [androidPackageId, setAndroidPackageId] = useState(() => localStorage.getItem('androidPackageId') || 'com.rotas.vendedores');
  const [androidVersion, setAndroidVersion] = useState(() => localStorage.getItem('androidVersion') || '1.0.0');
  const [isSavingAndroid, setIsSavingAndroid] = useState(false);

  // Load logins
  const loadLogins = async () => {
    try {
      const logins = await getAllVendedoresLogins();
      setVendedorLogins(logins || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isSettingsOpen) {
      loadLogins();
    }
  }, [isSettingsOpen]);

  // Interactive Graphic Panel choices
  const [selectedChartType, setSelectedChartType] = useState<'pizza' | 'colunas' | 'linhas'>('colunas');
  const [chartMetric, setChartMetric] = useState<string>('vendedor');

  // Sync default metrics on chart type change
  useEffect(() => {
    if (selectedChartType === 'pizza') setChartMetric('vendedor');
    else if (selectedChartType === 'colunas') setChartMetric('vendedor');
    else if (selectedChartType === 'linhas') setChartMetric('evolucao');
  }, [selectedChartType]);

  // Period comparison choice
  const [comparisonType, setComparisonType] = useState<'jan_fev' | 'mar_abr' | 'mes_anterior' | 'ano_anterior'>('mes_anterior');

  // Client city name lookup helper
  const getClientCityName = (neighborhoodStr: string) => {
    if (!neighborhoodStr) return 'OUTRAS';
    const neighObj = activeNeighborhoods.find(n => n.name.toLowerCase() === neighborhoodStr.toLowerCase());
    if (neighObj) {
      const cityObj = activeCities.find(c => c.id === neighObj.cityId);
      if (cityObj) return cityObj.name;
    }
    return 'OUTRAS';
  };

  // Compile unified datasets
  const aggregatedData = useMemo(() => {
    const clients: any[] = [];
    const orders: any[] = [];
    const goals: { [key: string]: any } = {};

    Object.entries(store.userStores || {}).forEach(([username, data]) => {
      goals[username] = data.goals || { monthlyGoal: 100000, commissionRate: 10, fuelExpense: 0 };
      
      const userClients = data.clients || [];
      userClients.forEach(c => {
        const city = getClientCityName(c.neighborhood);
        clients.push({ ...c, sellerName: username, cityName: city });
      });

      const userOrders = data.orders || [];
      userOrders.forEach(o => {
        const client = userClients.find(c => c.id === o.clientId);
        orders.push({
          ...o,
          sellerName: username,
          clientName: client ? client.name : 'Cliente Excluído',
          neighborhood: client ? client.neighborhood || 'OUTROS' : 'OUTROS',
          cityName: client ? getClientCityName(client.neighborhood) : 'OUTRAS',
          labels: client ? client.labels || [] : []
        });
      });
    });

    return { clients, orders, goals };
  }, [store.userStores, activeCities, activeNeighborhoods]);

  // Check if date satisfies chosen Period Filter
  const isWithinPeriod = (orderRawDateStr: string) => {
    if (!orderRawDateStr) return false;
    const orderDateStr = orderRawDateStr.substring(0, 10);
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const oDay = new Date(orderDateStr + 'T12:00:00');
    const orderMidnight = new Date(oDay.getFullYear(), oDay.getMonth(), oDay.getDate());

    if (periodFilter === 'hoje') {
      return orderMidnight.getTime() === todayMidnight.getTime();
    }
    if (periodFilter === 'ontem') {
      const yesterday = new Date(todayMidnight);
      yesterday.setDate(yesterday.getDate() - 1);
      return orderMidnight.getTime() === yesterday.getTime();
    }
    if (periodFilter === 'semana') {
      // Esta semana - de segunda a domingo da semana atual
      const currentMonday = new Date(todayMidnight);
      const dayOfWeek = currentMonday.getDay();
      const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      currentMonday.setDate(currentMonday.getDate() - distanceToMonday);
      
      const currentSunday = new Date(currentMonday);
      currentSunday.setDate(currentSunday.getDate() + 6);
      
      return orderMidnight >= currentMonday && orderMidnight <= currentSunday;
    }
    if (periodFilter === 'mes') {
      return orderMidnight.getMonth() === today.getMonth() && orderMidnight.getFullYear() === today.getFullYear();
    }
    if (periodFilter === '30_dias') {
      const thirtyDaysAgo = new Date(todayMidnight);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return orderMidnight >= thirtyDaysAgo && orderMidnight <= todayMidnight;
    }
    if (periodFilter === 'ano') {
      return orderMidnight.getFullYear() === today.getFullYear();
    }
    if (periodFilter === 'personalizado') {
      if (!customStartDate || !customEndDate) return true;
      const start = new Date(customStartDate + 'T00:00:00');
      const end = new Date(customEndDate + 'T23:59:59');
      return orderMidnight >= start && orderMidnight <= end;
    }
    return true;
  };

  const matchesLabelFilter = (clientLabels: string[]) => {
    if (selectedLabels.length === LABELS_VARS.length) return true;
    if (!clientLabels || clientLabels.length === 0) return false;
    return clientLabels.some(l => selectedLabels.includes(l));
  };

  // CROSS-REFERENCED FILTERED ARRAYS
  const filteredOrders = useMemo(() => {
    return aggregatedData.orders.filter(o => {
      if (!isWithinPeriod(o.date)) return false;
      if (!selectedSellers.includes(o.sellerName)) return false;
      const cityUnknown = o.cityName === 'OUTRAS' || !o.cityName;
      const neighUnknown = o.neighborhood === 'OUTROS' || !o.neighborhood;
      if (!cityUnknown && !selectedCities.includes(o.cityName)) return false;
      if (!neighUnknown && !selectedNeighborhoods.includes(o.neighborhood)) return false;
      if (!matchesLabelFilter(o.labels)) return false;
      return true;
    });
  }, [aggregatedData.orders, periodFilter, customStartDate, customEndDate, selectedSellers, selectedCities, selectedNeighborhoods, selectedLabels]);

  // Sort orders descending by custom date and time to show latest completed transcations first
  const latestSales = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      const dateA = `${a.date}T${a.time || '00:00'}`;
      const dateB = `${b.date}T${b.time || '00:00'}`;
      return dateB.localeCompare(dateA);
    }).slice(0, 15);
  }, [filteredOrders]);

  // MAIN CARDS (KPIs)
  const totalVendido = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + o.amount, 0);
  }, [filteredOrders]);

  const totalPedidos = filteredOrders.length;

  const ticketMedio = totalPedidos > 0 ? totalVendido / totalPedidos : 0;

  const clientesAtivos = useMemo(() => {
    const uniqueIds = new Set(filteredOrders.map(o => o.clientId));
    return uniqueIds.size;
  }, [filteredOrders]);

  const comissaoTotal = useMemo(() => {
    return filteredOrders.reduce((sum, o) => {
      const commissionRate = aggregatedData.goals[o.sellerName]?.commissionRate ?? 10;
      return sum + (o.amount * (commissionRate / 100));
    }, 0);
  }, [filteredOrders, aggregatedData.goals]);

  // Meta Target summed of selected sellers
  const totalMetaGoal = useMemo(() => {
    return selectedSellers.reduce((sum, name) => {
      const sellerGoal = aggregatedData.goals[name]?.monthlyGoal ?? 100000;
      return sum + sellerGoal;
    }, 0);
  }, [selectedSellers, aggregatedData.goals]);

  const metaAtingida = totalMetaGoal > 0 ? Math.round((totalVendido / totalMetaGoal) * 100) : 0;

  // PERIOD COMPARISON LOGIC
  const comparisonData = useMemo(() => {
    let dateA: [string, string] = ['', ''];
    let dateB: [string, string] = ['', ''];
    let labelA = 'Período A';
    let labelB = 'Período B';

    if (comparisonType === 'jan_fev') {
      dateA = ['2026-01-01', '2026-01-31'];
      dateB = ['2026-02-01', '2026-02-28'];
      labelA = 'Janeiro';
      labelB = 'Fevereiro';
    } else if (comparisonType === 'mar_abr') {
      dateA = ['2026-03-01', '2026-03-31'];
      dateB = ['2026-04-01', '2026-04-30'];
      labelA = 'Março';
      labelB = 'Abril';
    } else if (comparisonType === 'mes_anterior') {
      dateA = ['2026-05-01', '2026-05-31'];
      dateB = ['2026-06-01', '2026-06-30'];
      labelA = 'Mês Anterior';
      labelB = 'Mês Atual';
    } else if (comparisonType === 'ano_anterior') {
      dateA = ['2025-01-01', '2025-12-31'];
      dateB = ['2026-01-01', '2026-12-31'];
      labelA = 'Ano Anterior';
      labelB = 'Ano Atual';
    }

    const filterPeriodOrders = (start: string, end: string) => {
      const s = new Date(start + 'T00:00:00');
      const e = new Date(end + 'T23:59:59');
      return aggregatedData.orders.filter(o => {
        const cleanDateStr = o.date.substring(0, 10);
        const oDay = new Date(cleanDateStr + 'T12:00:00');
        if (oDay < s || oDay > e) return false;
        if (!selectedSellers.includes(o.sellerName)) return false;
        const cityUnknown = o.cityName === 'OUTRAS' || !o.cityName;
        const neighUnknown = o.neighborhood === 'OUTROS' || !o.neighborhood;
        if (!cityUnknown && !selectedCities.includes(o.cityName)) return false;
        if (!neighUnknown && !selectedNeighborhoods.includes(o.neighborhood)) return false;
        if (!matchesLabelFilter(o.labels)) return false;
        return true;
      });
    };

    const ordersA = filterPeriodOrders(dateA[0], dateA[1]);
    const ordersB = filterPeriodOrders(dateB[0], dateB[1]);

    const salesValA = ordersA.reduce((sum, o) => sum + o.amount, 0);
    const salesValB = ordersB.reduce((sum, o) => sum + o.amount, 0);

    const countA = ordersA.length;
    const countB = ordersB.length;

    const salesDiff = salesValA > 0 ? ((salesValB - salesValA) / salesValA) * 100 : salesValB > 0 ? 100 : 0;
    const ordersDiff = countA > 0 ? ((countB - countA) / countA) * 100 : countB > 0 ? 100 : 0;

    return {
      labelA, labelB,
      salesValA, salesValB,
      countA, countB,
      salesDiff, ordersDiff,
      ordersA, ordersB
    };
  }, [comparisonType, aggregatedData.orders, selectedSellers, selectedCities, selectedNeighborhoods, selectedLabels]);

  // CHARTS DATA PREPARATION
  const chartData = useMemo(() => {
    if (selectedChartType === 'pizza') {
      const map: { [key: string]: number } = {};
      filteredOrders.forEach(o => {
        const key = chartMetric === 'vendedor' ? o.sellerName : chartMetric === 'cidade' ? o.cityName : o.neighborhood;
        map[key] = (map[key] || 0) + o.amount;
      });
      return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    }

    if (selectedChartType === 'colunas') {
      if (chartMetric === 'mes') {
        const map: { [key: number]: number } = {};
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        filteredOrders.forEach(o => {
          const cleanDate = o.date.substring(0, 10);
          const mIdx = parseInt(cleanDate.split('-')[1]) - 1;
          if (!isNaN(mIdx)) map[mIdx] = (map[mIdx] || 0) + o.amount;
        });
        return months.map((name, i) => ({ name, value: map[i] || 0 }));
      }
      
      const map: { [key: string]: number } = {};
      filteredOrders.forEach(o => {
        const key = chartMetric === 'vendedor' ? o.sellerName : o.cityName;
        map[key] = (map[key] || 0) + o.amount;
      });
      return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    }

    // Linhas
    if (chartMetric === 'evolucao') {
      const map: { [key: string]: number } = {};
      filteredOrders.forEach(o => { 
        const cleanDate = o.date.substring(0, 10);
        map[cleanDate] = (map[cleanDate] || 0) + o.amount; 
      });
      return Object.entries(map).map(([date, value]) => ({
        name: date.split('-').reverse().slice(0, 2).join('/'),
        raw: date,
        value
      })).sort((a, b) => a.raw.localeCompare(b.raw));
    }

    if (chartMetric === 'crescimento') {
      const map: { [key: number]: number } = {};
      const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      filteredOrders.forEach(o => {
        const cleanDate = o.date.substring(0, 10);
        const mIdx = parseInt(cleanDate.split('-')[1]) - 1;
        if (!isNaN(mIdx)) map[mIdx] = (map[mIdx] || 0) + o.amount;
      });
      return months.map((name, i) => ({ name, value: map[i] || 0 }));
    }

    // Comparison Trend lines
    const dayData: any[] = [];
    const salesA: { [key: number]: number } = {};
    const salesB: { [key: number]: number } = {};

    comparisonData.ordersA.forEach(o => {
      const cleanDate = o.date.substring(0, 10);
      const day = parseInt(cleanDate.split('-')[2]);
      if (!isNaN(day)) salesA[day] = (salesA[day] || 0) + o.amount;
    });

    comparisonData.ordersB.forEach(o => {
      const cleanDate = o.date.substring(0, 10);
      const day = parseInt(cleanDate.split('-')[2]);
      if (!isNaN(day)) salesB[day] = (salesB[day] || 0) + o.amount;
    });

    for (let d = 1; d <= 31; d++) {
      dayData.push({
        name: `${d}`,
        [comparisonData.labelA]: salesA[d] || 0,
        [comparisonData.labelB]: salesB[d] || 0
      });
    }
    return dayData;
  }, [selectedChartType, chartMetric, filteredOrders, comparisonData]);

  // LEADERBOARDS
  const sellersRanking = useMemo(() => {
    return selectedSellers.map(name => {
      const ops = filteredOrders.filter(o => o.sellerName === name);
      const total = ops.reduce((sum, o) => sum + o.amount, 0);
      const comRate = aggregatedData.goals[name]?.commissionRate ?? 10;
      const commission = ops.reduce((sum, o) => sum + (o.amount * (comRate / 100)), 0);
      return { vendedor: name, vendas: total, pedidos: ops.length, comissao: commission };
    }).sort((a, b) => b.vendas - a.vendas);
  }, [filteredOrders, selectedSellers, aggregatedData.goals]);

  const neighborhoodsRanking = useMemo(() => {
    const mapVal: { [key: string]: number } = {};
    const mapCount: { [key: string]: number } = {};
    selectedNeighborhoods.forEach(n => { mapVal[n] = 0; mapCount[n] = 0; });
    filteredOrders.forEach(o => {
      if (mapVal[o.neighborhood] !== undefined) {
        mapVal[o.neighborhood] += o.amount;
        mapCount[o.neighborhood] += 1;
      }
    });
    return Object.entries(mapVal).map(([name, sum]) => ({
      bairro: name,
      vendas: sum,
      pedidos: mapCount[name] || 0
    })).sort((a, b) => b.vendas - a.vendas).slice(0, 8);
  }, [filteredOrders, selectedNeighborhoods]);

  const citiesRanking = useMemo(() => {
    const mapVal: { [key: string]: number } = {};
    const mapCount: { [key: string]: number } = {};
    selectedCities.forEach(c => { mapVal[c] = 0; mapCount[c] = 0; });
    filteredOrders.forEach(o => {
      if (mapVal[o.cityName] !== undefined) {
        mapVal[o.cityName] += o.amount;
        mapCount[o.cityName] += 1;
      }
    });
    return Object.entries(mapVal).map(([name, sum]) => ({
      cidade: name,
      vendas: sum,
      pedidos: mapCount[name] || 0
    })).sort((a, b) => b.vendas - a.vendas);
  }, [filteredOrders, selectedCities]);

  // EXPORT FUNCTIONS
  const handleExportCSV = () => {
    const header = "Vendedor;Cliente;Bairro;Cidade;Data;Valor;Forma Pagamento;Rótulos\r\n";
    const rows = filteredOrders.map(o => {
      return `${o.sellerName};${o.clientName};${o.neighborhood};${o.cityName};${o.date};${o.amount};${o.paymentMethod};${o.labels.join(', ')}`;
    }).join("\r\n");

    const blob = new Blob(["\uFEFF" + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio_analitico_2ms_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  // ADMIN ACTIONS (Sellers accounts config, etc)
  const handleCreateSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSellerUser.trim() || !newSellerPass.trim()) return alert('Insira usuário e senha!');
    try {
      const res = await createVendedorLogin(newSellerUser.trim(), newSellerPass.trim());
      if (res.success) {
        alert('Vendedor cadastrado com sucesso!');
        setNewSellerUser('');
        setNewSellerPass('');
        loadLogins();
      } else {
        alert(`Erro ao cadastrar vendedor: ${res.error || 'Erro desconhecido'}`);
      }
    } catch (err: any) {
      alert(`Erro ao cadastrar vendedor: ${err.message || 'Erro inesperado'}`);
    }
  };

  const handleDeleteSeller = async (id: string) => {
    const target = vendedorLogins.find(v => v.id === id);
    if (target && target.username === 'adm2ms') {
      return alert('Não é permitido excluir a conta do administrador (adm2ms)!');
    }
    if (!confirm('Deseja excluir este login?')) return;
    try {
      const res = await deleteVendedorLogin(id);
      if (res.success) {
        alert('Login de vendedor removido.');
        loadLogins();
      } else {
        alert(`Erro ao deletar login: ${res.error || 'Erro desconhecido'}`);
      }
    } catch (e: any) {
      alert(`Erro ao deletar login: ${e.message || 'Erro inesperado'}`);
    }
  };

  const handleUpdateSeller = async (id: string) => {
    if (!editingSellerUser.trim() || !editingSellerPass.trim()) {
      return alert('Insira usuário e senha!');
    }
    try {
      const canonical = editingSellerUser.trim().toLowerCase();
      const oldLogin = vendedorLogins.find(v => v.id === id);

      if (oldLogin && oldLogin.username === 'adm2ms' && canonical !== 'adm2ms') {
        return alert('O usuário do administrador não pode ser alterado! Deve continuar sendo "adm2ms".');
      }
      if (canonical === 'adm2ms' && oldLogin && oldLogin.username !== 'adm2ms') {
        return alert('Não é permitido alterar outro usuário para o nome reservado "adm2ms".');
      }

      const response = await updateVendedorLogin(id, {
        username: canonical,
        password: editingSellerPass.trim()
      });
      if (response.success) {
        alert('Login atualizado com sucesso!');
        setEditingSellerId(null);
        loadLogins();
      } else {
        alert(response.error || 'Erro ao atualizar login.');
      }
    } catch (e: any) {
      alert('Erro ao atualizar login.');
    }
  };

  const handleAddCity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;
    store.addCity(newCityName.trim());
    setNewCityName('');
    alert('Cidade salva!');
  };

  const handleAddNeigh = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCityNeigh || !newNeighName.trim()) return alert('Selecione a cidade e escreva o bairro!');
    store.addNeighborhood(newNeighName.trim(), selectedCityNeigh);
    setNewNeighName('');
    alert('Bairro salvo!');
  };

  const handleAddPromotion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoTitle.trim() || !promoDesc.trim() || !promoValid.trim()) {
      return alert('Preencha os campos obrigatórios!');
    }
    const newPromo = {
      title: promoTitle.trim(),
      description: promoDesc.trim(),
      validUntil: promoValid.trim(),
      imageUrl: promoImage
    };
    const updatedList = [...promotionsList, newPromo];
    setPromotionsList(updatedList);
    store.updatePromotion(updatedList[0], updatedList);

    // clear fields
    setPromoTitle('');
    setPromoDesc('');
    setPromoValid('');
    setPromoImage('');
    alert('Nova promoção cadastrada com sucesso!');
  };

  const handleDeletePromotion = (index: number) => {
    if (!confirm('Deseja realmente remover esta promoção?')) return;
    const updatedList = promotionsList.filter((_, i) => i !== index);
    setPromotionsList(updatedList);
    store.updatePromotion(updatedList[0] || null, updatedList);
    alert('Promoção removida!');
  };

  const handleSaveAndroidConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAndroid(true);
    localStorage.setItem('androidAppName', androidAppName);
    localStorage.setItem('androidPackageId', androidPackageId);
    localStorage.setItem('androidVersion', androidVersion);
    setTimeout(() => {
      setIsSavingAndroid(false);
      alert('Configuração salva com sucesso!');
    }, 400);
  };

  const COLORS_PALETTE = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#ef4444', '#14b8a6'];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans flex flex-col select-none print:bg-white print:text-black">
      
      {/* HEADER SECTION (HIDDEN ON PRINT) */}
      <header className="bg-[#111827] border-b border-slate-800 p-4 sticky top-0 z-20 shadow-lg print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-md">
              <TrendingUp className="w-5.5 h-5.5 text-white stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Painel Diretor
                </span>
              </div>
              <h1 className="text-lg font-black text-white leading-tight">
                2'MS <span className="text-emerald-400">EMBALAGENS</span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={isReconciling}
              onClick={async () => {
                setIsReconciling(true);
                try {
                  await store.reconcileLocalToSupabase();
                  alert('Varredura completa e reconciliação concluídas! Todas as vendas locais e remotas foram consolidadas e o painel foi atualizado.');
                } catch (e: any) {
                  alert('Erro ao reconciliar base de dados: ' + (e.message || String(e)));
                } finally {
                  setIsReconciling(false);
                }
              }}
              className={cn(
                "p-2.5 border rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black uppercase tracking-wider",
                isReconciling
                  ? "bg-amber-500/10 border-amber-500/20 text-amber-400 cursor-not-allowed"
                  : "bg-teal-500/10 border-teal-500/30 hover:bg-teal-500/20 hover:border-teal-500/50 text-teal-400 hover:text-white"
              )}
              title="Varre e sincroniza todos os dados retroativos localmente para o banco central do Supabase"
            >
              <RefreshCw className={cn("w-4 h-4 text-teal-400", isReconciling && "animate-spin")} />
              {isReconciling ? "Reconciliando..." : "Reconciliar Dados"}
            </button>

            <button
              onClick={() => setIsAuditOpen(true)}
              className="p-2.5 bg-indigo-505 border border-indigo-500/25 hover:bg-slate-800 hover:border-indigo-500/50 text-indigo-400 hover:text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black uppercase tracking-wider"
              title="Histórico de Auditoria de Vendas"
            >
              <History className="w-4 h-4 text-indigo-400" />
              Auditoria
            </button>

            <button
              onClick={() => {
                setImportStep('upload');
                setImportFile(null);
                setParsedRows([]);
                setPreviewRows([]);
                setImportSummary(null);
                setIsImportOpen(true);
              }}
              className="p-2.5 bg-slate-905 border border-slate-800 hover:bg-slate-800/80 hover:border-emerald-500/30 text-emerald-400 hover:text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black uppercase tracking-wider"
              title="Importar vendas via Excel (.xlsx) ou CSV"
            >
              <Upload className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
              Importar Vendas
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-750 text-slate-300 hover:text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black uppercase tracking-wider"
              title="Configurações e Logins"
            >
              <Settings className="w-4 h-4 text-emerald-400" />
              Opções
            </button>
            <button
              onClick={onLogout}
              className="p-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 hover:border-rose-500/30 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black uppercase tracking-wider"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* DASHBOARD GRID CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-6 print:p-0">
        
        {/* UPPER DYNAMIC INPUT FILTERS (HIDDEN ON PRINT) */}
        <section className="bg-[#111827]/80 border border-slate-800/80 rounded-3xl p-5 shadow-xl print:hidden text-left space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
            <SlidersHorizontal className="w-4.5 h-4.5 text-emerald-400" />
            <h2 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider font-sans">
              Central de Controladoria e Filtros Cruzados
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            
            {/* Period Filter Selector */}
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Período</span>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={periodFilter}
                  onChange={(e) => setPeriodFilter(e.target.value as any)}
                  className="w-full h-11 pl-9 pr-4 bg-[#0d1321] border border-slate-800 rounded-xl text-xs font-bold text-slate-200 outline-none hover:border-emerald-500/50 cursor-pointer appearance-none uppercase"
                >
                  <option value="hoje">Hoje</option>
                  <option value="ontem">Ontem</option>
                  <option value="semana">Esta Semana</option>
                  <option value="mes">Este Mês</option>
                  <option value="30_dias">Últimos 30 dias</option>
                  <option value="ano">Ano Atual</option>
                  <option value="personalizado">Período Personalizado</option>
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Vendedores Multi selection */}
            <MultiSelect
              label="Vendedores"
              icon={<User className="w-4 h-4 text-emerald-400" />}
              options={sellersList}
              selectedValues={selectedSellers}
              onChange={setSelectedSellers}
              placeholder="Selecionar..."
            />

            {/* Cidades Multi selection */}
            <MultiSelect
              label="Cidades"
              icon={<Globe className="w-4 h-4 text-emerald-400" />}
              options={activeCities.map(c => c.name)}
              selectedValues={selectedCities}
              onChange={setSelectedCities}
              placeholder="Selecionar..."
            />

            {/* Bairros Multi selection */}
            <GroupedBairrosSelect
              activeCities={activeCities}
              activeNeighborhoods={activeNeighborhoods}
              selectedCities={selectedCities}
              selectedNeighborhoods={selectedNeighborhoods}
              onChange={setSelectedNeighborhoods}
            />

            {/* Rótulos Etiquetas */}
            <MultiSelect
              label="Rótulos Clientes"
              icon={<Tag className="w-4 h-4 text-emerald-400" />}
              options={LABELS_VARS}
              selectedValues={selectedLabels}
              onChange={setSelectedLabels}
              placeholder="Selecionar..."
            />

          </div>

          {/* Custom Date Picker inputs when periodFilter is custom */}
          {periodFilter === 'personalizado' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-[#0d1321] border border-slate-800 rounded-2xl animate-fade-in max-w-xl">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Data Inicial</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full bg-[#070b13] border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Data Final</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full bg-[#070b13] border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}
        </section>

        {/* PRIMARY EXECUTIVE KPI CARDS */}
        <section className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4 text-left">
          
          {/* CARDS */}
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Total Vendido</span>
            <span className="text-lg sm:text-xl font-black text-emerald-400 mt-2 select-all">
              {totalVendido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Total Pedidos</span>
            <span className="text-lg sm:text-xl font-black text-white mt-2">
              {totalPedidos}
            </span>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Ticket Médio</span>
            <span className="text-lg sm:text-xl font-black text-blue-400 mt-2 select-all">
              {ticketMedio.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Clientes Ativos</span>
            <span className="text-lg sm:text-xl font-black text-cyan-400 mt-2">
              {clientesAtivos}
            </span>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Comissão Total</span>
            <span className="text-lg sm:text-xl font-black text-yellow-400 mt-2 select-all">
              {comissaoTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between relative overflow-hidden">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Meta Atingida</span>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-lg sm:text-xl font-black text-pink-400">{metaAtingida}%</span>
              <span className="text-[9px] text-slate-500 font-bold">de R$ {(totalMetaGoal/1000).toFixed(0)}k</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1 bg-opacity-40">
              <div className="bg-pink-500 h-full transition-all" style={{ width: `${Math.min(100, metaAtingida)}%` }} />
            </div>
          </div>

        </section>

        {/* INTERACTIVE GRAPHS PANEL SECTION */}
        <section className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4.5 h-4.5 text-emerald-400" />
                Inteligência Analítica e Métricas Gráficas
              </h2>
            </div>
            
            {/* GRAPHS TOGGLE TABS (HIDDEN ON PRINT) */}
            <div className="flex bg-[#0d1321] p-1 rounded-xl border border-slate-800 gap-1 print:hidden">
              <button
                onClick={() => setSelectedChartType('colunas')}
                className={cn(
                  "py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer",
                  selectedChartType === 'colunas' ? "bg-slate-850 text-emerald-400" : "text-slate-400 hover:text-white"
                )}
              >
                Colunas
              </button>
              <button
                onClick={() => setSelectedChartType('pizza')}
                className={cn(
                  "py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer",
                  selectedChartType === 'pizza' ? "bg-slate-850 text-emerald-400" : "text-slate-400 hover:text-white"
                )}
              >
                Pizza
              </button>
              <button
                onClick={() => setSelectedChartType('linhas')}
                className={cn(
                  "py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer",
                  selectedChartType === 'linhas' ? "bg-slate-850 text-emerald-400" : "text-slate-400 hover:text-white"
                )}
              >
                Linhas
              </button>
            </div>
          </div>

          {/* DYNAMIC METRIC SELECTION CORRESPONDING TO CURRENT CHART TYPE (HIDDEN ON PRINT) */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mr-1">Filtrar Gráfico por:</span>
            {selectedChartType === 'pizza' && (
              <>
                {['vendedor', 'cidade', 'bairro'].map(m => (
                  <button
                    key={m}
                    onClick={() => setChartMetric(m)}
                    className={cn(
                      "py-1 px-2.5 rounded-full text-[9px] font-black uppercase border transition-all cursor-pointer",
                      chartMetric === m ? "bg-emerald-500/15 border-emerald-500 text-emerald-400" : "bg-slate-900 border-slate-800 text-slate-400"
                    )}
                  >
                    {m === 'vendedor' ? 'Vendedores' : m === 'cidade' ? 'Cidades' : 'Bairros'}
                  </button>
                ))}
              </>
            )}
            {selectedChartType === 'colunas' && (
              <>
                {['mes', 'vendedor', 'cidade'].map(m => (
                  <button
                    key={m}
                    onClick={() => setChartMetric(m)}
                    className={cn(
                      "py-1 px-2.5 rounded-full text-[9px] font-black uppercase border transition-all cursor-pointer",
                      chartMetric === m ? "bg-emerald-500/15 border-emerald-500 text-emerald-400" : "bg-slate-900 border-slate-800 text-slate-400"
                    )}
                  >
                    {m === 'mes' ? 'Mês do Ano' : m === 'vendedor' ? 'Vendedor' : 'Cidade'}
                  </button>
                ))}
              </>
            )}
            {selectedChartType === 'linhas' && (
              <>
                {['evolucao', 'crescimento', 'comparacao'].map(m => (
                  <button
                    key={m}
                    onClick={() => setChartMetric(m)}
                    className={cn(
                      "py-1 px-2.5 rounded-full text-[9px] font-black uppercase border transition-all cursor-pointer",
                      chartMetric === m ? "bg-emerald-500/15 border-emerald-500 text-emerald-400" : "bg-slate-900 border-slate-800 text-slate-400"
                    )}
                  >
                    {m === 'evolucao' ? 'Evolução Diária' : m === 'crescimento' ? 'Crescimento Mensal' : 'Comparação de Períodos'}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* THE CHART STAGE CANVAS */}
          <div className="h-72 w-full pt-1.5">
            {chartData.length === 0 ? (
              <div className="h-full w-full flex items-center justify-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                Sem dados faturados para plotagem.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {selectedChartType === 'colunas' ? (
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={9} fontStyle="bold" tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={9} fontStyle="bold" tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                      labelStyle={{ color: '#94a3b8', fontSize: '10px', fontWeight: 'bold' }}
                      itemStyle={{ color: '#34d399', fontSize: '11px', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : selectedChartType === 'pizza' ? (
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="45%"
                      innerRadius={65}
                      outerRadius={88}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                      itemStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                    />
                    <Legend iconSize={8} formatter={(value) => <span className="text-[10px] font-black uppercase text-slate-300 pr-2">{value}</span>} />
                  </PieChart>
                ) : (
                  <LineChart data={chartData} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={9} fontStyle="bold" tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={9} fontStyle="bold" tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                      labelStyle={{ color: '#94a3b8', fontSize: '10px', fontWeight: 'bold' }}
                      itemStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                    />
                    {chartMetric === 'comparacao' ? (
                      <>
                        <Line type="monotone" dataKey={comparisonData.labelA} stroke="#3b82f6" strokeWidth={3.5} dot={false} />
                        <Line type="monotone" dataKey={comparisonData.labelB} stroke="#10b981" strokeWidth={3.5} dot={false} />
                        <Legend iconSize={8} formatter={(value) => <span className="text-[10px] font-black text-slate-300">{value}</span>} />
                      </>
                    ) : (
                      <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={4} activeDot={{ r: 6 }} dot={false} />
                    )}
                  </LineChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* COMPARISON OF HISTORICAL PERIODS */}
        <section className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                <SharingIcon className="w-4.5 h-4.5 text-blue-400" />
                Comparativo histórico de períodos
              </h2>
            </div>

            {/* COMPARISON DURATION CHOOSER */}
            <div className="relative print:hidden">
              <select
                value={comparisonType}
                onChange={(e) => setComparisonType(e.target.value as any)}
                className="bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-9 text-xs font-bold text-slate-200 outline-none hover:border-blue-500/50 cursor-pointer pr-8 uppercase"
              >
                <option value="mes_anterior">Mês Atual x Mês Anterior</option>
                <option value="jan_fev">Janeiro x Fevereiro</option>
                <option value="mar_abr">Março x Abril</option>
                <option value="ano_anterior">Ano Atual x Anterior</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* COMPARATIVE CARDS */}
            <div className="bg-[#0d1321] border border-slate-850 rounded-2xl p-4 flex items-center justify-between shadow-inner">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Faturamento Consolidado</span>
                <p className="text-xs font-bold text-slate-300">
                  {comparisonData.labelA}: <b className="text-white">{comparisonData.salesValA.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b>
                </p>
                <p className="text-xs font-bold text-slate-300">
                  {comparisonData.labelB}: <b className="text-white">{comparisonData.salesValB.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b>
                </p>
              </div>

              <div className={cn(
                "p-3 rounded-2xl border flex flex-col items-center justify-center text-center w-24 h-20 shadow-lg",
                comparisonData.salesDiff >= 0 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              )}>
                {comparisonData.salesDiff >= 0 ? <ArrowUpRight className="w-5 h-5 mb-1" /> : <TrendingDown className="w-5 h-5 mb-1" />}
                <p className="text-sm font-black tracking-tighter leading-none mt-0.5">
                  {comparisonData.salesDiff >= 0 ? '+' : ''}{comparisonData.salesDiff.toFixed(1)}%
                </p>
                <p className="text-[8px] uppercase font-black tracking-widest text-slate-400 mt-1">
                  {comparisonData.salesDiff >= 0 ? 'Cresceu' : 'Caiu'}
                </p>
              </div>
            </div>

            <div className="bg-[#0d1321] border border-slate-850 rounded-2xl p-4 flex items-center justify-between shadow-inner">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Quantidade de Pedidos</span>
                <p className="text-xs font-bold text-slate-400">
                  {comparisonData.labelA}: <b className="text-slate-200">{comparisonData.countA} pedidos</b>
                </p>
                <p className="text-xs font-bold text-slate-400">
                  {comparisonData.labelB}: <b className="text-slate-200">{comparisonData.countB} pedidos</b>
                </p>
              </div>

              <div className={cn(
                "p-3 rounded-2xl border flex flex-col items-center justify-center text-center w-24 h-20 shadow-lg",
                comparisonData.ordersDiff >= 0 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              )}>
                {comparisonData.ordersDiff >= 0 ? <ArrowUpRight className="w-5 h-5 mb-1" /> : <TrendingDown className="w-5 h-5 mb-1" />}
                <p className="text-sm font-black tracking-tighter leading-none mt-0.5">
                  {comparisonData.ordersDiff >= 0 ? '+' : ''}{comparisonData.ordersDiff.toFixed(1)}%
                </p>
                <p className="text-[8px] uppercase font-black tracking-widest text-slate-400 mt-1">
                  {comparisonData.ordersDiff >= 0 ? 'Cresceu' : 'Caiu'}
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* FEED DE ÚLTIMAS VENDAS REALIZADAS (NOVO) */}
        <section className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
                <CircleDollarSign className="w-4.5 h-4.5 text-emerald-400" />
                Últimas Vendas Realizadas (Tempo Real)
              </h2>
              <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wide">Linha cronológica das vendas enviadas pelos vendedores integrados ao painel</p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {latestSales.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
                Nenhuma venda registrada para os filtros selecionados.
              </div>
            ) : (
              latestSales.map((sale) => (
                <div 
                  key={sale.id} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-900/30 hover:bg-slate-900/70 rounded-2xl border border-slate-850 hover:border-slate-800 transition-all gap-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center font-black text-sm text-emerald-400 uppercase select-none">
                      {sale.sellerName ? sale.sellerName[0] : 'V'}
                    </span>
                    <div>
                      <div className="text-xs text-slate-300 font-semibold leading-relaxed flex flex-wrap items-center gap-1.5">
                        <span>Vendedor</span>
                        <span className="bg-emerald-500/15 text-emerald-400 text-[10px] font-black uppercase px-2 py-0.5 rounded-lg tracking-wider font-mono">
                          {sale.sellerName}
                        </span>
                        <span>vendeu</span>
                        <span className="text-emerald-400 font-black text-xs sm:text-sm font-mono bg-emerald-950/20 px-2 py-0.5 rounded-lg border border-emerald-500/10">
                          {sale.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </span>
                        <span>para</span>
                        <span className="text-white font-extrabold capitalize max-w-[200px] truncate" title={sale.clientName}>
                          {sale.clientName.toLowerCase()}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 text-[10px] text-slate-500 font-bold font-sans uppercase">
                        <span className="flex items-center gap-1 tracking-wider">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {sale.neighborhood.toLowerCase()} ({sale.cityName.toLowerCase()})
                        </span>
                        <span className="text-slate-700 font-black">•</span>
                        <span className="flex items-center gap-1 tracking-wider">
                          Pagamento: <span className="text-slate-400 font-black uppercase">{sale.paymentMethod}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 justify-between sm:justify-end border-t sm:border-t-0 border-slate-850 pt-2 sm:pt-0 font-sans">
                    <div className="text-slate-500 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      {sale.date.split('-').reverse().join('/')} às {sale.time || '--:--'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* THREE COLUMN LEADERBOARD RANKINGS */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* RANKING VENDEDORES */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              Ranking Vendedores
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-semibold">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="py-2 text-left w-10">Pos</th>
                    <th className="py-2 text-left">Nome</th>
                    <th className="py-2 text-right">Faturado</th>
                    <th className="py-2 text-right">Comissão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 whitespace-nowrap">
                  {sellersRanking.map((item, index) => (
                    <tr key={item.vendedor} className="hover:bg-slate-800/20 transition-all">
                      <td className="py-2.5 text-left text-slate-400 font-bold">#{index + 1}</td>
                      <td className="py-2.5 text-left font-black capitalize text-white">{item.vendedor.replace('.', ' ')}</td>
                      <td className="py-2.5 text-right font-black text-emerald-400">{item.vendas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</td>
                      <td className="py-2.5 text-right text-yellow-400 font-bold">{item.comissao.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* RANKING BAIRROS */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Ranking Bairros
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-semibold">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="py-2 text-left">Bairro</th>
                    <th className="py-2 text-right">Total Vendido</th>
                    <th className="py-2 text-right">Pedidos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 whitespace-nowrap">
                  {neighborhoodsRanking.length === 0 ? (
                    <tr><td colSpan={3} className="py-4 text-center text-slate-500 text-[10px] uppercase font-bold">Sem vendas registradas</td></tr>
                  ) : (
                    neighborhoodsRanking.map((item) => (
                      <tr key={item.bairro} className="hover:bg-slate-800/20 transition-all">
                        <td className="py-2.5 text-left capitalize font-bold text-slate-300">{item.bairro.toLowerCase()}</td>
                        <td className="py-2.5 text-right font-black text-white">{item.vendas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</td>
                        <td className="py-2.5 text-right text-slate-400 font-bold">{item.pedidos}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* RANKING CIDADES */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-5 shadow-xl text-left space-y-4 print:break-inside-avoid">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider pb-2.5 border-b border-slate-800 flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              Ranking Cidades
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-semibold">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="py-2 text-left">Cidade</th>
                    <th className="py-2 text-right">Total Vendido</th>
                    <th className="py-2 text-right">Pedidos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 whitespace-nowrap">
                  {citiesRanking.length === 0 ? (
                    <tr><td colSpan={3} className="py-4 text-center text-slate-500 text-[10px] uppercase font-bold">Sem cidades faturadas</td></tr>
                  ) : (
                    citiesRanking.map((item) => (
                      <tr key={item.cidade} className="hover:bg-slate-800/20 transition-all">
                        <td className="py-2.5 text-left capitalize font-bold text-slate-300">{item.cidade.toLowerCase()}</td>
                        <td className="py-2.5 text-right font-black text-white">{item.vendas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</td>
                        <td className="py-2.5 text-right text-slate-400 font-bold">{item.pedidos}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </section>

        {/* BOTTOM EXPORT PANEL INSTRUCTION CARD (HIDDEN ON PRINT) */}
        <section className="bg-gradient-to-tr from-slate-900 to-[#111827] border border-slate-800 rounded-3xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-left print:hidden">
          <div className="space-y-1">
            <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
              Exportação e Emissão de Relatórios Analíticos
            </h4>
            <p className="text-[11px] text-slate-400">
              Gere planilhas em Excel e relatórios em PDF com todos os dados faturados sob os filtros vigentes.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all uppercase tracking-wider cursor-pointer"
            >
              <Download className="w-4 h-4 text-white" />
              Exportar Excel
            </button>
            <button
              onClick={handlePrint}
              className="py-2.5 px-4 bg-slate-850 hover:bg-slate-800 border border-slate-755 text-white active:scale-95 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all uppercase tracking-wider cursor-pointer"
            >
              <Printer className="w-4 h-4 text-blue-400" />
              Imprimir/PDF
            </button>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="bg-[#111827] border-t border-slate-800 py-6 mt-12 print:hidden text-center sm:text-left">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
          <span>© 1.0.0 • 2'MS Embalagens Administrador</span>
          <span>Atualizações e Métricas em tempo real</span>
        </div>
      </footer>

      {/* SYSTEM ADMINISTRATIVE SETTINGS AND DRAWER SLIDE MODAL (HIDDEN ON PRINT) */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 print:hidden">
            
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Dialog Container */}
            <motion.div
              initial={{ scale: 0.98, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 15 }}
              className="relative bg-[#0d1321] border border-slate-800 rounded-3xl w-full max-w-5xl px-4 py-4 sm:p-5 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-slate-800 mb-4 shrink-0">
                <div className="text-left">
                  <h3 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Settings className="w-4 h-4 text-emerald-400" />
                    Opções e Configurações de Retaguarda
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Administre logins de corretores, campanhas publicitárias e constants geográficas.
                  </p>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Drawer internal tabs */}
              <div className="flex bg-[#070b13] p-1 rounded-xl border border-slate-850 mb-4 gap-1 select-none flex-wrap shrink-0">
                {[
                  { id: 'logins', label: 'Vendedores', icon: User },
                  { id: 'locations', label: 'Cidades e Bairros', icon: MapPin },
                  { id: 'promotions', label: 'Promoção Semanal', icon: Tag },
                  { id: 'android', label: 'Exportar APK (Nativo)', icon: Smartphone }
                ].map(tab => {
                  const Icon = tab.icon;
                  const active = activeSettingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveSettingsTab(tab.id as any)}
                      className={cn(
                        "flex-1 py-1.5 px-3 rounded-lg text-center text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 h-9",
                        active ? "bg-slate-800 text-emerald-450 border border-slate-700 font-extrabold" : "text-slate-400 hover:text-white"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* SCROLLABLE INNER SECTION FOR EACH ADMINISTRATIVE SUBTAB */}
              <div className="flex-1 overflow-y-auto pr-1 text-left space-y-4 scrollbar-thin">
                
                {/* 1. LOGINS */}
                {activeSettingsTab === 'logins' && (
                  <div className="space-y-4 animate-fade-in">
                    <form onSubmit={handleCreateSeller} className="p-4 bg-[#070b13] border border-slate-850 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400">Usuário de Login</label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: pedro.silva"
                          value={newSellerUser}
                          onChange={(e) => setNewSellerUser(e.target.value)}
                          className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400">Senha do Vendedor</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={newSellerPass}
                          onChange={(e) => setNewSellerPass(e.target.value)}
                          className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-10 bg-emerald-500 hover:bg-emerald-600 font-black text-xs uppercase tracking-wider rounded-xl text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Cadastrar
                      </button>
                    </form>

                    {/* Salesperson accounts lists */}
                    <div className="bg-[#070b13] border border-slate-850 rounded-2xl overflow-hidden p-3 space-y-3 animate-fade-in">
                      <div className="border-b border-slate-850 pb-2">
                        <h4 className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">Logins Cadastrados no Supabase</h4>
                        <p className="text-[9px] text-slate-500 mt-0.5">O administrador pode gerenciar credenciais, visualizar senhas cadastradas e excluir contas de vendedores.</p>
                      </div>
                      
                      <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                        {vendedorLogins.length === 0 ? (
                          <div className="py-6 text-center text-xs text-slate-500">Nenhum login de vendedor cadastrado no momento.</div>
                        ) : (
                          vendedorLogins.map(login => {
                            const isEditing = editingSellerId === login.id;
                            
                            if (isEditing) {
                              return (
                                <div key={login.id || login.username} className="p-3 bg-slate-900/60 rounded-2xl border border-emerald-500/30 space-y-3 my-2 text-left animate-fade-in">
                                  <div className="text-[10px] font-black uppercase text-emerald-400">Editando Conta de Vendedor</div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Usuário</label>
                                      <input
                                        type="text"
                                        value={editingSellerUser}
                                        onChange={(e) => setEditingSellerUser(e.target.value)}
                                        className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-2.5 h-8 text-xs font-semibold text-white outline-none focus:border-emerald-500 uppercase"
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Senha do Vendedor</label>
                                      <input
                                        type="text"
                                        value={editingSellerPass}
                                        onChange={(e) => setEditingSellerPass(e.target.value)}
                                        className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-2.5 h-8 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex gap-2 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => setEditingSellerId(null)}
                                      className="px-3 h-8 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-[10px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateSeller(login.id)}
                                      className="px-3.5 h-8 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                                    >
                                      <Save className="w-3.5 h-3.5" /> Salvar
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div key={login.id || login.username} className="flex flex-col sm:flex-row sm:items-center justify-between py-3 px-3.5 bg-slate-900/20 hover:bg-slate-900/50 rounded-2xl transition-all border border-slate-850 gap-3">
                                <div className="flex items-center gap-3">
                                  <span className="w-8 h-8 rounded-full bg-slate-800/80 border border-slate-700/40 flex items-center justify-center font-black text-sm text-emerald-400 uppercase">
                                    {login.username ? login.username[0] : 'V'}
                                  </span>
                                  <div>
                                    <div className="text-xs font-bold text-white capitalize">{login.username.replace('.', ' ')}</div>
                                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">Usuário: <span className="font-mono text-emerald-300/90">{login.username}</span></div>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-3 justify-between sm:justify-end">
                                  <div className="text-xs bg-[#0d1321] px-3 py-1 border border-slate-800 rounded-xl flex items-center gap-1.5 min-w-[130px]">
                                    <span className="text-[9px] font-bold text-slate-500 uppercase">Senha:</span>
                                    <span className="font-mono text-emerald-400 font-black tracking-wider text-xs">
                                      {login.password}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSellerId(login.id);
                                        setEditingSellerUser(login.username);
                                        setEditingSellerPass(login.password);
                                      }}
                                      className="p-1.5 hover:bg-emerald-500/10 text-slate-400 hover:text-emerald-400 rounded-lg transition-colors cursor-pointer"
                                      title="Editar credenciais"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSeller(login.id)}
                                      disabled={login.username === 'adm2ms'}
                                      className="p-1.5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer disabled:opacity-20"
                                      title="Excluir cadastro"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. LOCATIONS SETUP */}
                {activeSettingsTab === 'locations' && (
                  <div className="space-y-4 animate-fade-in grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <form onSubmit={handleAddCity} className="p-4 bg-[#070b13] border border-slate-850 rounded-2xl space-y-3">
                      <h4 className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">Cadastrar Nova Cidade</h4>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Nome da Cidade</label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Rio Grande"
                          value={newCityName}
                          onChange={(e) => setNewCityName(e.target.value)}
                          className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white outline-none"
                        />
                      </div>
                      <button type="submit" className="w-full h-10 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase rounded-xl cursor-pointer">Salvar Cidade</button>
                    </form>

                    <form onSubmit={handleAddNeigh} className="p-4 bg-[#070b13] border border-slate-850 rounded-2xl space-y-3">
                      <h4 className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">Cadastrar Novo Bairro</h4>
                      <div className="space-y-2">
                        <div>
                          <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Cidade do Bairro</label>
                          <select
                            value={selectedCityNeigh}
                            onChange={(e) => setSelectedCityNeigh(e.target.value)}
                            className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs text-white"
                          >
                            <option value="">Selecione...</option>
                            {activeCities.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[9px] font-bold text-slate-400 uppercase select-none">Nome do Bairro</label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: Jardim América"
                            value={newNeighName}
                            onChange={(e) => setNewNeighName(e.target.value)}
                            className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white"
                          />
                        </div>
                      </div>
                      <button type="submit" className="w-full h-10 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase rounded-xl cursor-pointer">Salvar Bairro</button>
                    </form>
                  </div>
                )}

                {/* 3. WEEKLY PROMOTION BANNER EDIT */}
                {activeSettingsTab === 'promotions' && (
                  <div className="space-y-6 animate-fade-in">
                    <form onSubmit={handleAddPromotion} className="p-4 bg-[#070b13] border border-slate-850 rounded-2xl space-y-4 text-left">
                      <div className="border-b border-slate-800 pb-2">
                        <h4 className="text-[11px] font-black uppercase text-emerald-400 tracking-wider">Configurar Nova Campanha Promocional</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Cadastre descontos, banners ou comunicados diretos para os vendedores.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Título do Banner *</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Super Promoção de Sacolas!"
                              value={promoTitle}
                              onChange={(e) => setPromoTitle(e.target.value)}
                              className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Descrição da Campanha *</label>
                            <textarea
                              required
                              placeholder="Ex: Descontos imperdíveis de até 25% para faturamentos no boleto..."
                              value={promoDesc}
                              onChange={(e) => setPromoDesc(e.target.value)}
                              className="w-full bg-[#0d1321] border border-slate-800 rounded-xl p-3 text-xs font-semibold text-white outline-none h-24 resize-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Validade / Vencimento *</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Válido até 15/06/2026"
                              value={promoValid}
                              onChange={(e) => setPromoValid(e.target.value)}
                              className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="space-y-2">
                            <span className="text-[9px] font-bold text-slate-400 uppercase block">Imagem Ilustrativa</span>
                            
                            {/* Upload or Link switch */}
                            <div className="grid grid-cols-1 gap-2">
                              {/* Direct File input */}
                              <div className="p-2 border border-dashed border-slate-800 hover:border-slate-700 bg-slate-900/40 rounded-xl flex flex-col items-center justify-center relative cursor-pointer group">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleImageUpload}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider text-center py-1 flex items-center gap-1.5 group-hover:text-emerald-400 transition-colors">
                                  <span>📁 Escolher Imagem (Upload Direto)</span>
                                </div>
                              </div>

                              <div className="text-center text-[9px] text-slate-500 font-black uppercase">OU INSERIR LINK:</div>

                              <input
                                type="text"
                                placeholder="Link da imagem: https://sua-imagem.com/banner.png"
                                value={promoImage}
                                onChange={(e) => setPromoImage(e.target.value)}
                                className="w-full bg-[#0d1321] border border-slate-800 rounded-xl px-3 h-9 text-[11px] font-medium text-white outline-none focus:border-emerald-500"
                              />
                            </div>

                            {/* Image preview */}
                            {promoImage && (
                              <div className="flex items-center gap-3 bg-[#0d1321] p-2 border border-slate-850 rounded-xl relative">
                                <div className="w-12 h-12 bg-slate-950 rounded-lg overflow-hidden shrink-0 border border-slate-800">
                                  <img referrerPolicy="no-referrer" src={promoImage} alt="Thumbnail" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 truncate">
                                  <div className="text-[10px] text-emerald-400 font-bold uppercase">Imagem Selecionada</div>
                                  <div className="text-[9px] text-slate-500 truncate">{promoImage.startsWith('data:') ? 'Arquivo de Imagem (Base64)' : promoImage}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPromoImage('')}
                                  className="text-[9px] text-rose-400 hover:text-rose-300 font-black uppercase bg-rose-500/10 px-2 py-1 rounded-lg cursor-pointer"
                                >
                                  Remover
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <button type="submit" className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer">
                        Adicionar Campanha Promocional
                      </button>
                    </form>

                    {/* LIST OF REGISTERED PROMOTIONS */}
                    <div className="space-y-3 text-left">
                      <h5 className="text-[11px] font-black uppercase text-slate-400 tracking-wider">Minhas Campanhas Cadastradas ({promotionsList.length})</h5>
                      
                      {promotionsList.length === 0 ? (
                        <div className="p-6 bg-slate-900/30 border border-slate-850 rounded-2xl text-center text-xs text-slate-500">
                          Nenhuma promoção ativa cadastrada no momento. Preencha o formulário acima para criar uma!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {promotionsList.map((promo, idx) => (
                            <div key={idx} className="bg-[#070b13] border border-slate-850 p-4 rounded-2xl flex gap-3 relative shadow-xl hover:border-slate-750 transition-all">
                              {promo.imageUrl && (
                                <div className="w-14 h-14 bg-slate-900 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                                  <img referrerPolicy="no-referrer" src={promo.imageUrl} alt="Promo" className="w-full h-full object-cover" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0 pr-6 space-y-0.5">
                                <h6 className="font-extrabold text-white text-xs truncate leading-snug">{promo.title}</h6>
                                <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-2">{promo.description}</p>
                                <span className="inline-block text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                                  📅 {promo.validUntil}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeletePromotion(idx)}
                                className="absolute top-3.5 right-3.5 p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                                title="Excluir Promoção"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. EXPORTING AND COMPILING APK */}
                {activeSettingsTab === 'android' && (
                  <div className="space-y-4 animate-fade-in text-left pb-4">
                    <form onSubmit={handleSaveAndroidConfig} className="p-4 bg-[#070b13] border border-slate-850 rounded-2xl space-y-3">
                      <h4 className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">Identidade do Aplicativo Mobile Corporativo</h4>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        Configure as metadados integrados para empacotar o portal dos vendedores como APK independente.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-300 block uppercase">Nome do App (Launcher)</label>
                          <input
                            type="text"
                            required
                            value={androidAppName}
                            onChange={(e) => setAndroidAppName(e.target.value)}
                            className="w-full h-10 bg-[#0d1321] border border-slate-800 rounded-xl px-3 text-xs font-bold text-white outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-300 block">ID do Pacote (Package ID)</label>
                          <input
                            type="text"
                            required
                            value={androidPackageId}
                            onChange={(e) => setAndroidPackageId(e.target.value)}
                            className="w-full h-10 bg-[#0d1321] border border-slate-800 rounded-xl px-3 text-xs font-bold font-mono text-white outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-300 block">Versão Inicial</label>
                          <input
                            type="text"
                            required
                            value={androidVersion}
                            onChange={(e) => setAndroidVersion(e.target.value)}
                            className="w-full h-10 bg-[#0d1321] border border-slate-800 rounded-xl px-3 text-xs font-bold font-mono text-white outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSavingAndroid}
                        className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase rounded-xl transition-all h-10 cursor-pointer"
                      >
                        {isSavingAndroid ? 'Salvando...' : 'Salvar Dados de Identidade'}
                      </button>
                    </form>

                    {/* Developer local instructions snippet */}
                    <div className="bg-[#070b13] p-4 border border-slate-850 rounded-2xl space-y-2">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        Instruções para Compilação Local com Capacitor
                      </h4>
                      <p className="text-[10px] text-slate-400">Rode os comandos abaixo no seu computador com Node.js para embutir o apk:</p>
                      <div className="bg-[#060a13] p-3 rounded-lg border border-slate-900 text-emerald-400 font-mono text-[10px] space-y-1 overflow-x-auto select-all">
                        <p># 1. Compile as páginas React/Vite</p>
                        <p className="text-white">npm run build</p>
                        <p># 2. Sincronize com o Capacitor nativo</p>
                        <p className="text-white">npx cap sync android</p>
                        <p># 3. Abra e compile o APK final no Android Studio</p>
                        <p className="text-white">npx cap open android</p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}

        {isImportOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 print:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsImportOpen(false)}
              className="fixed inset-0 bg-slate-950/85 backdrop-blur-md"
            />

            {/* Dialog Container */}
            <motion.div
              initial={{ scale: 0.98, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 15 }}
              className="relative bg-[#0d1321] border border-slate-800 rounded-3xl w-full max-w-4xl px-4 py-4 sm:p-6 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-slate-800 mb-4 shrink-0">
                <div className="text-left">
                  <h3 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    Importação Inteligente de Vendas Anteriores
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Importe lote de vendas antigas de planilhas Excel ou CSV sem alterar datas de competência original.
                  </p>
                </div>
                <button
                  onClick={() => setIsImportOpen(false)}
                  className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Steps Progress Header */}
              <div className="flex items-center justify-between bg-[#070b13] p-1.5 rounded-xl border border-slate-855 mb-4 text-[10px] uppercase font-black tracking-widest shrink-0">
                <div className={cn(
                  "flex-1 text-center py-1.5 rounded-lg",
                  importStep === 'upload' ? "bg-slate-800 text-emerald-400" : "text-slate-500"
                )}>
                  1. Arquivo
                </div>
                <div className="text-slate-750 font-bold px-2">➔</div>
                <div className={cn(
                  "flex-1 text-center py-1.5 rounded-lg",
                  importStep === 'config' ? "bg-slate-800 text-emerald-400" : "text-slate-500"
                )}>
                  2. Ajustar Filtros
                </div>
                <div className="text-slate-750 font-bold px-2">➔</div>
                <div className={cn(
                  "flex-1 text-center py-1.5 rounded-lg",
                  importStep === 'preview' ? "bg-slate-800 text-emerald-400" : "text-slate-500"
                )}>
                  3. Pré-Visualização
                </div>
                <div className="text-slate-750 font-bold px-2">➔</div>
                <div className={cn(
                  "flex-1 text-center py-1.5 rounded-lg",
                  importStep === 'result' ? "bg-emerald-500/10 text-emerald-400" : "text-slate-500"
                )}>
                  4. Concluído
                </div>
              </div>

              {/* Active Step Content Container */}
              <div className="flex-1 overflow-y-auto text-left scrollbar-thin space-y-4 pr-1">
                
                {/* 1. UPLOAD STEP */}
                {importStep === 'upload' && (
                  <div className="space-y-4 py-2">
                    <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/40 bg-[#070b13]/60 rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer relative group">
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileChange(file);
                        }}
                      />
                      <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                        <Upload className="w-6 h-6 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                      </div>
                      <p className="text-xs font-bold text-white uppercase tracking-wider mb-1">
                        Selecione ou Arraste sua Planilha
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Suporta formatos Excel (.xlsx, .xls) ou Texto Separado (.csv)
                      </p>
                    </div>

                    <div className="bg-[#070b13] p-4 border border-slate-850 rounded-2xl">
                      <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Planilha de Vendas - Modelo de Colunas Mapeadas:
                      </h4>
                      <p className="text-[10px] text-slate-400 mb-3">
                        O sistema é inteligente e identificará automaticamente as colunas se elas tiverem nomes similares a estes:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold text-slate-300">
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-emerald-400">Cliente</span> <br/>
                          <span className="text-[9px] font-medium text-slate-500">Ex: Mercado Aliança</span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-emerald-400">Data</span> <br/>
                          <span className="text-[9px] font-medium text-slate-500">Ex: 15/05/2026</span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-emerald-400">Valor</span> <br/>
                          <span className="text-[9px] font-medium text-slate-500">Ex: R$ 500,00</span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-emerald-400">Bairro / Cidade</span> <br/>
                          <span className="text-[9px] font-medium text-slate-500">Ex: Cassino / RIO GRANDE</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. CONFIGURATION FILTER STEP */}
                {importStep === 'config' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-[11px] text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span>
                        Planilha carregada com sucesso! Detectamos <strong>{parsedRows.length}</strong> linhas de vendas prontas para processamento. Configure os valores padrão abaixo:
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Vendedor Responsável */}
                      <div className="space-y-1 bg-[#070b13] p-3 border border-slate-850 rounded-xl">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Vendedor Responsável (Geral)</label>
                        <p className="text-[9px] text-slate-500 mb-1">Para linhas onde a coluna 'Vendedor' não foi identificada.</p>
                        
                        <div className="flex gap-2 mb-2">
                          <button
                            type="button"
                            onClick={() => setSelectedSellerType('existing')}
                            className={cn(
                              "flex-1 py-1 px-2 rounded-lg text-[9px] font-extrabold uppercase transition-all tracking-wider h-7 border",
                              selectedSellerType === 'existing' ? "bg-slate-800 text-emerald-400 border-slate-700" : "bg-[#0d1321] text-slate-500 border-slate-850"
                            )}
                          >
                            Existente
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSellerType('custom')}
                            className={cn(
                              "flex-1 py-1 px-2 rounded-lg text-[9px] font-extrabold uppercase transition-all tracking-wider h-7 border",
                              selectedSellerType === 'custom' ? "bg-slate-800 text-emerald-400 border-slate-705" : "bg-[#0d1321] text-slate-500 border-slate-850"
                            )}
                          >
                            Novo Vendedor
                          </button>
                        </div>

                        {selectedSellerType === 'existing' ? (
                          <div className="relative">
                            <select
                              value={importSellerDefault}
                              onChange={(e) => setImportSellerDefault(e.target.value)}
                              className="w-full h-10 px-3 bg-[#0d1321] border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 outline-none hover:border-emerald-500/50 appearance-none uppercase"
                            >
                              {sellersList.map(name => (
                                <option key={name} value={name}>{name.toUpperCase()}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                          </div>
                        ) : (
                          <input
                            type="text"
                            placeholder="Nome do novo vendedor..."
                            value={customSellerName}
                            onChange={(e) => setCustomSellerName(e.target.value)}
                            className="w-full bg-[#0d1321] border border-slate-800 rounded-lg px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                          />
                        )}
                      </div>

                      {/* Tempo/Mês de Referência */}
                      <div className="space-y-1 bg-[#070b13] p-3 border border-slate-850 rounded-xl text-left">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Mês e Ano de Referência (Fallback)</label>
                        <p className="text-[9px] text-slate-500 mb-1">Para completar as datas que possuírem apenas o número do dia (Ex: dia 15).</p>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative">
                            <select
                              value={importRefMonth}
                              onChange={(e) => setImportRefMonth(Number(e.target.value))}
                              className="w-full h-10 px-3 bg-[#0d1321] border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 outline-none hover:border-emerald-500/50 appearance-none"
                            >
                              {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, i) => (
                                <option key={i} value={i}>{m}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                          </div>

                          <div className="relative">
                            <select
                              value={importRefYear}
                              onChange={(e) => setImportRefYear(Number(e.target.value))}
                              className="w-full h-10 px-3 bg-[#0d1321] border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 outline-none hover:border-emerald-500/50 appearance-none"
                            >
                              {[2024, 2025, 2026, 2027].map(y => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      {/* Data Fallback Absoluta */}
                      <div className="space-y-1 bg-[#070b13] p-3 border border-slate-850 rounded-xl sm:col-span-2">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Data Geral Fallback</label>
                        <p className="text-[9px] text-slate-500 mb-1">Se o registro na planilha não tiver nenhuma informação de data do calendário.</p>
                        <input
                          type="date"
                          value={importDateDefault}
                          onChange={(e) => setImportDateDefault(e.target.value)}
                          className="w-full bg-[#0d1321] border border-slate-800 rounded-lg px-3 h-10 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 justify-end shrink-0">
                      <button
                        type="button"
                        onClick={() => setImportStep('upload')}
                        className="py-2 px-4 border border-slate-800 text-slate-300 rounded-xl hover:bg-slate-900 text-xs font-bold uppercase transition-colors"
                      >
                        Carregar outro Arquivo
                      </button>
                      <button
                        type="button"
                        onClick={generatePreview}
                        className="py-2 px-5 bg-gradient-to-r from-emerald-600 to-teal-500 text-white rounded-xl hover:opacity-95 text-xs font-bold uppercase tracking-wider transition-opacity shadow-md"
                      >
                        Visualizar Prévia das Vendas
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. PREVIEW STEP */}
                {importStep === 'preview' && (
                  <div className="space-y-4">
                    {/* Summary Warning Box */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl shrink-0 text-left">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-emerald-400 font-sans">Prontos p/ Importação</span>
                        <span className="text-lg font-black text-white">{previewRows.filter(r => !r.isDuplicate && !r.isInvalid).length}</span>
                        <span className="block text-[8px] text-slate-400">Vendas válidas sem duplicidade.</span>
                      </div>
                      <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl shrink-0 text-left">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-amber-400 font-sans">Duplicados (Ignorados)</span>
                        <span className="text-lg font-black text-white">{previewRows.filter(r => r.isDuplicate).length}</span>
                        <span className="block text-[8px] text-slate-400">Já registrados no arquivo do vendedor.</span>
                      </div>
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl shrink-0 text-left">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-rose-400 font-sans">Registros Cpt. Erro</span>
                        <span className="text-lg font-black text-white">{previewRows.filter(r => r.isInvalid).length}</span>
                        <span className="block text-[8px] text-slate-400">Nomes vazios, sem valor ou datas inválidas.</span>
                      </div>
                    </div>

                    <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider block mb-1">Demonstração das 100 primeiras linhas mapeadas:</span>
                    <div className="border border-slate-850 rounded-2xl overflow-hidden bg-[#070b13]">
                      <div className="max-h-60 overflow-y-auto scrollbar-thin">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="bg-slate-900 border-b border-slate-850 text-[10px] font-black uppercase text-slate-400 tracking-wider whitespace-nowrap">
                              <th className="p-2.5 pl-3">Linha</th>
                              <th className="p-2.5">Cliente</th>
                              <th className="p-2.5">Valor</th>
                              <th className="p-2.5">Data Planilha</th>
                              <th className="p-2.5">Vendedor</th>
                              <th className="p-2.5">Bairro / Cidade</th>
                              <th className="p-2.5 pr-3">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {previewRows.slice(0, 100).map((row) => (
                              <tr key={row.id} className="border-b border-slate-900 hover:bg-slate-900/40 text-slate-300">
                                <td className="p-2 pl-3 font-semibold text-slate-500">{row.id + 1}</td>
                                <td className="p-2 font-bold text-white">{row.clientName}</td>
                                <td className="p-2 font-semibold text-emerald-400">
                                  {row.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </td>
                                <td className="p-2 font-mono text-[10px] text-slate-400">
                                  {row.date.split('-').reverse().join('/')}
                                </td>
                                <td className="p-2 uppercase font-semibold text-[10px]">{row.sellerName}</td>
                                <td className="p-2 text-slate-450 text-[10px]">
                                  {row.neighborhood} / {row.cityName}
                                </td>
                                <td className="p-2 pr-3">
                                  {row.isInvalid ? (
                                    <span className="px-1.5 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded font-bold text-[9px] uppercase cursor-help" title={row.errorMsg}>
                                      Inválido
                                    </span>
                                  ) : row.isDuplicate ? (
                                    <span className="px-1.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded font-bold text-[9px] uppercase">
                                      Duplicado
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded font-bold text-[9px] uppercase">
                                      Válido
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    {previewRows.length > 100 && (
                      <p className="text-[9px] text-slate-400 italic">
                        * Exibindo apenas os primeiros 100 de {previewRows.length} registros. A importação será executada em todos os registros válidos do arquivo.
                      </p>
                    )}

                    <div className="flex gap-2 pt-2 justify-end shrink-0">
                      <button
                        type="button"
                        onClick={() => setImportStep('config')}
                        className="py-2 px-4 border border-slate-800 text-slate-300 rounded-xl hover:bg-slate-900 text-xs font-bold uppercase transition-colors"
                      >
                        Ajustar Configuração
                      </button>
                      <button
                        type="button"
                        onClick={handleExecuteImport}
                        className="py-2.5 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-colors shadow-md"
                      >
                        Confirmar e Concluir Importação
                      </button>
                    </div>
                  </div>
                )}

                {/* 4. SUCCESS RESULT STEP */}
                {importStep === 'result' && importSummary && (
                  <div className="space-y-4 py-4 text-center">
                    <div className="w-14 h-14 bg-emerald-555/15 text-emerald-400 border border-emerald-500/25 rounded-full flex items-center justify-center mx-auto mb-1">
                      <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">
                        Importação de Vendas Processada!
                      </h4>
                      <p className="text-[10px] text-slate-400 max-w-md mx-auto">
                        Os dados foram integrados com sucesso e consolidados nas estatísticas gerais do Painel Diretor.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 bg-[#070b13] border border-slate-850 rounded-2xl max-w-sm mx-auto p-4 gap-2 divide-x divide-slate-850">
                      <div className="flex flex-col items-center">
                        <span className="text-xl font-black text-emerald-400 font-sans">{importSummary.successCount}</span>
                        <span className="text-[8px] uppercase font-bold text-slate-500 text-center tracking-wider">Sucesso</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-xl font-black text-amber-400 font-sans">{importSummary.duplicatesCount}</span>
                        <span className="text-[8px] uppercase font-bold text-slate-500 text-center tracking-wider font-sans">Duplicadas</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-xl font-black text-rose-450 font-sans">{importSummary.errorCount}</span>
                        <span className="text-[8px] uppercase font-bold text-slate-500 text-center tracking-wider font-sans">Com Erro</span>
                      </div>
                    </div>

                    {importSummary.errors.length > 0 && (
                      <div className="max-w-lg mx-auto text-left space-y-1 bg-slate-900/40 p-3 rounded-2xl border border-rose-500/10">
                        <span className="text-[9px] uppercase font-black tracking-wider text-rose-450 block mb-1">Histórico de Linhas Ignoradas:</span>
                        <div className="max-h-28 overflow-y-auto pr-1 text-[10px] font-mono scrollbar-thin text-slate-400 space-y-1">
                          {importSummary.errors.slice(0, 100).map((err, i) => (
                            <p key={i} className="text-amber-500/90 font-medium">⚠ {err}</p>
                          ))}
                          {importSummary.errors.length > 100 && (
                            <p className="text-slate-500 italic">E outras {importSummary.errors.length - 100} linhas com erros...</p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsImportOpen(false);
                        }}
                        className="py-2 px-8 bg-slate-800 hover:bg-slate-750 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                      >
                        Fechar Janela
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* AUDIT TRAIL MODAL OVERLAY */}
      <AnimatePresence>
        {isAuditOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm print:hidden">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#111827] border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl text-left"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
                    <History className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">Histórico de Auditoria de Vendas</h3>
                    <p className="text-[10px] text-slate-400">Rastreabilidade completa de cadastros, edições, exclusões e importações de vendas</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAuditOpen(false)}
                  className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Registros recentes de modificação</span>
                  <button
                    onClick={loadAuditLogs}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0d1321] hover:bg-slate-800 border border-slate-850 rounded-lg text-[10px] font-black uppercase text-indigo-400 hover:text-white transition-all cursor-pointer"
                  >
                    <RefreshCw className={cn("w-3 h-3", isAuditLoading && "animate-spin")} />
                    Atualizar Registro
                  </button>
                </div>

                {isAuditLoading ? (
                  <div className="py-20 text-center space-y-2">
                    <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider font-sans">Carregando logs de auditoria do banco de dados...</p>
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div className="py-20 text-center space-y-2 bg-[#070b13] border border-slate-850 rounded-2xl">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Nenhum registro de auditoria localizado.</p>
                    <p className="text-[10px] text-slate-400 max-w-sm mx-auto">Toda ação executada pelos vendedores nos aplicativos (como criar, editar ou excluir vendas) será registrada aqui automaticamente.</p>
                  </div>
                ) : (
                  <div className="border border-slate-850 rounded-2xl overflow-hidden bg-[#070b13]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-850 text-[10px] font-black uppercase text-slate-400 tracking-wider whitespace-nowrap">
                            <th className="p-3 pl-4">Ação</th>
                            <th className="p-3">Venda / Pedido ID</th>
                            <th className="p-3">Operador</th>
                            <th className="p-3">Data e Hora</th>
                            <th className="p-3 pr-4">Detalhes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.map((log) => {
                            const dateFormatted = log.timestamp ? new Date(log.timestamp).toLocaleString('pt-BR') : '';
                            let actionColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                            if (log.action === 'DELETION') actionColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                            if (log.action === 'EDITION') actionColor = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                            if (log.action === 'IMPORT') actionColor = "bg-indigo-500/10 text-indigo-400 border-indigo-505/20";

                            return (
                              <tr key={log.id} className="border-b border-slate-900 hover:bg-slate-900/40 text-slate-300">
                                <td className="p-3 pl-4">
                                  <span className={cn("px-2 py-0.5 border rounded font-black text-[9px] uppercase whitespace-nowrap", actionColor)}>
                                    {log.action}
                                  </span>
                                </td>
                                <td className="p-3 font-mono text-[9px] text-slate-400 truncate max-w-[120px]" title={log.venda_id}>
                                  {log.venda_id}
                                </td>
                                <td className="p-3">
                                  <span className="font-bold text-white uppercase text-[10px]">{log.user_name}</span>
                                </td>
                                <td className="p-3 font-mono text-slate-400 text-[10px] whitespace-nowrap">
                                  {dateFormatted}
                                </td>
                                <td className="p-3 pr-4 text-slate-300 font-medium">
                                  {log.details}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-5 border-t border-slate-800 flex justify-end bg-slate-900/40">
                <button
                  type="button"
                  onClick={() => setIsAuditOpen(false)}
                  className="py-2.5 px-6 bg-slate-800 hover:bg-slate-750 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  Fechar Histórico
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Custom simple Icons inside components
function SharingIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3-16.5m0 0L21 3M3 4.5 21 21M16.5 3 21 7.5" />
    </svg>
  );
}
