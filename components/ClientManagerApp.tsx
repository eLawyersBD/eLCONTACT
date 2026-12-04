'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckSquare,
  Contact,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutGrid,
  Menu,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ClientData,
  ClientRecord,
  LEGACY_STORAGE_KEY,
  PAYMENT_KEYS,
  SECTIONS,
  STORAGE_KEY,
  displayName,
  getClientUpcomingAlert,
  importClientsFromText,
  nextClientId,
  recalcClientData,
  serializeClientsToCSV,
  todayStr,
  uid,
} from '@/lib/client-schema';
import {
  ClientSidebar,
  StatusFilter,
} from './ClientSidebar';
import { BulkEditPanel } from './BulkEditPanel';
import { ClientSummary } from './ClientSummary';
import { ClientSectionForm } from './ClientSectionForm';
import { ContactDirectoryView } from './ContactDirectoryView';
import { DashboardStats } from './DashboardStats';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { PrintDossierModal } from './PrintDossierModal';
import { QuickSearchModal } from './QuickSearchModal';
import { ToastAction, ToastItem, ToastStack, ToastVariant } from './ToastStack';

type ActiveTab = 'summary' | number;
type SaveState = 'idle' | 'saving' | 'saved';

const EMPTY_CLIENTS: ClientRecord[] = [];
let cachedClients: ClientRecord[] | null = null;
const storeListeners = new Set<() => void>();

function readClientsFromStorage(): ClientRecord[] {
  if (cachedClients !== null) return cachedClients;
  if (typeof window === 'undefined') return EMPTY_CLIENTS;
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    cachedClients = Array.isArray(parsed) ? parsed : [];
  } catch {
    cachedClients = [];
  }
  return cachedClients;
}

function setStoreClients(next: ClientRecord[], persistNow = true) {
  cachedClients = next;
  if (persistNow && typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.warn('localStorage write failed:', err);
    }
  }
  storeListeners.forEach((listener) => listener());
}

