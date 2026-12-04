'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  ClipboardCheck,
  Contact,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Wallet,
} from 'lucide-react';
import {
  ClientRecord,
  TOTAL_FIELDS,
  countFilledFields,
  displayName,
  getInitials,
  toNum,
} from '@/lib/client-schema';

interface ClientSummaryProps {
  client: ClientRecord;
  onJumpToSection: (sectionIndex: number) => void;
}

interface SummaryRowProps {
  label: string;
  value?: string;
  mono?: boolean;
}

type QrMode = 'vcard' | 'deeplink';

function subscribeNoop() {
  return () => {};
}

function getClientOrigin() {
  return typeof window !== 'undefined' ? window.location.origin : '';
}

function normalizeTel(raw?: string): string {
  return (raw || '').replace(/[^\d+]/g, '');
}

function normalizeWhatsApp(raw?: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('0')) return `88${digits}`;
  return digits;
}

function normalizeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function escapeVCardValue(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function buildVCard(client: ClientRecord): string {
  const d = client.data;
  const name = displayName(client);
  const fullName = (d.fullName || name).trim();
  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || '';
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(name)}`,
    `N:${escapeVCardValue(lastName)};${escapeVCardValue(firstName)};;;`,
  ];

  if (d.companyName) lines.push(`ORG:${escapeVCardValue(d.companyName)}`);
  if (d.designation) lines.push(`TITLE:${escapeVCardValue(d.designation)}`);
  if (d.primaryMobile) lines.push(`TEL;TYPE=CELL:${d.primaryMobile.trim()}`);
  if (d.secondaryMobile) lines.push(`TEL;TYPE=WORK:${d.secondaryMobile.trim()}`);
  if (d.companyMobile && d.companyMobile !== d.primaryMobile) {
    lines.push(`TEL;TYPE=WORK:${d.companyMobile.trim()}`);
  }
  if (d.primaryEmail) lines.push(`EMAIL:${d.primaryEmail.trim()}`);

  const site = (d.website || d.companyWebsite || '').trim();
  if (site) lines.push(`URL:${site}`);

  const street = (d.presentAddress || d.companyOfficeAddress || d.residentialAddress || '').trim();
  if (street || d.district || d.area || d.postalCode || d.nationality) {
    lines.push(
      `ADR;TYPE=WORK:;;${escapeVCardValue(street)};${escapeVCardValue(
        d.district || ''
      )};${escapeVCardValue(d.area || '')};${escapeVCardValue(
        d.postalCode || ''
      )};${escapeVCardValue(d.nationality || '')}`
    );
  }

  const noteParts = [
    d.clientId ? `Client ID: ${d.clientId}` : '',
    d.tinNumber ? `TIN: ${d.tinNumber}` : '',
    d.binNumber ? `BIN: ${d.binNumber}` : '',
  ].filter(Boolean);
  if (noteParts.length) {
    lines.push(`NOTE:${escapeVCardValue(noteParts.join(' | '))}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

function SummaryRow({ label, value, mono = false }: SummaryRowProps) {
  const hasVal = value !== undefined && value !== null && String(value).trim() !== '';
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-dashed border-slate-100 last:border-b-0 text-[13px]">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span
        className={`text-right font-medium break-words ${
          hasVal ? 'text-slate-900' : 'text-slate-300'
        } ${mono ? 'font-mono tabular-nums text-xs' : ''}`}
      >
        {hasVal ? value : '—'}
      </span>
    </div>
  );
}

