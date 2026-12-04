'use client';

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Check,
  Copy,
  Globe,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  User,
  Users,
} from 'lucide-react';
import {
  ClientRecord,
  displayName,
  getInitials,
} from '@/lib/client-schema';

interface ContactDirectoryViewProps {
  clients: ClientRecord[];
  filteredClients: ClientRecord[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onOpenClient: (id: string) => void;
  onNotify: (message: string) => void;
}

type ChannelFilter = 'all' | 'phone' | 'whatsapp' | 'email';
type LayoutMode = 'cards' | 'table';

function normalizePhoneForTel(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/[^\d+]/g, '');
}

function normalizePhoneForWhatsApp(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  // If Bangladesh local 01XXXXXXXXX (11 digits starting with 0), prefix 88
  if (digits.length === 11 && digits.startsWith('0')) {
    return `88${digits}`;
  }
  return digits;
}

function normalizeWebsiteUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function collectPhones(c: ClientRecord): { label: string; value: string }[] {
  const d = c.data;
  const entries: { label: string; value: string }[] = [];
  const seen = new Set<string>();
  const add = (label: string, val?: string) => {
    const v = (val || '').trim();
    if (!v) return;
    const key = v.replace(/\s+/g, '');
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({ label, value: v });
  };

  add('Primary', d.primaryMobile);
  add('WhatsApp', d.whatsappNumber);
  add('Secondary', d.secondaryMobile);
  add('Company', d.companyMobile);
  add('Recovery', d.recoveryMobile);
  add('Ship To', d.shipToPhone);
  add('Toll Free', d.tollFree);
  add('Fax', d.fax);
  return entries;
}

function collectEmails(c: ClientRecord): { label: string; value: string }[] {
  const d = c.data;
  const entries: { label: string; value: string }[] = [];
  const seen = new Set<string>();
  const add = (label: string, val?: string) => {
    const v = (val || '').trim();
    if (!v) return;
    const key = v.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({ label, value: v });
  };

  add('Primary', d.primaryEmail);
  add('Secondary', d.secondaryEmail);
  add('Company', d.companyEmail);
  add('Recovery', d.recoveryEmail);
  return entries;
}

function getBestAddress(c: ClientRecord): string {
  const d = c.data;
  const primary =
    d.presentAddress ||
    d.companyOfficeAddress ||
    d.residentialAddress ||
    d.registeredOfficeAddress ||
    d.permanentAddress ||
    '';
  const region = [d.area, d.district, d.postalCode].filter(Boolean).join(', ');
  if (primary && region && !primary.toLowerCase().includes((d.district || '').toLowerCase())) {
    return `${primary} (${region})`;
  }
  return primary || region;
}

function formatClientContactBlock(c: ClientRecord): string {
  const d = c.data;
  const lines: string[] = [
    `${displayName(c)}${d.clientId ? ` (${d.clientId})` : ''}`,
  ];
  if (d.companyName && d.companyName !== displayName(c)) {
    lines.push(`Company: ${d.companyName}`);
  }
  const phones = collectPhones(c);
  if (phones.length) {
    lines.push(...phones.map((p) => `${p.label}: ${p.value}`));
  }
  const emails = collectEmails(c);
  if (emails.length) {
    lines.push(...emails.map((e) => `${e.label} Email: ${e.value}`));
  }
  const addr = getBestAddress(c);
  if (addr) lines.push(`Address: ${addr}`);
  if (d.website || d.companyWebsite) {
    lines.push(`Website: ${d.website || d.companyWebsite}`);
  }
  if (d.assignedEmployee) lines.push(`Assigned To: ${d.assignedEmployee}`);
  return lines.join('\n');
}

