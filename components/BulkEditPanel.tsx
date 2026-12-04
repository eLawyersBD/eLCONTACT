'use client';

import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  RotateCcw,
  Save,
  Users,
  X,
} from 'lucide-react';
import { ClientData, ClientRecord, displayName } from '@/lib/client-schema';

interface BulkEditPanelProps {
  selectedClients: ClientRecord[];
  onDeselectClient: (id: string) => void;
  onClearSelection: () => void;
  onSelectAllFiltered: () => void;
  onApplyBulkUpdate: (updates: Partial<ClientData>, appendRemark?: string) => void;
  onExitBulkMode: () => void;
}

interface BulkFieldDef {
  key: keyof ClientData & string;
  label: string;
  type: 'text' | 'select' | 'date';
  options?: string[];
  placeholder?: string;
}

const BULK_FIELDS: BulkFieldDef[] = [
  {
    key: 'clientStatus',
    label: 'Client Status',
    type: 'select',
    options: ['New', 'Active', 'Inactive'],
  },
  {
    key: 'assignedEmployee',
    label: 'Assigned Employee',
    type: 'text',
    placeholder: 'e.g. Sarah Rahman',
  },
  {
    key: 'assignedPerson',
    label: 'Assigned Person (Service / Tax)',
    type: 'text',
    placeholder: 'e.g. Tariq Hasan',
  },
  {
    key: 'clientType',
    label: 'Client Type',
    type: 'select',
    options: ['Individual', 'Company', 'Partnership', 'Other'],
  },
  {
    key: 'clientCategory',
    label: 'Client Category',
    type: 'text',
    placeholder: 'e.g. Corporate, SME, VIP',
  },
  {
    key: 'referredBy',
    label: 'Referred By',
    type: 'text',
    placeholder: 'Partner or referral name',
  },
  {
    key: 'preferredContactMethod',
    label: 'Preferred Contact Method',
    type: 'select',
    options: ['Phone', 'Mobile', 'WhatsApp', 'Email', 'SMS', 'In Person'],
  },
  {
    key: 'serviceName',
    label: 'Service Name',
    type: 'text',
    placeholder: 'e.g. Annual Tax Return',
  },
  {
    key: 'fileStatus',
    label: 'File Status',
    type: 'select',
    options: ['Open', 'In Progress', 'Completed', 'On Hold'],
  },
  {
    key: 'submissionStatus',
    label: 'Submission Status',
    type: 'select',
    options: ['Submitted', 'Not Submitted', 'Pending'],
  },
  {
    key: 'taxReturnStatus',
    label: 'Tax Return Status',
    type: 'select',
    options: ['Submitted', 'Not Submitted', 'Pending', 'Late Submitted'],
  },
  {
    key: 'paymentStatus',
    label: 'Payment Status',
    type: 'select',
    options: ['Paid', 'Partial', 'Unpaid', 'Refunded'],
  },
  {
    key: 'nextFollowUpDate',
    label: 'Next Follow-up Date',
    type: 'date',
  },
];

