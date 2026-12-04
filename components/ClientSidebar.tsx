'use client';

import { useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckSquare,
  Contact,
  Download,
  FileSpreadsheet,
  Phone,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ClientRecord,
  displayName,
  getClientUpcomingAlert,
} from '@/lib/client-schema';

export type StatusFilter = 'All' | 'New' | 'Active' | 'Inactive';

interface ClientSidebarProps {
  clients: ClientRecord[];
  filteredClients: ClientRecord[];
  currentId: string | null;
  searchTerm: string;
  upcomingAlertCount: number;
  onlyDueSoon: boolean;
  onToggleOnlyDueSoon: () => void;
  bulkEditMode: boolean;
  selectedBulkIds: Set<string>;
  onToggleBulkEditMode: () => void;
  onToggleBulkSelect: (id: string) => void;
  onSelectAllFilteredBulk: () => void;
  onClearBulkSelection: () => void;
  onSearchChange: (value: string) => void;
  onSelectClient: (id: string) => void;
  workspaceView: 'contacts' | 'dossier';
  onOpenAllContacts: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImportFile: (file: File) => void;
  onCloseMobile?: () => void;
}

export function ClientSidebar({
  clients,
  filteredClients,
  currentId,
  searchTerm,
  upcomingAlertCount,
  onlyDueSoon,
  onToggleOnlyDueSoon,
  bulkEditMode,
  selectedBulkIds,
  onToggleBulkEditMode,
  onToggleBulkSelect,
  onSelectAllFilteredBulk,
  onClearBulkSelection,
  onSearchChange,
  onSelectClient,
  workspaceView,
  onOpenAllContacts,
  onExportJSON,
  onExportCSV,
  onImportFile,
  onCloseMobile,
}: ClientSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onImportFile(file);
  };

  return (
    <aside
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className="no-print sidebar-3d relative z-20 flex flex-col h-full w-full lg:w-[300px] xl:w-[320px] shrink-0 text-slate-200 border-r border-slate-800/90 select-none"
    >
      {isDragging && (
        <div className="absolute inset-2 z-20 rounded-xl border-2 border-dashed border-blue-400 bg-slate-900/95 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
          <Upload className="h-8 w-8 text-blue-400 mb-2" />
          <p className="text-sm font-semibold text-white">Drop CSV or JSON file</p>
          <p className="text-xs text-slate-400 mt-1">Imports directly into your directory</p>
        </div>
      )}

      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="cube-3d-blue h-9 w-9 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0">
            CD
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm font-semibold text-white tracking-tight truncate">
              Client Data Manager
            </h1>
            <p className="text-xs text-slate-400 truncate">Office Contact & Dossier Hub</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleOnlyDueSoon}
            title={
              upcomingAlertCount > 0
                ? `${upcomingAlertCount} client(s) with renewal or follow-up in the next 7 days`
                : 'No renewals or follow-ups due in the next 7 days'
            }
            aria-label={`Upcoming reminders in next 7 days: ${upcomingAlertCount}`}
            aria-pressed={onlyDueSoon}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums font-semibold transition-colors whitespace-nowrap shrink-0 ${
              onlyDueSoon
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : upcomingAlertCount > 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
                  : 'bg-slate-800/70 text-slate-400 border-slate-700/80 hover:text-slate-200'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>{upcomingAlertCount}</span>
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close directory"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search & All Contacts Switcher */}
      <div className="p-3 border-b border-slate-800/80 space-y-2">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, ID, mobile, email…"
            aria-label="Search clients"
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-700/80 bg-slate-800/70 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-slate-800 transition-colors"
          />
        </div>

        {clients.length > 0 && (
          <button
            type="button"
            onClick={onOpenAllContacts}
            className={`w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold ${
              workspaceView === 'contacts' && !bulkEditMode
                ? 'btn-3d-primary'
                : 'sidebar-btn-3d text-slate-200 hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Contact className="h-3.5 w-3.5" />
              All Contacts Directory
            </span>
            <span
              className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded ${
                workspaceView === 'contacts' && !bulkEditMode
                  ? 'bg-blue-500/60 text-white'
                  : 'bg-slate-700/80 text-slate-300'
              }`}
            >
              {filteredClients.length}
            </span>
          </button>
        )}
      </div>

      {/* Directory Header */}
      <div className="px-4 py-2 flex items-center justify-between gap-2 text-xs text-slate-400 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-300">Clients</span>
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            {filteredClients.length === clients.length
              ? `${clients.length}`
              : `${filteredClients.length} / ${clients.length}`}
          </span>
        </div>

        {clients.length > 0 && (
          <button
            type="button"
            onClick={onToggleBulkEditMode}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              bulkEditMode
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <CheckSquare className="h-3 w-3" />
            {bulkEditMode ? 'Done' : 'Bulk Edit'}
          </button>
        )}
      </div>

      {(upcomingAlertCount > 0 || onlyDueSoon) && (
        <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-amber-200 font-medium truncate">
            <span className="font-mono tabular-nums font-semibold">{upcomingAlertCount}</span> due
            within 7 days
          </span>
          <button
            type="button"
            onClick={onToggleOnlyDueSoon}
            className="text-amber-300 hover:text-white font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {onlyDueSoon ? 'Show All' : 'Filter Due'}
          </button>
        </div>
      )}

      {bulkEditMode && (
        <div className="px-3 py-2 bg-slate-800/60 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-mono tabular-nums text-sky-300 font-medium">
            {selectedBulkIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSelectAllFilteredBulk}
              className="text-slate-300 hover:text-white font-medium transition-colors"
            >
              Select All
            </button>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onClearBulkSelection}
              className="text-slate-400 hover:text-white font-medium transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Client List */}
      <div className="scroll-slim-dark flex-1 overflow-y-auto py-1.5 px-2 space-y-0.5">
        {filteredClients.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Users className="h-7 w-7 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400 leading-relaxed">
              {clients.length === 0
                ? 'No clients yet. Click "New Client" or import a CSV / JSON file.'
                : onlyDueSoon
                  ? 'No clients have renewals or follow-ups due in the next 7 days.'
                  : 'No clients match your search or filter.'}
            </p>
          </div>
        ) : (
          filteredClients.map((c) => {
            const active = !bulkEditMode && workspaceView === 'dossier' && c.id === currentId;
            const bulkSelected = bulkEditMode && selectedBulkIds.has(c.id);
            const st = c.data.clientStatus || 'New';
            const alert = getClientUpcomingAlert(c);
            const primaryPhone = c.data.primaryMobile || c.data.companyMobile || '';
            const statusTextClass =
              st === 'Active'
                ? 'text-emerald-400'
                : st === 'Inactive'
                  ? 'text-rose-400'
                  : 'text-sky-400';

            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  bulkEditMode ? onToggleBulkSelect(c.id) : onSelectClient(c.id)
                }
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-start gap-2.5 ${
                  active || bulkSelected
                    ? 'bg-gradient-to-b from-blue-600/30 to-blue-700/20 text-white ring-1 ring-inset ring-blue-400/45 shadow-[0_3px_10px_-2px_rgba(37,99,235,0.45),inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                }`}
              >
                {bulkEditMode && (
                  <span
                    className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      bulkSelected
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'border-slate-600 bg-slate-800/80'
                    }`}
                  >
                    {bulkSelected && <Check className="h-3 w-3" />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium truncate text-slate-100">
                    {displayName(c)}
                  </div>
                  {primaryPhone && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] font-mono tabular-nums text-slate-300/90 truncate">
                      <Phone className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                      <span className="truncate">{primaryPhone}</span>
                    </div>
                  )}
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                    <span className="font-mono tabular-nums text-slate-400">
                      {c.data.clientId || 'No ID'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${statusTextClass}`}>{st}</span>
                    {alert.hasAlert && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300 font-medium truncate">
                          {alert.label}
                        </span>
                      </>
                    )}
                    {!alert.hasAlert && c.data.assignedEmployee && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400 truncate">
                          {c.data.assignedEmployee}
                        </span>
                      </>
                    )}
                    {!alert.hasAlert && !c.data.assignedEmployee && c.data.sourceId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">Imported</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer Export / Import */}
      <div className="p-3 border-t border-slate-800/90 space-y-2.5 bg-slate-950/40">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportJSON}
            className="sidebar-btn-3d inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onExportCSV}
            className="sidebar-btn-3d inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Accepts .json and .csv (including customers.csv format)"
          className="btn-3d-primary w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          Import JSON / CSV
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
            e.target.value = '';
          }}
        />
      </div>
    </aside>
  );
}
