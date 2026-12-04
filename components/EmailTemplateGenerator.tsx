'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, FileText, Mail, RotateCcw } from 'lucide-react';
import { ClientData, todayStr } from '@/lib/client-schema';

interface EmailTemplateGeneratorProps {
  data: ClientData;
  onFieldChange: (key: string, value: string) => void;
}

type TemplateId =
  | 'pending-docs'
  | 'payment-reminder'
  | 'renewal-notice'
  | 'return-submitted'
  | 'appointment';

interface EmailTemplateOption {
  id: TemplateId;
  label: string;
}

const TEMPLATE_OPTIONS: EmailTemplateOption[] = [
  { id: 'pending-docs', label: 'Document Request' },
  { id: 'payment-reminder', label: 'Payment Reminder' },
  { id: 'renewal-notice', label: 'Upcoming Renewal Notice' },
  { id: 'return-submitted', label: 'Tax / VAT Return Confirmation' },
  { id: 'appointment', label: 'Appointment Confirmation' },
];

function buildEmailContent(
  templateId: TemplateId,
  data: ClientData
): { subject: string; body: string } {
  const recipientName = (data.fullName || data.clientName || 'Valued Client').trim();
  const companyLine = data.companyName ? ` (${data.companyName})` : '';
  const clientIdRef = data.clientId ? ` [${data.clientId}]` : '';
  const service = data.serviceName || 'tax and compliance services';
  const year = data.assessmentYear || data.taxAssessmentYear || data.financialYear || '';
  const yearPhrase = year ? ` for ${year}` : '';
  const signer = data.assignedPerson || data.assignedEmployee || 'Client Services Team';
  const currency = data.currency ? `${data.currency} ` : '';

  switch (templateId) {
    case 'pending-docs': {
      const docs = data.pendingDocuments?.trim()
        ? data.pendingDocuments.trim()
        : '- Updated bank statements\n- Supporting income & expense vouchers\n- Copy of valid Trade License / NID (if applicable)';
      const followUp = data.nextFollowUpDate
        ? ` by ${data.nextFollowUpDate}`
        : ' at your earliest convenience';

      return {
        subject: `Pending Documents Required${yearPhrase} — ${data.clientName || recipientName}${clientIdRef}`,
        body: [
          `Dear ${recipientName},`,
          '',
          `We hope this message finds you well. Regarding your ${service}${yearPhrase}${companyLine}, we still need the following documents to proceed without delay:`,
          '',
          docs,
          '',
          `Kindly share these items${followUp} so we can complete your filing on schedule.`,
          '',
          'Please reply to this email or contact us if you have any questions.',
          '',
          'Best regards,',
          signer,
        ].join('\n'),
      };
    }

    case 'payment-reminder': {
      const total = data.totalAmount ? `${currency}${data.totalAmount}` : 'as invoiced';
      const collected = data.collectedAmount ? `${currency}${data.collectedAmount}` : `${currency}0.00`;
      const due = data.amountDue ? `${currency}${data.amountDue}` : 'the remaining balance';

      return {
        subject: `Payment Reminder: ${service}${clientIdRef}`,
        body: [
          `Dear ${recipientName},`,
          '',
          `This is a friendly reminder regarding the outstanding balance for ${service}${companyLine}:`,
          '',
          `- Total Fee: ${total}`,
          `- Amount Received: ${collected}`,
          `- Balance Due: ${due}`,
          data.paymentMethod ? `- Preferred / Recorded Method: ${data.paymentMethod}` : null,
          '',
          'Please let us know once the payment has been processed, or share your transaction reference so we can issue your receipt.',
          '',
          'Thank you for your continued trust.',
          '',
          'Best regards,',
          signer,
        ]
          .filter((line) => line !== null)
          .join('\n'),
      };
    }

    case 'renewal-notice': {
      const renewalDate =
        data.upcomingRenewalDate || data.tradeLicenseExpiryDate || 'the upcoming deadline';
      const licenseRef = data.tradeLicenseNumber
        ? ` (Trade License No: ${data.tradeLicenseNumber})`
        : '';

      return {
        subject: `Upcoming Renewal Reminder${companyLine}${clientIdRef}`,
        body: [
          `Dear ${recipientName},`,
          '',
          `Our records indicate that your compliance / license renewal${licenseRef} is due on ${renewalDate}.`,
          '',
          'To avoid late fees or interruptions, please confirm if you would like us to initiate the renewal process and share any updated supporting documents.',
          '',
          'We are happy to schedule a quick call to review the checklist with you.',
          '',
          'Best regards,',
          signer,
        ].join('\n'),
      };
    }

    case 'return-submitted': {
      const subDate = data.taxReturnSubmissionDate || data.submissionDate || todayStr();
      const ack = data.taxReturnAckNumber || data.ackReferenceNumber || 'Pending reference number';

      return {
        subject: `Submission Confirmation${yearPhrase} — ${data.clientName || recipientName}${clientIdRef}`,
        body: [
          `Dear ${recipientName},`,
          '',
          `We are pleased to confirm that your ${service}${yearPhrase}${companyLine} has been submitted.`,
          '',
          `- Submission Date: ${subDate}`,
          `- Acknowledgement / Reference: ${ack}`,
          data.tinNumber ? `- TIN: ${data.tinNumber}` : null,
          data.binNumber ? `- BIN: ${data.binNumber}` : null,
          '',
          'A copy of your acknowledgement receipt and filed documents will be archived in your client folder. Please reach out if you need an additional copy.',
          '',
          'Best regards,',
          signer,
        ]
          .filter((line) => line !== null)
          .join('\n'),
      };
    }

    case 'appointment': {
      const apptDate = data.nextAppointmentDate || data.nextFollowUpDate || 'our upcoming session';
      const channel = data.preferredContactMethod || 'phone or office meeting';

      return {
        subject: `Appointment Confirmation: ${apptDate}${clientIdRef}`,
        body: [
          `Dear ${recipientName},`,
          '',
          `This is to confirm our upcoming meeting regarding ${service}${companyLine} scheduled for ${apptDate} (${channel}).`,
          '',
          'If you need to reschedule or would like us to prepare specific documents ahead of our discussion, please reply to this email.',
          '',
          'Looking forward to speaking with you.',
          '',
          'Best regards,',
          signer,
        ].join('\n'),
      };
    }
  }
}