export function BulkEditPanel({
  selectedClients,
  onDeselectClient,
  onClearSelection,
  onSelectAllFiltered,
  onApplyBulkUpdate,
  onExitBulkMode,
}: BulkEditPanelProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [enabledFields, setEnabledFields] = useState<Record<string, boolean>>({});
  const [remarkToAppend, setRemarkToAppend] = useState('');

  const activeFieldKeys = useMemo(
    () => BULK_FIELDS.filter((fd) => enabledFields[fd.key]).map((fd) => fd.key),
    [enabledFields]
  );

  const hasChanges = activeFieldKeys.length > 0 || remarkToAppend.trim().length > 0;

  const handleFieldValueChange = (key: string, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setEnabledFields((prev) => ({
      ...prev,
      [key]: val.trim() !== '',
    }));
  };

  const handleToggleField = (key: string) => {
    setEnabledFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleResetForm = () => {
    setValues({});
    setEnabledFields({});
    setRemarkToAppend('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedClients.length === 0 || !hasChanges) return;

    const updates: Partial<ClientData> = {};
    for (const key of activeFieldKeys) {
      updates[key] = values[key] ?? '';
    }
    onApplyBulkUpdate(updates, remarkToAppend.trim() || undefined);
    handleResetForm();
  };

  return (
    <div className="max-w-6xl space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900">
              Bulk Edit Clients
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select clients in the sidebar and enable the fields you want to update together.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSelectAllFiltered}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Select All Visible
          </button>
          {selectedClients.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Clear Selection
            </button>
          )}
          <button
            type="button"
            onClick={onExitBulkMode}
            className="px-3.5 py-2 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Exit Bulk Edit
          </button>
        </div>
      </div>

      {/* Selected Clients Strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-display text-xs font-semibold text-slate-900">
            Selected Clients
          </h3>
          <span className="font-mono tabular-nums text-xs font-semibold text-blue-700">
            {selectedClients.length} selected
          </span>
        </div>

        {selectedClients.length === 0 ? (
          <div className="py-6 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70">
            <Users className="h-6 w-6 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No clients selected yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Click any clients in the directory sidebar to include them in this batch update.
            </p>
          </div>
        ) : (
          <div className="max-h-36 overflow-y-auto scroll-slim divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {selectedClients.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="font-medium text-slate-900 truncate">
                    {displayName(c)}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 shrink-0">
                    {c.data.clientId || 'No ID'}
                  </span>
                  <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline text-slate-500 truncate">
                    {c.data.clientStatus || 'New'}
                    {c.data.assignedEmployee ? ` · ${c.data.assignedEmployee}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeselectClient(c.id)}
                  aria-label={`Remove ${displayName(c)} from selection`}
                  className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Batch Fields Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Fields to Update
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Only checked fields will be applied; unchecked fields keep each client&apos;s existing
              value.
            </p>
          </div>
          {hasChanges && (
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Fields
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
          {BULK_FIELDS.map((field) => {
            const checked = Boolean(enabledFields[field.key]);
            const value = values[field.key] ?? '';
            const id = `bulk_${field.key}`;

            return (
              <div
                key={field.key}
                className={`rounded-lg border p-3 transition-colors ${
                  checked
                    ? 'border-blue-300 bg-blue-50/30'
                    : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor={id}
                    className="text-xs font-semibold text-slate-700 truncate"
                  >
                    {field.label}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer select-none shrink-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleField(field.key)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    Apply
                  </label>
                </div>

                {field.type === 'select' ? (
                  <div className="relative">
                    <select
                      id={id}
                      value={value}
                      onChange={(e) => handleFieldValueChange(field.key, e.target.value)}
                      className="w-full h-9 appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 cursor-pointer"
                    >
                      <option value="">— Keep existing —</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                ) : (
                  <input
                    id={id}
                    type={field.type}
                    value={value}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldValueChange(field.key, e.target.value)}
                    className={`w-full h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 ${
                      field.type === 'date' ? 'font-mono tabular-nums' : ''
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Append Internal Remark */}
        <div className="pt-2 border-t border-slate-100">
          <label
            htmlFor="bulk_append_remark"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Append Note to Internal Remarks (optional)
          </label>
          <textarea
            id="bulk_append_remark"
            rows={2}
            value={remarkToAppend}
            onChange={(e) => setRemarkToAppend(e.target.value)}
            placeholder="Adds a dated note to each selected client's Internal Remarks without overwriting existing notes…"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
          />
        </div>

        {/* Footer Submit */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {activeFieldKeys.length + (remarkToAppend.trim() ? 1 : 0)} field change(s) queued for{' '}
            {selectedClients.length} client(s)
          </p>

          <button
            type="submit"
            disabled={selectedClients.length === 0 || !hasChanges}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" />
            Apply to {selectedClients.length} Client{selectedClients.length === 1 ? '' : 's'}
          </button>
        </div>
      </form>
    </div>
  );
}