function subscribeClients(listener: () => void) {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function subscribeHydration() {
  return () => {};
}

export function ClientManagerApp() {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );
  const clients = useSyncExternalStore(
    subscribeClients,
    readClientsFromStorage,
    () => EMPTY_CLIENTS
  );

  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);
  const [workspaceView, setWorkspaceView] = useState<'contacts' | 'dossier'>('contacts');
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [onlyDueSoon, setOnlyDueSoon] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = useState<Set<string>>(() => new Set());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [focusNewClient, setFocusNewClient] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formScrollRef = useRef<HTMLDivElement>(null);
  const emptyImportInputRef = useRef<HTMLInputElement>(null);

  const deepLinkClientParam = useSyncExternalStore(
    subscribeHydration,
    () =>
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('client')
        : null,
    () => null
  );

  const currentId = useMemo(() => {
    if (selectedId === null) return null;
    if (selectedId && clients.some((c) => c.id === selectedId)) return selectedId;
    if (selectedId === undefined && deepLinkClientParam) {
      const matched = clients.find(
        (c) => c.id === deepLinkClientParam || c.data.clientId === deepLinkClientParam
      );
      if (matched) return matched.id;
    }
    return clients.length > 0 ? clients[0].id : null;
  }, [clients, selectedId, deepLinkClientParam]);

  const currentClient = useMemo(
    () => clients.find((c) => c.id === currentId) || null,
    [clients, currentId]
  );

  const pushToast = useCallback(
    (
      message: string,
      variant: ToastVariant = 'info',
      options?: { durationMs?: number; action?: ToastAction }
    ) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, message, variant, action: options?.action },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, options?.durationMs ?? 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistClients = useCallback((list: ClientRecord[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('localStorage write failed:', err);
    }
  }, []);

  const upcomingAlertCount = useMemo(
    () => clients.filter((c) => getClientUpcomingAlert(c).hasAlert).length,
    [clients]
  );

  const filteredClients = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return clients
      .filter((c) => {
        if (onlyDueSoon && !getClientUpcomingAlert(c).hasAlert) {
          return false;
        }
        if (statusFilter !== 'All') {
          const st = c.data.clientStatus || 'New';
          if (statusFilter === 'Inactive') {
            if (st !== 'Inactive' && st !== 'Archived') return false;
          } else if (st !== statusFilter) {
            return false;
          }
        }
        if (!term) return true;
        const hay = [
          c.data.clientName,
          c.data.clientId,
          c.data.serialNumber,
          c.data.primaryMobile,
          c.data.secondaryMobile,
          c.data.whatsappNumber,
          c.data.companyMobile,
          c.data.primaryEmail,
          c.data.secondaryEmail,
          c.data.companyEmail,
          c.data.district,
          c.data.area,
          c.data.presentAddress,
          c.data.companyName,
          c.data.tinNumber,
          c.data.binNumber,
          c.data.assignedEmployee,
          c.data.clientType,
          c.data.clientStatus,
          c.data.fullName,
          c.data.sourceId,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(term);
      })
      .sort((a, b) => displayName(a).localeCompare(displayName(b)));
  }, [clients, searchTerm, statusFilter, onlyDueSoon]);

  const selectedBulkClients = useMemo(
    () => clients.filter((c) => selectedBulkIds.has(c.id)),
    [clients, selectedBulkIds]
  );

  const handleToggleBulkEditMode = useCallback(() => {
    setBulkEditMode((prev) => {
      const next = !prev;
      if (next && currentId) {
        setSelectedBulkIds(new Set([currentId]));
      } else if (!next) {
        setSelectedBulkIds(new Set());
      }
      return next;
    });
  }, [currentId]);

  const handleToggleBulkSelect = useCallback((id: string) => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSelectAllFilteredBulk = useCallback(() => {
    setSelectedBulkIds(new Set(filteredClients.map((c) => c.id)));
  }, [filteredClients]);

  const handleClearBulkSelection = useCallback(() => {
    setSelectedBulkIds(new Set());
  }, []);

  const handleApplyBulkUpdate = useCallback(
    (updates: Partial<ClientData>, appendRemark?: string) => {
      if (selectedBulkIds.size === 0) return;
      const now = Date.now();
      const current = readClientsFromStorage();
      let updatedCount = 0;

      const nextList = current.map((c) => {
        if (!selectedBulkIds.has(c.id)) return c;
        updatedCount++;
        const nextData: ClientData = { ...c.data };
        for (const [k, v] of Object.entries(updates)) {
          if (v !== undefined) nextData[k] = v;
        }
        if (appendRemark) {
          const stamped = `[${todayStr()}] ${appendRemark}`;
          const existing = (nextData.internalRemarks || '').trim();
          nextData.internalRemarks = existing ? `${stamped}\n${existing}` : stamped;
        }
        return {
          ...c,
          updatedAt: now,
          data: nextData,
        };
      });

      setStoreClients(nextList, true);
      const fieldCount = Object.keys(updates).length + (appendRemark ? 1 : 0);
      pushToast(
        `Applied ${fieldCount} field update${fieldCount === 1 ? '' : 's'} to ${updatedCount} client${
          updatedCount === 1 ? '' : 's'
        }.`,
        'success'
      );
    },
    [pushToast, selectedBulkIds]
  );

  const queueSave = useCallback(
    (nextList: ClientRecord[]) => {
      setSaveState('saving');
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);

      saveTimerRef.current = setTimeout(() => {
        persistClients(nextList);
        setSaveState('saved');
        savedBadgeTimerRef.current = setTimeout(() => {
          setSaveState('idle');
        }, 1600);
      }, 350);
    },
    [persistClients]
  );

  // Ctrl/Cmd + S instant save and Ctrl/Cmd + K quick search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
        persistClients(readClientsFromStorage());
        setSaveState('saved');
        savedBadgeTimerRef.current = setTimeout(() => setSaveState('idle'), 1600);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [persistClients]);

  const handleFieldChange = useCallback(
    (key: string, value: string) => {
      if (!currentId) return;
      const prev = readClientsFromStorage();
      const nextList = prev.map((c) => {
        if (c.id !== currentId) return c;
        let nextData = { ...c.data, [key]: value };
        if (PAYMENT_KEYS.has(key)) {
          nextData = recalcClientData(nextData);
        }
        return {
          ...c,
          updatedAt: Date.now(),
          data: nextData,
        };
      });
      setStoreClients(nextList, false);
      queueSave(nextList);
    },
    [currentId, queueSave]
  );

  const handleNewClient = useCallback(() => {
    const current = readClientsFromStorage();
    const newRec: ClientRecord = {
      id: uid(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      data: {
        clientId: nextClientId(current),
        serialNumber: String(current.length + 1).padStart(3, '0'),
        clientStatus: 'New',
        clientRegistrationDate: todayStr(),
      },
    };
    const nextList = [...current, newRec];
    setStoreClients(nextList, true);
    setSelectedId(newRec.id);
    setWorkspaceView('dossier');
    setActiveTab(0);
    setFocusNewClient(true);
    setMobileMenuOpen(false);
    pushToast(`Created ${newRec.data.clientId}`, 'success');
  }, [pushToast]);

  const handleLoadDemoClients = useCallback(() => {
    const now = Date.now();
    const today = todayStr();
    const samples: ClientRecord[] = [
      {
        id: uid(),
        createdAt: now - 86400000 * 30,
        updatedAt: now,
        data: recalcClientData({
          clientId: 'CL-0001',
          serialNumber: '001',
          clientName: 'Apex Textile Mills Ltd.',
          fullName: 'Mahmudul Hasan',
          designation: 'Managing Director',
          clientType: 'Company',
          clientStatus: 'Active',
          assignedEmployee: 'Rafiq Ahmed',
          clientRegistrationDate: today,
          primaryMobile: '+880 1711-234567',
          secondaryMobile: '+880 1819-654321',
          whatsappNumber: '+880 1711-234567',
          companyMobile: '+880 2-9881234',
          primaryEmail: 'mahmud@apextextile.com.bd',
          companyEmail: 'accounts@apextextile.com.bd',
          website: 'https://apextextile.com.bd',
          companyName: 'Apex Textile Mills Ltd.',
          businessType: 'Private Limited',
          presentAddress: 'House 14, Road 11, Banani',
          companyOfficeAddress: 'Level 8, Apex Tower, Banani C/A, Dhaka-1213',
          district: 'Dhaka',
          area: 'Banani',
          postalCode: '1213',
          tinNumber: '1234-5678-9012',
          binNumber: '001234567-0101',
          taxReturnStatus: 'Submitted',
          vatReturnStatus: 'Submitted',
          preferredContactMethod: 'WhatsApp',
          serviceCharge: '25000',
          collectedAmount: '25000',
          paymentStatus: 'Paid',
        }),
      },
      {
        id: uid(),
        createdAt: now - 86400000 * 12,
        updatedAt: now,
        data: recalcClientData({
          clientId: 'CL-0002',
          serialNumber: '002',
          clientName: 'Nusrat Jahan',
          fullName: 'Nusrat Jahan',
          designation: 'Proprietor',
          clientType: 'Individual',
          clientStatus: 'New',
          assignedEmployee: 'Farhana Islam',
          clientRegistrationDate: today,
          primaryMobile: '+880 1912-876543',
          whatsappNumber: '+880 1912-876543',
          primaryEmail: 'nusrat.jahan@studioverde.com',
          companyName: 'Studio Verde Interiors',
          businessType: 'Sole Proprietorship',
          presentAddress: 'Flat 4B, Road 27, Dhanmondi',
          companyOfficeAddress: 'House 22, Satmasjid Road, Dhanmondi, Dhaka',
          district: 'Dhaka',
          area: 'Dhanmondi',
          postalCode: '1209',
          tinNumber: '4567-8901-2345',
          taxReturnStatus: 'Pending',
          preferredContactMethod: 'Phone',
          serviceCharge: '12000',
          collectedAmount: '6000',
          paymentStatus: 'Partial',
        }),
      },
      {
        id: uid(),
        createdAt: now - 86400000 * 60,
        updatedAt: now,
        data: recalcClientData({
          clientId: 'CL-0003',
          serialNumber: '003',
          clientName: 'Delta Logistics & Trading',
          fullName: 'Kamrul Islam',
          designation: 'Partner',
          clientType: 'Partnership',
          clientStatus: 'Active',
          assignedEmployee: 'Rafiq Ahmed',
          clientRegistrationDate: today,
          primaryMobile: '+880 1611-334455',
          secondaryMobile: '+880 1715-998877',
          whatsappNumber: '+880 1611-334455',
          primaryEmail: 'kamrul@deltalogistics.bd',
          secondaryEmail: 'ops@deltalogistics.bd',
          companyName: 'Delta Logistics & Trading',
          businessType: 'Partnership',
          companyOfficeAddress: 'Agrabad Commercial Area, Chattogram',
          district: 'Chattogram',
          area: 'Agrabad',
          postalCode: '4100',
          tinNumber: '7890-1234-5678',
          binNumber: '009876543-0202',
          taxReturnStatus: 'Submitted',
          vatReturnStatus: 'Pending',
          preferredContactMethod: 'Email',
          serviceCharge: '18000',
          collectedAmount: '18000',
          paymentStatus: 'Paid',
        }),
      },
    ];
    setStoreClients(samples, true);
    setSelectedId(samples[0].id);
    setWorkspaceView('contacts');
    pushToast('Loaded 3 sample clients into the Contact Directory.', 'success');
  }, [pushToast]);

  const handleConfirmDelete = useCallback(() => {
    if (!currentClient) return;
    const deletedName = displayName(currentClient);
    const nextList = readClientsFromStorage().filter((c) => c.id !== currentClient.id);
    setStoreClients(nextList, true);
    setSelectedId(nextList.length > 0 ? nextList[0].id : null);
    setActiveTab('summary');
    setDeleteModalOpen(false);
    pushToast(`Deleted "${deletedName}"`, 'info');
  }, [currentClient, pushToast]);

  const triggerDownload = useCallback(
    (filename: string, content: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    },
    []
  );

  const handleExportJSON = useCallback(() => {
    if (clients.length === 0) {
      pushToast('No clients to export yet.', 'error');
      return;
    }
    triggerDownload(
      `clients-${todayStr()}.json`,
      JSON.stringify(clients, null, 2),
      'application/json'
    );
    pushToast(`Exported ${clients.length} client(s) as JSON`, 'success');
  }, [clients, pushToast, triggerDownload]);

  const handleExportCSV = useCallback(() => {
    if (clients.length === 0) {
      pushToast('No clients to export yet.', 'error');
      return;
    }
    const csv = serializeClientsToCSV(clients);
    triggerDownload(`clients-${todayStr()}.csv`, csv, 'text/csv;charset=utf-8');
    pushToast(`Exported ${clients.length} client(s) as CSV`, 'success');
  }, [clients, pushToast, triggerDownload]);

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = String(e.target?.result ?? '');
        try {
          const existing = readClientsFromStorage();
          const { nextClients, added, skipped } = importClientsFromText(
            text,
            file.name,
            existing
          );
          setStoreClients(nextClients, true);
          if (!currentId && nextClients.length > 0) {
            setSelectedId(nextClients[0].id);
          } else if (added > 0 && nextClients.length > existing.length) {
            setSelectedId(nextClients[existing.length].id);
          }
          setActiveTab('summary');
          setMobileMenuOpen(false);
          if (added > 0) {
            pushToast(
              `Imported ${added} client record(s)` +
                (skipped ? ` (${skipped} duplicate skipped)` : ''),
              'success'
            );
          } else {
            pushToast(
              'No new records imported' +
                (skipped ? ` (${skipped} duplicates skipped)` : ''),
              'info'
            );
          }
        } catch (err) {
          pushToast(
            `Import failed: ${err instanceof Error ? err.message : 'Invalid file format'}`,
            'error'
          );
        }
      };
      reader.readAsText(file);
    },
    [currentId, pushToast]
  );

  const handleSelectClient = (id: string) => {
    setSelectedId(id);
    setWorkspaceView('dossier');
    setActiveTab('summary');
    setFocusNewClient(false);
    setMobileMenuOpen(false);
    if (formScrollRef.current) formScrollRef.current.scrollTop = 0;
  };

  const handleOpenAllContacts = () => {
    setBulkEditMode(false);
    setSelectedBulkIds(new Set());
    setWorkspaceView('contacts');
    setMobileMenuOpen(false);
    if (formScrollRef.current) formScrollRef.current.scrollTop = 0;
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setWorkspaceView('dossier');
    setActiveTab(tab);
    setFocusNewClient(false);
    if (formScrollRef.current) formScrollRef.current.scrollTop = 0;
  };

  const handleQuickSelectClient = (id: string) => {
    setBulkEditMode(false);
    setSelectedBulkIds(new Set());
    setSelectedId(id);
    setWorkspaceView('dossier');
    setActiveTab('summary');
    setFocusNewClient(false);
    setMobileMenuOpen(false);
    if (formScrollRef.current) formScrollRef.current.scrollTop = 0;
  };

  const handleQuickSelectSection = (tab: ActiveTab) => {
    setBulkEditMode(false);
    setSelectedBulkIds(new Set());
    if (!currentId && clients.length > 0) {
      setSelectedId(clients[0].id);
    }
    setWorkspaceView('dossier');
    setActiveTab(tab);
    setFocusNewClient(false);
    setMobileMenuOpen(false);
    if (formScrollRef.current) formScrollRef.current.scrollTop = 0;
  };

  const saveLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'saved'
        ? 'Saved'
        : 'All changes saved';

  return (
    <div className="h-screen w-full overflow-hidden flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-full">
        <ClientSidebar
          clients={clients}
          filteredClients={filteredClients}
          currentId={currentId}
          searchTerm={searchTerm}
          upcomingAlertCount={upcomingAlertCount}
          onlyDueSoon={onlyDueSoon}
          onToggleOnlyDueSoon={() => setOnlyDueSoon((prev) => !prev)}
          bulkEditMode={bulkEditMode}
          selectedBulkIds={selectedBulkIds}
          onToggleBulkEditMode={handleToggleBulkEditMode}
          onToggleBulkSelect={handleToggleBulkSelect}
          onSelectAllFilteredBulk={handleSelectAllFilteredBulk}
          onClearBulkSelection={handleClearBulkSelection}
          onSearchChange={setSearchTerm}
          onSelectClient={handleSelectClient}
          workspaceView={workspaceView}
          onOpenAllContacts={handleOpenAllContacts}
          onExportJSON={handleExportJSON}
          onExportCSV={handleExportCSV}
          onImportFile={handleImportFile}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[300px] max-w-[85vw]"
            >
              <ClientSidebar
                clients={clients}
                filteredClients={filteredClients}
                currentId={currentId}
                searchTerm={searchTerm}
                upcomingAlertCount={upcomingAlertCount}
                onlyDueSoon={onlyDueSoon}
                onToggleOnlyDueSoon={() => setOnlyDueSoon((prev) => !prev)}
                bulkEditMode={bulkEditMode}
                selectedBulkIds={selectedBulkIds}
                onToggleBulkEditMode={handleToggleBulkEditMode}
                onToggleBulkSelect={handleToggleBulkSelect}
                onSelectAllFilteredBulk={handleSelectAllFilteredBulk}
                onClearBulkSelection={handleClearBulkSelection}
                onSearchChange={setSearchTerm}
                onSelectClient={handleSelectClient}
                workspaceView={workspaceView}
                onOpenAllContacts={handleOpenAllContacts}
                onExportJSON={handleExportJSON}
                onExportCSV={handleExportCSV}
                onImportFile={handleImportFile}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <main className="no-print flex-1 flex flex-col min-w-0 min-h-0 canvas-3d">
        {/* Top Bar */}
        <header className="relative z-10 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-slate-200/90 bg-white/85 backdrop-blur-md shadow-[0_4px_16px_-6px_rgba(15,23,42,0.08)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
              aria-label="Open client directory"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex items-center gap-3">
              {bulkEditMode ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                    Bulk Edit Mode
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span className="font-mono tabular-nums text-xs font-medium text-blue-700 shrink-0">
                    {selectedBulkIds.size} selected
                  </span>
                </div>
              ) : clients.length > 0 ? (
                <>
                  <div className="well-3d inline-flex items-center rounded-xl p-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleOpenAllContacts}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        workspaceView === 'contacts'
                          ? 'btn-3d-surface text-slate-900'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Contact className="h-3.5 w-3.5 text-blue-600" />
                      All Contacts
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspaceView('dossier')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        workspaceView === 'dossier'
                          ? 'btn-3d-surface text-slate-900'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5 text-slate-500" />
                      Client Dossier
                    </button>
                  </div>

                  {workspaceView === 'dossier' && currentClient && (
                    <div className="hidden md:flex items-center gap-2 min-w-0">
                      <span className="font-display text-sm font-semibold text-slate-900 truncate">
                        {displayName(currentClient)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        /
                      </span>
                      <span className="font-mono tabular-nums text-xs font-medium text-slate-500 shrink-0">
                        {currentClient.data.clientId || 'No ID'}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <span className="font-display text-sm sm:text-base font-semibold text-slate-700 truncate">
                  Office Contact & Client Directory
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {!bulkEditMode && currentClient && (
              <span
                className={`hidden md:inline-block text-xs font-medium mr-1 transition-colors ${
                  saveState === 'saved'
                    ? 'text-emerald-600'
                    : saveState === 'saving'
                      ? 'text-blue-600'
                      : 'text-slate-400'
                }`}
              >
                {saveLabel}
              </span>
            )}

            <button
              type="button"
              onClick={() => setQuickSearchOpen(true)}
              title="Quick search clients and sections (Ctrl/Cmd + K)"
              className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </button>

            {clients.length > 0 && (
              <button
                type="button"
                onClick={handleToggleBulkEditMode}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
                  bulkEditMode ? 'btn-3d-dark' : 'btn-3d-surface'
                }`}
              >
                <CheckSquare className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {bulkEditMode ? 'Exit Bulk Edit' : 'Bulk Edit'}
                </span>
              </button>
            )}

            {!bulkEditMode && (
              <button
                type="button"
                onClick={handleNewClient}
                className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                New Client
              </button>
            )}

            {!bulkEditMode && workspaceView === 'dossier' && currentClient && (
              <>
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(true)}
                  className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Printer className="h-4 w-4" />
                  <span className="hidden sm:inline">Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(true)}
                  className="btn-3d-danger inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Section Tabs */}
        {!bulkEditMode && workspaceView === 'dossier' && currentClient && (
          <nav
            aria-label="Client sections"
            className="scroll-slim flex items-center gap-2 px-4 sm:px-6 py-2.5 overflow-x-auto border-b border-slate-200/80 bg-slate-100/70 backdrop-blur-sm shrink-0"
          >
            <button
              type="button"
              onClick={() => handleSelectTab('summary')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === 'summary' ? 'btn-3d-primary' : 'btn-3d-surface'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Summary
            </button>

            {SECTIONS.map((sec, idx) => {
              const active = activeTab === idx;
              const filledInSection = sec.fields.filter((fd) => {
                const v = currentClient.data[fd.key];
                return v !== undefined && v !== null && String(v).trim() !== '';
              }).length;

              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelectTab(idx)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                    active ? 'btn-3d-primary' : 'btn-3d-surface'
                  }`}
                >
                  <span>
                    {String(idx + 1).padStart(2, '0')}. {sec.title}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[10px] ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {filledInSection}/{sec.fields.length}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Content Viewport */}
        <div
          ref={formScrollRef}
          className="scroll-slim flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-16"
        >
          {!hydrated ? (
            <div className="max-w-6xl space-y-6 animate-pulse">
              <div className="pb-6 border-b border-slate-200 space-y-3">
                <div className="h-5 w-36 rounded bg-slate-200/70" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="h-24 rounded-xl bg-slate-200/70" />
                  <div className="h-24 rounded-xl bg-slate-200/70" />
                  <div className="h-24 rounded-xl bg-slate-200/70" />
                </div>
              </div>
              <div className="h-14 w-64 rounded-lg bg-slate-100" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="h-48 rounded-xl bg-slate-100" />
                <div className="h-48 rounded-xl bg-slate-100" />
                <div className="h-48 rounded-xl bg-slate-100" />
              </div>
            </div>
          ) : (
            <>
              <DashboardStats
                clients={clients}
                statusFilter={statusFilter}
                onSelectStatusFilter={setStatusFilter}
              />

              {bulkEditMode ? (
                <motion.div
                  key="bulk-edit-panel"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <BulkEditPanel
                    selectedClients={selectedBulkClients}
                    onDeselectClient={handleToggleBulkSelect}
                    onClearSelection={handleClearBulkSelection}
                    onSelectAllFiltered={handleSelectAllFilteredBulk}
                    onApplyBulkUpdate={handleApplyBulkUpdate}
                    onExitBulkMode={handleToggleBulkEditMode}
                  />
                </motion.div>
              ) : clients.length === 0 ? (
                <div className="flex items-start justify-center py-6">
                  <div className="card-3d-static max-w-2xl w-full rounded-2xl p-8 sm:p-10">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-slate-200/70">
                  <div className="cube-3d-blue h-12 w-12 rounded-2xl flex items-center justify-center shrink-0">
                    <FolderOpen className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      Office Contact Hub Ready
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 leading-relaxed">
                      Add your first client, import an existing CSV / JSON file, or load sample
                      records to explore the single-page contact directory.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-b border-slate-200/70 text-left">
                  <div className="space-y-2">
                    <div className="cube-3d-blue inline-flex h-9 w-9 items-center justify-center rounded-xl">
                      <Contact className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-900">All Contacts in One Page</p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Call, WhatsApp, email, or copy every client&apos;s phones and addresses instantly.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="cube-3d-emerald inline-flex h-9 w-9 items-center justify-center rounded-xl">
                      <FileSpreadsheet className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-900">CSV & JSON Import</p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Drop any CSV or JSON file onto the sidebar to map and deduplicate client rows.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="cube-3d-indigo inline-flex h-9 w-9 items-center justify-center rounded-xl">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-900">14 Compliance Sections</p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Track RJSC, Trade License, TIN, VAT/BIN, QR vCards, and financials in one place.
                    </p>
                  </div>
                </div>

                <div className="pt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleNewClient}
                    className="btn-3d-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Client
                  </button>
                  <button
                    type="button"
                    onClick={() => emptyImportInputRef.current?.click()}
                    className="btn-3d-surface inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-4 w-4" />
                    Import CSV / JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemoClients}
                    className="btn-3d-emerald inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-4 w-4" />
                    Load Sample Clients
                  </button>
                  <input
                    ref={emptyImportInputRef}
                    type="file"
                    accept=".json,.csv,application/json,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportFile(file);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            </div>
          ) : workspaceView === 'contacts' || !currentClient ? (
            <motion.div
              key="contact-directory-view"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            >
              <ContactDirectoryView
                clients={clients}
                filteredClients={filteredClients}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onOpenClient={handleSelectClient}
                onNotify={(msg) => pushToast(msg, 'success')}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`${currentClient.id}_${String(activeTab)}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'summary' ? (
                <ClientSummary
                  client={currentClient}
                  onJumpToSection={(idx) => handleSelectTab(idx)}
                />
              ) : (
                  <ClientSectionForm
                    section={SECTIONS[activeTab]}
                    sectionIndex={activeTab}
                    data={currentClient.data}
                    autoFocusFirst={focusNewClient && activeTab === 0}
                    onFieldChange={handleFieldChange}
                    onNavigateSection={(target) => handleSelectTab(target)}
                  />
                )}
              </motion.div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Modals & Toasts */}
      <DeleteConfirmModal
        open={deleteModalOpen}
        clientName={currentClient ? displayName(currentClient) : ''}
        clientId={currentClient?.data.clientId}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <PrintDossierModal
        open={printModalOpen}
        client={currentClient}
        onClose={() => setPrintModalOpen(false)}
      />

      <AnimatePresence>
        {quickSearchOpen && (
          <QuickSearchModal
            clients={clients}
            currentClient={currentClient}
            activeTab={activeTab}
            onClose={() => setQuickSearchOpen(false)}
            onSelectClient={handleQuickSelectClient}
            onSelectSection={handleQuickSelectSection}
          />
        )}
      </AnimatePresence>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