export function ContactDirectoryView({
  clients,
  filteredClients,
  searchTerm,
  onSearchChange,
  onOpenClient,
  onNotify,
}: ContactDirectoryViewProps) {
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all');
  const [layout, setLayout] = useState<LayoutMode>('cards');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleClients = useMemo(() => {
    return filteredClients.filter((c) => {
      const d = c.data;
      if (channelFilter === 'phone') {
        return Boolean(d.primaryMobile || d.secondaryMobile || d.companyMobile);
      }
      if (channelFilter === 'whatsapp') {
        return Boolean(d.whatsappNumber || d.primaryMobile);
      }
      if (channelFilter === 'email') {
        return Boolean(d.primaryEmail || d.secondaryEmail || d.companyEmail);
      }
      return true;
    });
  }, [filteredClients, channelFilter]);

  const channelCounts = useMemo(() => {
    let phone = 0;
    let whatsapp = 0;
    let email = 0;
    for (const c of filteredClients) {
      const d = c.data;
      if (d.primaryMobile || d.secondaryMobile || d.companyMobile) phone++;
      if (d.whatsappNumber || d.primaryMobile) whatsapp++;
      if (d.primaryEmail || d.secondaryEmail || d.companyEmail) email++;
    }
    return { all: filteredClients.length, phone, whatsapp, email };
  }, [filteredClients]);

  const copyText = async (text: string, key: string, toastMessage: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(toastMessage);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      onNotify('Unable to copy to clipboard.');
    }
  };

  const handleCopyAllPhones = () => {
    const phones = Array.from(
      new Set(
        visibleClients
          .map((c) => (c.data.primaryMobile || c.data.companyMobile || '').trim())
          .filter(Boolean)
      )
    );
    if (!phones.length) {
      onNotify('No phone numbers in the current list.');
      return;
    }
    copyText(
      phones.join(', '),
      'bulk-phones',
      `Copied ${phones.length} phone number${phones.length === 1 ? '' : 's'}.`
    );
  };

  const handleCopyAllEmails = () => {
    const emails = Array.from(
      new Set(
        visibleClients
          .map((c) => (c.data.primaryEmail || c.data.companyEmail || '').trim())
          .filter(Boolean)
      )
    );
    if (!emails.length) {
      onNotify('No email addresses in the current list.');
      return;
    }
    copyText(
      emails.join(', '),
      'bulk-emails',
      `Copied ${emails.length} email address${emails.length === 1 ? '' : 'es'}.`
    );
  };

  return (
    <div className="max-w-6xl space-y-5">
      {/* Contact Directory Header & Toolbar */}
      <div className="card-3d-static rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-blue inline-flex h-9 w-9 items-center justify-center rounded-xl shrink-0">
                <Users className="h-4 w-4" />
              </span>
              <h2 className="font-display text-lg font-semibold text-slate-900 tracking-tight">
                Office Contact Directory
              </h2>
              <span className="well-3d inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {visibleClients.length} / {clients.length}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              All client phone numbers, WhatsApp, emails, company contacts, and addresses in one
              place — ready for one-click calling, messaging, or copying.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAllPhones}
              className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap"
            >
              {copiedKey === 'bulk-phones' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Phone className="h-3.5 w-3.5 text-blue-600" />
              )}
              Copy All Phones
            </button>
            <button
              type="button"
              onClick={handleCopyAllEmails}
              className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap"
            >
              {copiedKey === 'bulk-emails' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Mail className="h-3.5 w-3.5 text-indigo-600" />
              )}
              Copy All Emails
            </button>

            <div className="well-3d inline-flex items-center rounded-xl p-1">
              <button
                type="button"
                onClick={() => setLayout('cards')}
                title="Card View"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  layout === 'cards'
                    ? 'btn-3d-surface text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setLayout('table')}
                title="Table View"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  layout === 'table'
                    ? 'btn-3d-surface text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>
        </div>

        {/* Search + Channel Filter Pills */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 pt-3 border-t border-slate-200/70">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter contacts by name, mobile, email, company, district, or staff…"
              aria-label="Filter contact directory"
              className="input-3d w-full h-9 pl-9 pr-3 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All', count: channelCounts.all },
                { id: 'phone', label: 'Has Phone', count: channelCounts.phone },
                { id: 'whatsapp', label: 'WhatsApp', count: channelCounts.whatsapp },
                { id: 'email', label: 'Has Email', count: channelCounts.email },
              ] as const
            ).map((pill) => {
              const active = channelFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setChannelFilter(pill.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    active
                      ? 'btn-3d-dark'
                      : 'btn-3d-surface text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Directory Content */}
      {visibleClients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Users className="h-8 w-8 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-800">No matching contacts found</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search term or switching the channel filter.
          </p>
        </div>
      ) : layout === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleClients.map((client) => {
            const d = client.data;
            const name = displayName(client);
            const initials = getInitials(name);
            const st = d.clientStatus || 'New';
            const phones = collectPhones(client);
            const emails = collectEmails(client);
            const primaryPhone = d.primaryMobile || d.companyMobile || phones[0]?.value || '';
            const whatsappPhone = d.whatsappNumber || d.primaryMobile || '';
            const primaryEmail = d.primaryEmail || d.companyEmail || emails[0]?.value || '';
            const website = d.website || d.companyWebsite || '';
            const address = getBestAddress(client);

            const statusBadgeClass =
              st === 'Active'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                : st === 'Inactive' || st === 'Archived'
                  ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                  : 'bg-blue-50 text-blue-700 border-blue-200/80';

            return (
              <article
                key={client.id}
                className="card-3d group rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Card Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="cube-3d-dark h-11 w-11 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenClient(client.id)}
                          className="text-left font-display text-base font-semibold text-slate-900 hover:text-blue-600 transition-colors truncate block max-w-full"
                        >
                          {name}
                        </button>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-mono tabular-nums text-[11px] font-medium text-slate-600">
                            {d.clientId || 'No ID'}
                          </span>
                          {d.companyName && d.companyName !== name && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                                <Building2 className="h-3 w-3 shrink-0 text-slate-400" />
                                {d.companyName}
                              </span>
                            </>
                          )}
                          {d.assignedEmployee && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <User className="h-3 w-3 shrink-0 text-slate-400" />
                                {d.assignedEmployee}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}
                      >
                        {st}
                      </span>
                    </div>
                  </div>

                  {/* Quick One-Click Contact Action Bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    {primaryPhone ? (
                      <a
                        href={`tel:${normalizePhoneForTel(primaryPhone)}`}
                        className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    ) : null}

                    {whatsappPhone ? (
                      <a
                        href={`https://wa.me/${normalizePhoneForWhatsApp(whatsappPhone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-3d-emerald inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    ) : null}

                    {primaryEmail ? (
                      <a
                        href={`mailto:${primaryEmail}`}
                        className="btn-3d-dark inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    ) : null}

                    {website ? (
                      <a
                        href={normalizeWebsiteUrl(website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-3d-surface inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Web
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          formatClientContactBlock(client),
                          `card-${client.id}`,
                          `Copied all contact info for ${name}.`
                        )
                      }
                      className="btn-3d-surface inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold ml-auto"
                    >
                      {copiedKey === `card-${client.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-500" />
                          Copy All
                        </>
                      )}
                    </button>
                  </div>

                  {/* All Contact Channels List */}
                  <div className="well-3d rounded-xl p-3 space-y-2 text-xs">
                    {phones.length > 0 ? (
                      <div className="space-y-1.5">
                        {phones.map((p) => (
                          <div
                            key={`${p.label}-${p.value}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {p.label}:
                              </span>
                              <span className="font-mono tabular-nums font-medium text-slate-900 truncate">
                                {p.value}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  p.value,
                                  `ph-${client.id}-${p.value}`,
                                  `Copied ${p.value}`
                                )
                              }
                              title="Copy number"
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors shrink-0"
                            >
                              {copiedKey === `ph-${client.id}-${p.value}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Phone className="h-3.5 w-3.5" />
                        <span>No phone numbers recorded</span>
                      </div>
                    )}

                    {emails.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-200/70 space-y-1.5">
                        {emails.map((em) => (
                          <div
                            key={`${em.label}-${em.value}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {em.label}:
                              </span>
                              <span className="font-medium text-slate-800 truncate">
                                {em.value}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  em.value,
                                  `em-${client.id}-${em.value}`,
                                  `Copied ${em.value}`
                                )
                              }
                              title="Copy email"
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors shrink-0"
                            >
                              {copiedKey === `em-${client.id}-${em.value}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {address && (
                      <div className="pt-1.5 border-t border-slate-200/70 flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="text-slate-700 leading-relaxed break-words">
                            {address}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              address,
                              `addr-${client.id}`,
                              `Copied address for ${name}`
                            )
                          }
                          title="Copy address"
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors shrink-0"
                        >
                          {copiedKey === `addr-${client.id}` ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Row */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    {d.preferredContactMethod ? (
                      <>
                        Prefers:{' '}
                        <strong className="font-semibold text-slate-700">
                          {d.preferredContactMethod}
                        </strong>
                      </>
                    ) : (
                      <span>{d.clientType || 'Client'}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenClient(client.id)}
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Open Full Dossier
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Compact Office Table View */
        <div className="card-3d-static rounded-2xl overflow-hidden">
          <div className="overflow-x-auto scroll-slim">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Phone & WhatsApp</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleClients.map((client) => {
                  const d = client.data;
                  const name = displayName(client);
                  const primaryPhone = d.primaryMobile || d.companyMobile || '';
                  const whatsappPhone = d.whatsappNumber || d.primaryMobile || '';
                  const primaryEmail = d.primaryEmail || d.companyEmail || '';
                  const address = getBestAddress(client);

                  return (
                    <tr
                      key={client.id}
                      className="hover:bg-blue-50/30 transition-colors align-top"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenClient(client.id)}
                          className="font-semibold text-slate-900 hover:text-blue-600 transition-colors text-left"
                        >
                          {name}
                        </button>
                        <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                          {d.clientId || 'No ID'}
                          {d.assignedEmployee ? ` · ${d.assignedEmployee}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {primaryPhone ? (
                          <div className="text-slate-900 font-medium">{primaryPhone}</div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                        {d.secondaryMobile && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Alt: {d.secondaryMobile}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {primaryEmail ? (
                          <a
                            href={`mailto:${primaryEmail}`}
                            className="text-slate-800 hover:text-blue-600 hover:underline break-all"
                          >
                            {primaryEmail}
                          </a>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-[240px]">
                        <span className="text-slate-600 line-clamp-2">
                          {address || <span className="text-slate-300">—</span>}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {primaryPhone && (
                            <a
                              href={`tel:${normalizePhoneForTel(primaryPhone)}`}
                              title={`Call ${primaryPhone}`}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                          )}
                          {whatsappPhone && (
                            <a
                              href={`https://wa.me/${normalizePhoneForWhatsApp(whatsappPhone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Message on WhatsApp"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                formatClientContactBlock(client),
                                `tbl-${client.id}`,
                                `Copied contact info for ${name}.`
                              )
                            }
                            title="Copy all contact info"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                          >
                            {copiedKey === `tbl-${client.id}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenClient(client.id)}
                            title="Open Full Dossier"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-colors"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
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
  );
}