export function ClientSummary({ client, onJumpToSection }: ClientSummaryProps) {
  const [qrMode, setQrMode] = useState<QrMode>('vcard');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const origin = useSyncExternalStore(subscribeNoop, getClientOrigin, () => '');

  const d = client.data;
  const name = displayName(client);
  const initials = getInitials(name);
  const filled = countFilledFields(client);
  const pct = Math.round((filled / TOTAL_FIELDS) * 100);
  const st = d.clientStatus || 'New';

  const total =
    toNum(d.serviceCharge) +
    toNum(d.governmentFee) +
    toNum(d.vatAdditionalCharge) -
    toNum(d.discount);
  const due = total - toNum(d.collectedAmount);
  const currencyPrefix = d.currency ? `${d.currency} ` : '';

  const statusBadgeClass =
    st === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : st === 'Inactive' || st === 'Archived'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-blue-50 text-blue-700 border-blue-200';

  const vCardPayload = useMemo(() => buildVCard(client), [client]);
  const deepLinkUrl = useMemo(() => {
    const targetParam = encodeURIComponent(d.clientId || client.id);
    return `${origin}/?client=${targetParam}`;
  }, [origin, d.clientId, client.id]);

  const activeQrPayload = qrMode === 'vcard' ? vCardPayload : deepLinkUrl;

  const phoneItems = useMemo(
    () =>
      [
        { label: 'Primary Mobile', value: d.primaryMobile, kind: 'tel' as const },
        { label: 'WhatsApp', value: d.whatsappNumber, kind: 'wa' as const },
        { label: 'Secondary Mobile', value: d.secondaryMobile, kind: 'tel' as const },
        { label: 'Company Mobile', value: d.companyMobile, kind: 'tel' as const },
        { label: 'Recovery Mobile', value: d.recoveryMobile, kind: 'tel' as const },
        { label: 'Ship-To Phone', value: d.shipToPhone, kind: 'tel' as const },
        { label: 'Toll Free', value: d.tollFree, kind: 'tel' as const },
        { label: 'Fax', value: d.fax, kind: 'plain' as const },
      ].filter((item) => Boolean(item.value && item.value.trim())),
    [d]
  );

  const emailWebItems = useMemo(
    () =>
      [
        { label: 'Primary Email', value: d.primaryEmail, kind: 'email' as const },
        { label: 'Secondary Email', value: d.secondaryEmail, kind: 'email' as const },
        { label: 'Company Email', value: d.companyEmail, kind: 'email' as const },
        { label: 'Recovery Email', value: d.recoveryEmail, kind: 'email' as const },
        { label: 'Website', value: d.website, kind: 'web' as const },
        { label: 'Company Website', value: d.companyWebsite, kind: 'web' as const },
      ].filter((item) => Boolean(item.value && item.value.trim())),
    [d]
  );

  const addressItems = useMemo(
    () =>
      [
        { label: 'Present Address', value: d.presentAddress },
        { label: 'Residential Address', value: d.residentialAddress },
        { label: 'Permanent Address', value: d.permanentAddress },
        { label: 'Company Office', value: d.companyOfficeAddress },
        { label: 'Registered Office', value: d.registeredOfficeAddress },
        { label: 'Branch Office', value: d.branchOfficeAddress },
        {
          label: 'Area / District / Postal',
          value: [d.area, d.district, d.postalCode].filter(Boolean).join(', '),
        },
        { label: 'Ship-To Contact', value: d.shipToContact },
      ].filter((item) => Boolean(item.value && item.value.trim())),
    [d]
  );

  const primaryPhone = d.primaryMobile || d.companyMobile || '';
  const whatsappPhone = d.whatsappNumber || d.primaryMobile || '';
  const primaryEmail = d.primaryEmail || d.companyEmail || '';

  const copyValue = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyAllContacts = () => {
    const lines: string[] = [
      `${name}${d.clientId ? ` (${d.clientId})` : ''}`,
      ...(d.companyName && d.companyName !== name ? [`Company: ${d.companyName}`] : []),
      ...phoneItems.map((i) => `${i.label}: ${i.value}`),
      ...emailWebItems.map((i) => `${i.label}: ${i.value}`),
      ...addressItems.map((i) => `${i.label}: ${i.value}`),
      ...(d.assignedEmployee ? [`Assigned Employee: ${d.assignedEmployee}`] : []),
      ...(d.preferredContactMethod
        ? [`Preferred Contact: ${d.preferredContactMethod}`]
        : []),
    ];
    copyValue(lines.join('\n'), 'all-contacts');
  };

  const handleDownloadSvg = () => {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(d.clientId || client.id).toLowerCase()}-${qrMode}-qr.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadVcf = () => {
    const blob = new Blob([vCardPayload], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(d.clientId || client.id).toLowerCase()}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="max-w-6xl space-y-6">
      {/* Executive Dossier Header */}
      <div className="card-3d-static rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="cube-3d-dark h-14 w-14 rounded-2xl font-display font-bold text-lg flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-slate-900 truncate">
                  {name}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}
                >
                  {st}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums font-medium text-slate-700">
                  {d.clientId || 'No Client ID'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{d.clientType || 'Unspecified Type'}</span>
                {d.assignedEmployee && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-700 font-medium">
                      Staff: {d.assignedEmployee}
                    </span>
                  </>
                )}
                {d.preferredContactMethod && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-blue-700 font-medium">
                      Prefers {d.preferredContactMethod}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Inline Key Metrics */}
          <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-4 xl:pt-0 border-t xl:border-t-0 border-slate-200/70 shrink-0">
            <div className="xl:border-l xl:border-slate-200 xl:pl-5">
              <p className="text-xs text-slate-500 font-medium">Total Billed</p>
              <p className="mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold text-slate-900">
                {total ? `${currencyPrefix}${total.toFixed(2)}` : '—'}
              </p>
            </div>

            <div className="border-l border-slate-200 pl-4 sm:pl-5">
              <p className="text-xs text-slate-500 font-medium">Amount Due</p>
              <p
                className={`mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold ${
                  total > 0 && due > 0
                    ? 'text-amber-700'
                    : total > 0 && due <= 0
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                }`}
              >
                {total ? `${currencyPrefix}${due.toFixed(2)}` : '—'}
              </p>
            </div>

            <div className="border-l border-slate-200 pl-4 sm:pl-5">
              <p className="text-xs text-slate-500 font-medium">Completion</p>
              <p className="mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold text-blue-700">
                {pct}%
              </p>
            </div>
          </div>
        </div>

        {/* Instant Contact Action Strip */}
        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-200/70">
          {primaryPhone ? (
            <a
              href={`tel:${normalizeTel(primaryPhone)}`}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
            >
              <Phone className="h-3.5 w-3.5" />
              Call {primaryPhone}
            </a>
          ) : null}

          {whatsappPhone ? (
            <a
              href={`https://wa.me/${normalizeWhatsApp(whatsappPhone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-emerald inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          ) : null}

          {primaryEmail ? (
            <a
              href={`mailto:${primaryEmail}`}
              className="btn-3d-dark inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
            >
              <Mail className="h-3.5 w-3.5" />
              Email Client
            </a>
          ) : null}

          <button
            type="button"
            onClick={handleCopyAllContacts}
            className="btn-3d-surface inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
          >
            {copiedKey === 'all-contacts' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied All Contacts
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                Copy All Contact Info
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onJumpToSection(1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors ml-auto"
          >
            Edit Contact Info
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Complete Contact Information Hub (All Channels on One Card) */}
      <section className="card-3d-static rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200/70">
          <div className="flex items-center gap-2.5">
            <span className="cube-3d-blue h-9 w-9 rounded-xl inline-flex items-center justify-center shrink-0">
              <Phone className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Complete Contact Information
              </h3>
              <p className="text-xs text-slate-500">
                Every phone number, WhatsApp, email, website, and office/residential address on file
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onJumpToSection(1)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            Update Contacts <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Column 1: Phones & Messaging */}
          <div className="well-3d rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Phone className="h-3.5 w-3.5 text-blue-600" />
              Phones & Messaging
            </div>
            {phoneItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">No phone numbers saved yet.</p>
            ) : (
              <div className="space-y-2">
                {phoneItems.map((item) => {
                  const key = `phone-${item.label}`;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {item.label}
                        </p>
                        <p className="font-mono tabular-nums text-xs font-semibold text-slate-900 truncate">
                          {item.value}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.kind === 'wa' ? (
                          <a
                            href={`https://wa.me/${normalizeWhatsApp(item.value)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open WhatsApp"
                            className="p-1.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        ) : item.kind === 'tel' ? (
                          <a
                            href={`tel:${normalizeTel(item.value)}`}
                            title={`Call ${item.value}`}
                            className="p-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => copyValue(item.value!, key)}
                          title="Copy"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          {copiedKey === key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Email & Web */}
          <div className="well-3d rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Mail className="h-3.5 w-3.5 text-indigo-600" />
              Email & Websites
            </div>
            {emailWebItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">No emails or websites saved yet.</p>
            ) : (
              <div className="space-y-2">
                {emailWebItems.map((item) => {
                  const key = `ew-${item.label}`;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {item.label}
                        </p>
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {item.value}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.kind === 'email' ? (
                          <a
                            href={`mailto:${item.value}`}
                            title={`Email ${item.value}`}
                            className="p-1.5 rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <a
                            href={normalizeUrl(item.value)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open website"
                            className="p-1.5 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                          >
                            <Globe className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => copyValue(item.value!, key)}
                          title="Copy"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          {copiedKey === key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 3: Addresses & Location */}
          <div className="well-3d rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              Addresses & Location
            </div>
            {addressItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">No addresses saved yet.</p>
            ) : (
              <div className="space-y-2">
                {addressItems.map((item) => {
                  const key = `addr-${item.label}`;
                  return (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-2 rounded-lg bg-white border border-slate-200/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-800 leading-relaxed break-words">
                          {item.value}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue(item.value!, key)}
                        title="Copy address"
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                      >
                        {copiedKey === key ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Compliance & Operations Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <section className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-indigo h-8 w-8 rounded-xl inline-flex items-center justify-center shrink-0">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-display text-xs font-semibold text-slate-900">
                Company & Registration
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onJumpToSection(4)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Edit <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <SummaryRow label="Company" value={d.companyName} />
          <SummaryRow label="Business Type" value={d.businessType} />
          <SummaryRow label="RJSC No." value={d.rjscNumber} mono />
          <SummaryRow label="Reg. Date" value={d.companyRegistrationDate} mono />
          <SummaryRow label="Trade License" value={d.tradeLicenseNumber} mono />
          <SummaryRow label="TL Expiry" value={d.tradeLicenseExpiryDate} mono />
        </section>

        <section className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-emerald h-8 w-8 rounded-xl inline-flex items-center justify-center shrink-0">
                <FileCheck2 className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-display text-xs font-semibold text-slate-900">Tax & VAT</h3>
            </div>
            <button
              type="button"
              onClick={() => onJumpToSection(6)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Edit <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <SummaryRow label="TIN" value={d.tinNumber} mono />
          <SummaryRow label="Tax Return" value={d.taxReturnStatus} />
          <SummaryRow label="Assessment Year" value={d.taxAssessmentYear} mono />
          <SummaryRow label="BIN" value={d.binNumber} mono />
          <SummaryRow label="VAT Return" value={d.vatReturnStatus} />
          <SummaryRow label="VAT Amount" value={d.vatAmount} mono />
        </section>

        <section className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-amber h-8 w-8 rounded-xl inline-flex items-center justify-center shrink-0">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-display text-xs font-semibold text-slate-900">Payment</h3>
            </div>
            <button
              type="button"
              onClick={() => onJumpToSection(11)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Edit <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <SummaryRow label="Total Amount" value={total ? total.toFixed(2) : ''} mono />
          <SummaryRow label="Collected" value={d.collectedAmount} mono />
          <SummaryRow label="Due" value={total ? due.toFixed(2) : ''} mono />
          <SummaryRow label="Status" value={d.paymentStatus} />
          <SummaryRow label="Method" value={d.paymentMethod} />
          <SummaryRow label="Payment Date" value={d.paymentDate} mono />
          {d.balance && (
            <SummaryRow label="Source Balance" value={`${currencyPrefix}${d.balance}`} mono />
          )}
          {d.overdue && (
            <SummaryRow label="Source Overdue" value={`${currencyPrefix}${d.overdue}`} mono />
          )}
        </section>

        <section className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-blue h-8 w-8 rounded-xl inline-flex items-center justify-center shrink-0">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-display text-xs font-semibold text-slate-900">Follow-up</h3>
            </div>
            <button
              type="button"
              onClick={() => onJumpToSection(12)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Edit <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <SummaryRow label="First Contact" value={d.firstContactDate} mono />
          <SummaryRow label="Last Contact" value={d.lastContactDate} mono />
          <SummaryRow label="Next Follow-up" value={d.nextFollowUpDate} mono />
          <SummaryRow label="Renewal Date" value={d.upcomingRenewalDate} mono />
          <SummaryRow label="Next Appointment" value={d.nextAppointmentDate} mono />
          <SummaryRow label="Preferred Contact" value={d.preferredContactMethod} />
        </section>

        <section className="card-3d rounded-2xl p-5 md:col-span-2 xl:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="cube-3d-dark h-8 w-8 rounded-xl inline-flex items-center justify-center shrink-0">
                <ClipboardCheck className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-display text-xs font-semibold text-slate-900">
                Profile Completeness & Service Status
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onJumpToSection(10)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Edit <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mb-4">
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
              <strong className="text-slate-900">{filled}</strong> of {TOTAL_FIELDS} fields filled ·{' '}
              <strong className="text-slate-900">{pct}%</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
            <div>
              <SummaryRow label="Service" value={d.serviceName} />
              <SummaryRow label="File Status" value={d.fileStatus} />
            </div>
            <div>
              <SummaryRow label="Submission" value={d.submissionStatus} />
              <SummaryRow label="Reg. Date" value={d.clientRegistrationDate} mono />
            </div>
          </div>

          {d.documentFolderLink && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Document Folder</span>
              <a
                href={normalizeUrl(d.documentFolderLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
              >
                Open Folder <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </section>
      </div>

      {/* Client Profile QR Code Section */}
      <section className="card-3d-static rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200/70">
          <div className="flex items-center gap-2.5">
            <span className="cube-3d-dark h-9 w-9 rounded-xl inline-flex items-center justify-center shrink-0">
              <QrCode className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Profile QR Code & vCard
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Scan with any phone camera to save this client&apos;s contact directly or open their profile link.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setQrMode('vcard');
                setCopiedKey(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                qrMode === 'vcard'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Contact className="h-3.5 w-3.5" />
              vCard Contact
            </button>
            <button
              type="button"
              onClick={() => {
                setQrMode('deeplink');
                setCopiedKey(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                qrMode === 'deeplink'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Profile Link
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div
            ref={qrContainerRef}
            className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs"
          >
            <QRCodeSVG
              value={activeQrPayload}
              size={144}
              level="M"
              bgColor="#ffffff"
              fgColor="#0f172a"
              includeMargin
            />
          </div>

          <div className="flex-1 min-w-0 space-y-3 w-full">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                {qrMode === 'vcard' ? 'Encoded vCard 3.0 Contact' : 'Encoded Profile Deep-Link'}
              </p>
              <pre className="mt-1.5 max-h-24 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-mono text-slate-600 whitespace-pre-wrap break-all">
                {activeQrPayload}
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyValue(activeQrPayload, 'qr-payload')}
                className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
              >
                {copiedKey === 'qr-payload' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {qrMode === 'vcard' ? 'Copy vCard' : 'Copy Link'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="btn-3d-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download QR (SVG)
              </button>

              {qrMode === 'vcard' && (
                <button
                  type="button"
                  onClick={handleDownloadVcf}
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Contact className="h-3.5 w-3.5" />
                  Save .vcf Contact
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
