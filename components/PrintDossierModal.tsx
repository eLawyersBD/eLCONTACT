'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Printer, X } from 'lucide-react';
import { ClientRecord, SECTIONS, displayName } from '@/lib/client-schema';

interface PrintDossierModalProps {
  open: boolean;
  client: ClientRecord | null;
  onClose: () => void;
}

export function PrintDossierModal({ open, client, onClose }: PrintDossierModalProps) {
  const [hideEmpty, setHideEmpty] = useState(false);

  if (!client) return null;
  const name = displayName(client);

  return (
    <>
      {/* Modal preview in UI */}
      <AnimatePresence>
        {open && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="print-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex flex-col w-full max-w-4xl max-h-[88vh] rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
                <div>
                  <h3
                    id="print-modal-title"
                    className="font-display text-base font-semibold text-slate-900"
                  >
                    Print Preview · {name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {client.data.clientId || 'No Client ID'} · {SECTIONS.length} sections
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hideEmpty}
                      onChange={(e) => setHideEmpty(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    Hide empty fields
                  </label>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Dossier
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors"
                    aria-label="Close print preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white">
                <DossierBody client={client} hideEmpty={hideEmpty} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dedicated print-only layout when browser print dialog is triggered */}
      <div className="hidden print-only-sheet">
        <DossierBody client={client} hideEmpty={hideEmpty} />
      </div>
    </>
  );
}

function DossierBody({ client, hideEmpty }: { client: ClientRecord; hideEmpty: boolean }) {
  const name = displayName(client);
  return (
    <div className="space-y-6 text-slate-900">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">{name}</h1>
        <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
          Client ID: {client.data.clientId || '—'} · Type: {client.data.clientType || '—'} · Status:{' '}
          {client.data.clientStatus || 'New'} · Printed {new Date().toLocaleDateString()}
        </p>
      </div>

      {SECTIONS.map((section, idx) => {
        const visibleFields = section.fields.filter((fd) => {
          const val = client.data[fd.key];
          const isEmpty = val === undefined || val === null || String(val).trim() === '';
          return hideEmpty ? !isEmpty : true;
        });

        if (hideEmpty && visibleFields.length === 0) return null;

        return (
          <div key={section.id} className="print-section">
            <h2 className="font-display text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded border border-slate-200 mb-2">
              {String(idx + 1).padStart(2, '0')}. {section.title}
            </h2>
            <table className="w-full border-collapse text-xs">
              <tbody>
                {visibleFields.map((fd) => {
                  const val = client.data[fd.key];
                  const isEmpty = val === undefined || val === null || String(val).trim() === '';
                  const displayVal =
                    fd.type === 'password' && !isEmpty ? '••••••••' : isEmpty ? '—' : val;
                  return (
                    <tr key={fd.key} className="border-b border-slate-100">
                      <td className="py-1.5 pr-4 text-slate-500 w-[38%] align-top">{fd.label}</td>
                      <td
                        className={`py-1.5 font-medium align-top break-words ${
                          isEmpty ? 'text-slate-300' : 'text-slate-900'
                        }`}
                      >
                        {displayVal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
