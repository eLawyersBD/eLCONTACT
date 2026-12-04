'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Eye, EyeOff, Search, X } from 'lucide-react';
import { ClientData, FieldDef, SECTIONS, SectionDef } from '@/lib/client-schema';
import { EmailTemplateGenerator } from './EmailTemplateGenerator';

interface ClientSectionFormProps {
  section: SectionDef;
  sectionIndex: number;
  data: ClientData;
  autoFocusFirst?: boolean;
  onFieldChange: (key: string, value: string) => void;
  onNavigateSection: (index: number | 'summary') => void;
}

type FieldSearchMode = 'filter' | 'highlight';

function HighlightedLabel({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const matchIndex = lowerText.indexOf(lowerQuery, cursor);
    if (matchIndex === -1) {
      parts.push(text.slice(cursor));
      break;
    }
    if (matchIndex > cursor) {
      parts.push(text.slice(cursor, matchIndex));
    }
    parts.push(
      <mark
        key={matchIndex}
        className="bg-amber-200/90 text-slate-900 rounded-xs px-0.5"
      >
        {text.slice(matchIndex, matchIndex + trimmed.length)}
      </mark>
    );
    cursor = matchIndex + trimmed.length;
  }

  return <>{parts}</>;
}

export function ClientSectionForm({
  section,
  sectionIndex,
  data,
  autoFocusFirst = false,
  onFieldChange,
  onNavigateSection,
}: ClientSectionFormProps) {
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [fieldQuery, setFieldQuery] = useState('');
  const [searchMode, setSearchMode] = useState<FieldSearchMode>('filter');

  const togglePassword = (key: string) => {
    setRevealedPasswords((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filledCount = section.fields.filter((fd) => {
    const v = data[fd.key];
    return v !== undefined && v !== null && String(v).trim() !== '';
  }).length;
  const totalCount = section.fields.length;
  const pct = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  const trimmedQuery = fieldQuery.trim().toLowerCase();
  const matchingKeys = useMemo(() => {
    if (!trimmedQuery) return null;
    const keys = new Set<string>();
    for (const fd of section.fields) {
      const val = String(data[fd.key] ?? '').toLowerCase();
      if (
        fd.label.toLowerCase().includes(trimmedQuery) ||
        fd.key.toLowerCase().includes(trimmedQuery) ||
        (fd.placeholder && fd.placeholder.toLowerCase().includes(trimmedQuery)) ||
        val.includes(trimmedQuery)
      ) {
        keys.add(fd.key);
      }
    }
    return keys;
  }, [section.fields, data, trimmedQuery]);

  const visibleFields = useMemo(() => {
    if (!matchingKeys || searchMode === 'highlight') return section.fields;
    return section.fields.filter((fd) => matchingKeys.has(fd.key));
  }, [section.fields, matchingKeys, searchMode]);

  const matchCount = matchingKeys ? matchingKeys.size : section.fields.length;

  const prevSection = sectionIndex > 0 ? SECTIONS[sectionIndex - 1] : null;
  const nextSection = sectionIndex < SECTIONS.length - 1 ? SECTIONS[sectionIndex + 1] : null;

  return (
    <div className="max-w-6xl">
      {/* Section Header with Progress */}
      <div className="pb-5 mb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
            {String(sectionIndex + 1).padStart(2, '0')}. {section.title}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            {section.description
              ? section.description
              : `${totalCount} fields · edits are auto-saved to your directory`}
          </p>
        </div>

        <div className="w-full sm:w-52 shrink-0">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500 font-medium">Section progress</span>
            <span className="font-mono tabular-nums font-semibold text-slate-700">
              {filledCount}/{totalCount}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Field Search & Highlight Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={fieldQuery}
            onChange={(e) => setFieldQuery(e.target.value)}
            placeholder={`Find field in ${section.title}…`}
            aria-label={`Search fields in ${section.title}`}
            className="w-full h-9 pl-8 pr-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 transition-colors"
          />
          {fieldQuery && (
            <button
              type="button"
              onClick={() => setFieldQuery('')}
              aria-label="Clear field search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {matchingKeys && (
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              <strong className="text-slate-900">{matchCount}</strong> of {totalCount} matching
            </span>
          )}

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200/80"
            role="group"
            aria-label="Field search display mode"
          >
            <button
              type="button"
              onClick={() => setSearchMode('filter')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                searchMode === 'filter'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Filter
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('highlight')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                searchMode === 'highlight'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Highlight
            </button>
          </div>
        </div>
      </div>

      {/* Form Card Surface */}
      <div className="card-3d-static rounded-2xl p-5 sm:p-6">
        {visibleFields.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No fields match &ldquo;{fieldQuery.trim()}&rdquo;
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try a different keyword or clear the quick-search filter.
            </p>
            <button
              type="button"
              onClick={() => setFieldQuery('')}
              className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Clear Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
            {visibleFields.map((field: FieldDef, idx: number) => {
              const id = `field_${field.key}`;
              const value = data[field.key] ?? '';
              const isWide =
                field.type === 'textarea' || field.key === 'documentFolderLink';
              const isTabular =
                field.type === 'number' ||
                field.type === 'date' ||
                field.type === 'tel' ||
                field.type === 'calc';

              const isMatched = Boolean(matchingKeys && matchingKeys.has(field.key));
              const isDimmed = Boolean(
                matchingKeys && searchMode === 'highlight' && !isMatched
              );

              const baseInputClass = `input-3d w-full rounded-xl px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                isTabular ? 'font-mono tabular-nums' : ''
              }`;

              return (
                <div
                  key={field.key}
                  className={`flex flex-col gap-1.5 min-w-0 rounded-lg transition-all ${
                    isWide ? 'md:col-span-2 xl:col-span-3' : ''
                  } ${
                    isMatched
                      ? 'p-2.5 -m-2.5 bg-amber-50/70 ring-1 ring-amber-300/90'
                      : isDimmed
                        ? 'opacity-40'
                        : ''
                  }`}
                >
                  <label
                    htmlFor={id}
                    className="text-xs font-semibold text-slate-600 truncate"
                  >
                    <HighlightedLabel text={field.label} query={fieldQuery} />
                  </label>

                  {field.type === 'textarea' ? (
                    <textarea
                      id={id}
                      rows={2}
                      value={value}
                      placeholder={field.placeholder}
                      onChange={(e) => onFieldChange(field.key, e.target.value)}
                      className={`${baseInputClass} min-h-[72px] resize-y leading-relaxed`}
                    />
                  ) : field.type === 'select' ? (
                    <div className="relative">
                      <select
                        id={id}
                        value={value}
                        onChange={(e) => onFieldChange(field.key, e.target.value)}
                        className={`${baseInputClass} h-10 appearance-none pr-9 cursor-pointer`}
                      >
                        <option value="">— Select —</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  ) : field.type === 'calc' ? (
                    <input
                      id={id}
                      type="text"
                      value={value}
                      readOnly
                      className="w-full h-10 rounded-lg border border-slate-200 bg-slate-100/90 px-3 py-2 text-sm font-mono tabular-nums font-semibold text-slate-700 cursor-not-allowed focus:outline-none"
                    />
                  ) : field.type === 'password' ? (
                    <div className="flex gap-1.5">
                      <input
                        id={id}
                        type={revealedPasswords[field.key] ? 'text' : 'password'}
                        value={value}
                        autoComplete="new-password"
                        onChange={(e) => onFieldChange(field.key, e.target.value)}
                        className={`${baseInputClass} h-10 flex-1 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => togglePassword(field.key)}
                        title={revealedPasswords[field.key] ? 'Hide password' : 'Show password'}
                        aria-label={revealedPasswords[field.key] ? 'Hide password' : 'Show password'}
                        className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        {revealedPasswords[field.key] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <input
                      id={id}
                      type={field.type}
                      step={field.type === 'number' ? 'any' : undefined}
                      value={value}
                      placeholder={field.placeholder}
                      autoFocus={autoFocusFirst && idx === 2}
                      onChange={(e) => onFieldChange(field.key, e.target.value)}
                      className={`${baseInputClass} h-10`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {section.id === 'relationship' && (
        <EmailTemplateGenerator data={data} onFieldChange={onFieldChange} />
      )}

      {/* Sequential Section Footer Navigation */}
      <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          {prevSection ? (
            <button
              type="button"
              onClick={() => onNavigateSection(sectionIndex - 1)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
              <span>
                {String(sectionIndex).padStart(2, '0')}. {prevSection.title}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateSection('summary')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
              Back to Summary
            </button>
          )}
        </div>

        <div>
          {nextSection ? (
            <button
              type="button"
              onClick={() => onNavigateSection(sectionIndex + 1)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>
                {String(sectionIndex + 2).padStart(2, '0')}. {nextSection.title}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateSection('summary')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              Finish & View Summary
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