export function EmailTemplateGenerator({ data, onFieldChange }: EmailTemplateGeneratorProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('pending-docs');
  const [customEdits, setCustomEdits] = useState<{
    templateId: TemplateId;
    to?: string;
    subject?: string;
    body?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [loggedNote, setLoggedNote] = useState(false);

  const generated = useMemo(
    () => buildEmailContent(selectedTemplate, data),
    [selectedTemplate, data]
  );

  const defaultTo = (data.primaryEmail || data.companyEmail || '').trim();
  const isEditedForCurrent = customEdits?.templateId === selectedTemplate;

  const toValue = isEditedForCurrent && customEdits?.to !== undefined ? customEdits.to : defaultTo;
  const subjectValue =
    isEditedForCurrent && customEdits?.subject !== undefined
      ? customEdits.subject
      : generated.subject;
  const bodyValue =
    isEditedForCurrent && customEdits?.body !== undefined ? customEdits.body : generated.body;

  const hasCustomEdits =
    isEditedForCurrent &&
    (customEdits?.to !== undefined ||
      customEdits?.subject !== undefined ||
      customEdits?.body !== undefined);

  const handleSelectTemplate = (id: TemplateId) => {
    setSelectedTemplate(id);
    setCustomEdits(null);
    setCopied(false);
    setLoggedNote(false);
  };

  const handleCopyEmail = async () => {
    const fullText = `Subject: ${subjectValue}\n\n${bodyValue}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullText);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } finally {
        ta.remove();
      }
    }
  };

  const handleLogToNotes = () => {
    const templateLabel =
      TEMPLATE_OPTIONS.find((t) => t.id === selectedTemplate)?.label || 'Email';
    const entry = `[${todayStr()}] ${templateLabel} — Subject: "${subjectValue}"${
      toValue ? ` (To: ${toValue})` : ''
    }`;
    const existing = (data.communicationNotes || '').trim();
    const updatedNotes = existing ? `${entry}\n${existing}` : entry;
    onFieldChange('communicationNotes', updatedNotes);
    setLoggedNote(true);
    setTimeout(() => setLoggedNote(false), 2000);
  };

  const mailtoHref = `mailto:${encodeURIComponent(toValue)}?subject=${encodeURIComponent(
    subjectValue
  )}&body=${encodeURIComponent(bodyValue)}`;

  return (
    <section className="mt-8 pt-6 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Email Template Generator
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Pre-fills common client messages using this profile&apos;s contact, service, tax, and
            payment details.
          </p>
        </div>

        {hasCustomEdits && (
          <button
            type="button"
            onClick={() => setCustomEdits(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Template
          </button>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        {/* Template Type Selector */}
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-2">Template Type</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* To & Subject */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email-tpl-to" className="text-xs font-semibold text-slate-600">
              Recipient Email
            </label>
            <input
              id="email-tpl-to"
              type="email"
              value={toValue}
              placeholder="client@example.com"
              onChange={(e) =>
                setCustomEdits((prev) => ({
                  ...(prev?.templateId === selectedTemplate ? prev : {}),
                  templateId: selectedTemplate,
                  to: e.target.value,
                }))
              }
              className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email-tpl-subject" className="text-xs font-semibold text-slate-600">
              Subject Line
            </label>
            <input
              id="email-tpl-subject"
              type="text"
              value={subjectValue}
              onChange={(e) =>
                setCustomEdits((prev) => ({
                  ...(prev?.templateId === selectedTemplate ? prev : {}),
                  templateId: selectedTemplate,
                  subject: e.target.value,
                }))
              }
              className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email-tpl-body" className="text-xs font-semibold text-slate-600">
            Message Body
          </label>
          <textarea
            id="email-tpl-body"
            rows={9}
            value={bodyValue}
            onChange={(e) =>
              setCustomEdits((prev) => ({
                ...(prev?.templateId === selectedTemplate ? prev : {}),
                templateId: selectedTemplate,
                body: e.target.value,
              }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 leading-relaxed resize-y focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied to Clipboard
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy to Clipboard
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogToNotes}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loggedNote ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Logged to Notes
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5" />
                Log to Communication Notes
              </>
            )}
          </button>

          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Mail className="h-3.5 w-3.5" />
            Open in Email App
          </a>
        </div>
      </div>
    </section>
  );
}
