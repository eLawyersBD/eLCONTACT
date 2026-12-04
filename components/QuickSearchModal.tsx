'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  FolderKanban,
  LayoutGrid,
  Search,
  User,
  X,
} from 'lucide-react';
import {
  ClientRecord,
  SECTIONS,
  displayName,
} from '@/lib/client-schema';

type SectionTab = 'summary' | number;

interface QuickSearchModalProps {
  clients: ClientRecord[];
  currentClient: ClientRecord | null;
  activeTab: SectionTab;
  onClose: () => void;
  onSelectClient: (clientId: string) => void;
  onSelectSection: (tab: SectionTab) => void;
}

type SearchResultItem =
  | {
      kind: 'client';
      key: string;
      client: ClientRecord;
      title: string;
      meta: string;
      isCurrent: boolean;
    }
  | {
      kind: 'section';
      key: string;
      tab: SectionTab;
      title: string;
      meta: string;
      isCurrent: boolean;
    };

export function QuickSearchModal({
  clients,
  currentClient,
  activeTab,
  onClose,
  onSelectClient,
  onSelectSection,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const trimmed = query.trim().toLowerCase();

  const clientResults = useMemo<SearchResultItem[]>(() => {
    const matched = !trimmed
      ? clients.slice(0, 5)
      : clients
          .filter((c) => {
            const hay = [
              c.data.clientName,
              c.data.fullName,
              c.data.companyName,
              c.data.clientId,
              c.data.serialNumber,
              c.data.primaryMobile,
              c.data.secondaryMobile,
              c.data.primaryEmail,
              c.data.tinNumber,
              c.data.binNumber,
              c.data.assignedEmployee,
              c.data.clientStatus,
              c.data.clientType,
              c.data.sourceId,
            ]
              .join(' ')
              .toLowerCase();
            return hay.includes(trimmed);
          })
          .slice(0, 8);

    return matched.map((c) => {
      const st = c.data.clientStatus || 'New';
      const parts = [
        c.data.clientId || 'No ID',
        st,
        c.data.assignedEmployee || c.data.primaryMobile || '',
      ].filter(Boolean);
      return {
        kind: 'client',
        key: `client:${c.id}`,
        client: c,
        title: displayName(c),
        meta: parts.join(' · '),
        isCurrent: currentClient?.id === c.id,
      };
    });
  }, [clients, currentClient, trimmed]);

  const sectionResults = useMemo<SearchResultItem[]>(() => {
    if (clients.length === 0) return [];

    const results: SearchResultItem[] = [];
    const summaryMatches =
      !trimmed ||
      'summary overview dossier qr vcard billing'.includes(trimmed);

    if (summaryMatches) {
      results.push({
        kind: 'section',
        key: 'section:summary',
        tab: 'summary',
        title: 'Summary',
        meta: 'Executive overview, KPIs & QR vCard',
        isCurrent: activeTab === 'summary',
      });
    }

    SECTIONS.forEach((sec, idx) => {
      const numLabel = `${String(idx + 1).padStart(2, '0')}. ${sec.title}`;
      const matchedFields = trimmed
        ? sec.fields.filter(
            (fd) =>
              fd.label.toLowerCase().includes(trimmed) ||
              fd.key.toLowerCase().includes(trimmed)
          )
        : [];
      const titleMatches =
        !trimmed ||
        numLabel.toLowerCase().includes(trimmed) ||
        sec.id.toLowerCase().includes(trimmed);

      if (!titleMatches && matchedFields.length === 0) return;

      const filledCount = currentClient
        ? sec.fields.filter((fd) => {
            const v = currentClient.data[fd.key];
            return v !== undefined && v !== null && String(v).trim() !== '';
          }).length
        : 0;

      let meta = `${filledCount}/${sec.fields.length} filled`;
      if (matchedFields.length > 0) {
        const preview = matchedFields
          .slice(0, 2)
          .map((fd) => fd.label)
          .join(', ');
        const extra =
          matchedFields.length > 2 ? ` +${matchedFields.length - 2} more` : '';
        meta = `Matches: ${preview}${extra}`;
      }

      results.push({
        kind: 'section',
        key: `section:${sec.id}`,
        tab: idx,
        title: numLabel,
        meta,
        isCurrent: activeTab === idx,
      });
    });

    return trimmed ? results : results.slice(0, 8);
  }, [clients.length, currentClient, activeTab, trimmed]);

  const allItems = useMemo(
    () => [...clientResults, ...sectionResults],
    [clientResults, sectionResults]
  );

  const clampedIndex =
    allItems.length > 0 ? Math.min(activeIndex, allItems.length - 1) : -1;

  useEffect(() => {
    if (clampedIndex < 0) return;
    const item = allItems[clampedIndex];
    if (!item) return;
    rowRefs.current[item.key]?.scrollIntoView({ block: 'nearest' });
  }, [clampedIndex, allItems]);

  const activateItem = (item: SearchResultItem) => {
    if (item.kind === 'client') {
      onSelectClient(item.client.id);
    } else {
      onSelectSection(item.tab);
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (allItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % allItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + allItems.length) % allItems.length);
    } else if (e.key === 'Enter' && clampedIndex >= 0) {
      e.preventDefault();
      activateItem(allItems[clampedIndex]);
    }
  };

  const renderGroup = (
    heading: string,
    items: SearchResultItem[],
    indexOffset: number
  ) => {
    if (items.length === 0) return null;

    return (
      <div className="py-1.5">
        <div className="px-4 py-1.5 text-[11px] font-semibold text-slate-400">
          {heading}
        </div>
        <div>
          {items.map((item, localIdx) => {
            const globalIdx = indexOffset + localIdx;
            const highlighted = globalIdx === clampedIndex;
            const Icon =
              item.kind === 'client'
                ? User
                : item.tab === 'summary'
                  ? LayoutGrid
                  : FolderKanban;

            return (
              <button
                key={item.key}
                ref={(el) => {
                  rowRefs.current[item.key] = el;
                }}
                type="button"
                onMouseEnter={() => setActiveIndex(globalIdx)}
                onClick={() => activateItem(item)}
                className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                  highlighted
                    ? 'bg-blue-50 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      highlighted
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {item.title}
                      </span>
                      {item.isCurrent && (
                        <span className="text-[11px] font-medium text-blue-600 shrink-0">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{item.meta}</p>
                  </div>
                </div>

                {highlighted && (
                  <ArrowRight className="h-4 w-4 text-blue-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search clients and sections"
      onKeyDown={handleKeyDown}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: -6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -6 }}
        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to client, ID, section, or field…"
            aria-label="Search clients, sections, and fields"
            className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-slate-600 px-1.5 py-1 rounded transition-colors shrink-0"
          >
            Esc
          </button>
        </div>

        {/* Results */}
        <div className="scroll-slim max-h-[55vh] overflow-y-auto divide-y divide-slate-100">
          {allItems.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                {clients.length === 0
                  ? 'No clients in directory yet'
                  : 'No matching clients or sections'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {clients.length === 0
                  ? 'Create a client or import CSV / JSON data to start navigating.'
                  : 'Try searching by client name, ID, mobile, TIN, section title, or field name.'}
              </p>
            </div>
          ) : (
            <>
              {renderGroup('Clients', clientResults, 0)}
              {renderGroup(
                currentClient
                  ? `Sections · ${displayName(currentClient)}`
                  : 'Data Sections',
                sectionResults,
                clientResults.length
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-4 text-[11px] text-slate-500">
          <span>Up / Down to navigate · Enter to open · Esc to close</span>
          <span className="font-mono tabular-nums text-slate-400">
            {allItems.length} {allItems.length === 1 ? 'result' : 'results'}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
