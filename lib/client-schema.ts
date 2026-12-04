export type FieldType =
  | 'text'
  | 'select'
  | 'date'
  | 'tel'
  | 'email'
  | 'textarea'
  | 'number'
  | 'password'
  | 'calc';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string;
}

export interface SectionDef {
  id: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

export type ClientData = Record<string, string>;

export interface ClientRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
  data: ClientData;
}

const f = (
  key: string,
  label: string,
  type: FieldType = 'text',
  options?: string[],
  placeholder?: string
): FieldDef => ({
  key,
  label,
  type,
  options,
  placeholder,
});

export const EXTRA_FIELDS: FieldDef[] = [
  f('sourceId', 'Source Record ID'),
  f('currency', 'Currency'),
  f('balance', 'Source Balance', 'number'),
  f('overdue', 'Source Overdue', 'number'),
  f('fax', 'Fax'),
  f('tollFree', 'Toll Free'),
  f('shippingAddress1', 'Shipping Address 1'),
  f('shippingAddress2', 'Shipping Address 2'),
  f('shippingCity', 'Shipping City'),
  f('shippingProvince', 'Shipping Province'),
  f('shippingCountry', 'Shipping Country'),
  f('shippingPostalCode', 'Shipping Postal Code'),
  f('shipToContact', 'Ship To Contact'),
  f('shipToPhone', 'Ship To Phone'),
  f('deliveryInstructions', 'Delivery Instructions', 'textarea'),
];

export const SECTIONS: SectionDef[] = [
  {
    id: 'basic',
    title: 'Client Basic Information',
    fields: [
      f('clientId', 'Client ID'),
      f('serialNumber', 'Serial Number'),
      f('clientName', 'Client Name'),
      f('clientType', 'Client Type', 'select', ['Individual', 'Company', 'Partnership', 'Other']),
      f('clientCategory', 'Client Category'),
      f('clientStatus', 'Client Status', 'select', ['New', 'Active', 'Inactive']),
      f('referredBy', 'Referred By'),
      f('clientBy', 'Client By'),
      f('assignedEmployee', 'Assigned Employee'),
      f('clientRegistrationDate', 'Client Registration Date', 'date'),
    ],
  },
  {
    id: 'contact',
    title: 'Contact Information',
    fields: [
      f('primaryMobile', 'Primary Mobile Number', 'tel'),
      f('secondaryMobile', 'Secondary Mobile Number', 'tel'),
      f('whatsappNumber', 'WhatsApp Number', 'tel'),
      f('primaryEmail', 'Primary Email Address', 'email'),
      f('secondaryEmail', 'Secondary Email Address', 'email'),
      f('website', 'Website'),
      f('residentialAddress', 'Residential Address', 'textarea'),
      f('permanentAddress', 'Permanent Address', 'textarea'),
      f('presentAddress', 'Present Address', 'textarea'),
      f('district', 'District'),
      f('area', 'Area'),
      f('postalCode', 'Postal Code'),
    ],
  },
  {
    id: 'personal',
    title: 'Personal Information',
    fields: [
      f('fullName', 'Full Name'),
      f('fatherName', "Father's Name"),
      f('motherName', "Mother's Name"),
      f('husbandName', "Husband's Name (If Applicable)"),
      f('dob', 'Date of Birth', 'date'),
      f('gender', 'Gender', 'select', ['Male', 'Female', 'Other']),
      f('nationality', 'Nationality'),
      f('nidNumber', 'NID Number'),
      f('passportNumber', 'Passport Number'),
      f('passportExpiry', 'Passport Expiry Date', 'date'),
      f('designation', 'Designation / Profession'),
    ],
  },
  {
    id: 'company',
    title: 'Company Information',
    fields: [
      f('companyName', 'Company Name'),
      f('entityName', 'Entity Name'),
      f('businessType', 'Business Type'),
      f('businessNature', 'Business Nature'),
      f('companyEstablishmentDate', 'Company Establishment Date', 'date'),
      f('companyOfficeAddress', 'Company Office Address', 'textarea'),
      f('registeredOfficeAddress', 'Registered Office Address', 'textarea'),
      f('branchOfficeAddress', 'Branch Office Address', 'textarea'),
      f('companyEmail', 'Company Email', 'email'),
      f('companyMobile', 'Company Mobile Number', 'tel'),
      f('companyWebsite', 'Company Website'),
      f('numberOfDirectors', 'Number of Directors / Partners', 'number'),
    ],
  },
  {
    id: 'rjsc',
    title: 'RJSC & Company Registration',
    fields: [
      f('rjscNumber', 'RJSC Registration Number'),
      f('companyRegistrationDate', 'Company Registration Date', 'date'),
      f('registrationType', 'Registration Type'),
      f('companyRegistrationStatus', 'Company Registration Status', 'select', [
        'Active',
        'Under Process',
        'Closed',
        'Other',
      ]),
      f('authorizedCapital', 'Authorized Capital', 'number'),
      f('paidUpCapital', 'Paid-up Capital', 'number'),
      f('unpaidCapital', 'Unpaid Capital', 'number'),
      f('totalShares', 'Total Number of Shares', 'number'),
      f('shareholderName', 'Shareholder Name'),
      f('shareholderNid', 'Shareholder NID / Passport'),
      f('shareQuantity', 'Share Quantity', 'number'),
      f('shareholdingPercentage', 'Shareholding Percentage (%)', 'number'),
      f('pricePerShare', 'Price Per Share', 'number'),
      f('directorName', 'Director Name'),
      f('directorDesignation', 'Director Designation'),
    ],
  },
  {
    id: 'trade-license',
    title: 'Trade License Information',
    fields: [
      f('tradeLicenseNumber', 'Trade License Number'),
      f('issuingAuthority', 'Issuing Authority'),
      f('tradeLicenseIssueDate', 'Trade License Issue Date', 'date'),
      f('tradeLicenseExpiryDate', 'Trade License Expiry Date', 'date'),
      f('tradeLicenseRenewalDate', 'Trade License Renewal Date', 'date'),
      f('businessAddress', 'Business Address', 'textarea'),
      f('tradeLicenseStatus', 'Trade License Status', 'select', [
        'Valid',
        'Expired',
        'Under Renewal',
        'Cancelled',
      ]),
    ],
  },
  {
    id: 'tin-tax',
    title: 'TIN / Income Tax',
    fields: [
      f('tinNumber', 'TIN / e-TIN Number'),
      f('tinRegistrationDate', 'TIN Registration Date', 'date'),
      f('taxCircle', 'Tax Circle'),
      f('taxZone', 'Tax Zone'),
      f('taxpayerCategory', 'Taxpayer Category'),
      f('taxAssessmentYear', 'Tax Assessment Year'),
      f('previousYearTaxableIncome', "Previous Year's Taxable Income", 'number'),
      f('totalIncome', 'Total Income', 'number'),
      f('netWealth', 'Net Wealth / Net Asset', 'number'),
      f('investmentForRebate', 'Investment for Rebate', 'number'),
      f('taxPaid', 'Tax Paid', 'number'),
      f('taxReturnSubmissionDate', 'Tax Return Submission Date', 'date'),
      f('taxReturnAckNumber', 'Tax Return Acknowledgement Number'),
      f('taxReturnStatus', 'Tax Return Status', 'select', [
        'Submitted',
        'Not Submitted',
        'Pending',
        'Late Submitted',
      ]),
      f('taxReturnFilingNote', 'Tax Return Filing Note', 'textarea'),
    ],
  },
  {
    id: 'vat-bin',
    title: 'VAT / BIN Information',
    fields: [
      f('binNumber', 'BIN Number'),
      f('vatRegistrationType', 'VAT Registration Type'),
      f('vatRegistrationDate', 'VAT Registration Date', 'date'),
      f('vatAuthority', 'VAT Authority'),
      f('vatOfficeCircle', 'VAT Office / Circle'),
      f('vatUserId', 'VAT User ID'),
      f('vatReturnPeriod', 'VAT Return Period'),
      f('vatReturnSubmissionDate', 'VAT Return Submission Date', 'date'),
      f('vatAmount', 'VAT Amount', 'number'),
      f('vatPaymentStatus', 'VAT Payment Status', 'select', ['Paid', 'Unpaid', 'Partially Paid']),
      f('vatReturnStatus', 'VAT Return Status', 'select', ['Submitted', 'Not Submitted', 'Pending']),
      f('vatLastUpdatedDate', 'Last Updated Date', 'date'),
      f('vatRemarks', 'VAT Remarks', 'textarea'),
    ],
  },
  {
    id: 'login',
    title: 'Login & Account',
    fields: [
      f('tinPortalUserId', 'TIN Portal User ID'),
      f('vatPortalUserId', 'VAT Portal User ID'),
      f('rjscPortalUserId', 'RJSC Portal User ID'),
      f('ereturnPassword', 'eReturn Password', 'password'),
      f('vatPortalPassword', 'VAT Portal Password', 'password'),
      f('rjscPortalPassword', 'RJSC Portal Password', 'password'),
      f('recoveryEmail', 'Account Recovery Email', 'email'),
      f('recoveryMobile', 'Account Recovery Mobile', 'tel'),
      f('lastLoginVerificationDate', 'Last Login / Verification Date', 'date'),
    ],
  },
  {
    id: 'documents',
    title: 'Document Management',
    fields: [
      f('docClientPhoto', 'Client Photograph', 'text', undefined, 'Link / file name / note'),
      f('docNid', 'NID Copy', 'text', undefined, 'Link / file name / note'),
      f('docPassport', 'Passport Copy', 'text', undefined, 'Link / file name / note'),
      f('docTinCertificate', 'TIN Certificate', 'text', undefined, 'Link / file name / note'),
      f('docBinCertificate', 'BIN Certificate', 'text', undefined, 'Link / file name / note'),
      f('docTradeLicense', 'Trade License Copy', 'text', undefined, 'Link / file name / note'),
      f('docIncorporation', 'Incorporation Certificate', 'text', undefined, 'Link / file name / note'),
      f('docMoa', 'Memorandum of Association (MOA)', 'text', undefined, 'Link / file name / note'),
      f('docAoa', 'Articles of Association (AOA)', 'text', undefined, 'Link / file name / note'),
      f('docFormXii', 'Form XII', 'text', undefined, 'Link / file name / note'),
      f('docShareholder', 'Shareholder Documents', 'text', undefined, 'Link / file name / note'),
      f('docPrevTaxReturn', 'Previous Tax Return Copy', 'text', undefined, 'Link / file name / note'),
      f('docFinancials', 'Financial Statements', 'text', undefined, 'Link / file name / note'),
      f('docBankStatement', 'Bank Statement', 'text', undefined, 'Link / file name / note'),
      f('docOther', 'Other Supporting Documents', 'textarea'),
      f('documentFolderLink', 'Document Folder Link'),
    ],
  },
  {
    id: 'tax-service',
    title: 'Tax Return & Service Management',
    fields: [
      f('serviceName', 'Service Name'),
      f('serviceCategory', 'Service Category'),
      f('financialYear', 'Financial Year'),
      f('assessmentYear', 'Assessment Year'),
      f('assignedPerson', 'Assigned Person'),
      f('fileFolderName', 'File / Folder Name'),
      f('fileStatus', 'File Status', 'select', ['Open', 'In Progress', 'Completed', 'On Hold']),
      f('submissionStatus', 'Submission Status', 'select', ['Submitted', 'Not Submitted', 'Pending']),
      f('submissionDate', 'Submission Date', 'date'),
      f('ackReferenceNumber', 'Acknowledgement / Reference Number'),
      f('taxFileNote', 'Tax File Note', 'textarea'),
      f('pendingDocuments', 'Pending Documents', 'textarea'),
      f('nextFollowUpDate', 'Next Follow-up Date', 'date'),
      f('lastFollowUpDate', 'Last Follow-up Date', 'date'),
      f('serviceRemarks', 'Remarks', 'textarea'),
    ],
  },
  {
    id: 'payment',
    title: 'Payment & Financial',
    fields: [
      f('serviceCharge', 'Service Charge', 'number'),
      f('governmentFee', 'Government Fee', 'number'),
      f('vatAdditionalCharge', 'VAT / Additional Charge', 'number'),
      f('discount', 'Discount', 'number'),
      f('totalAmount', 'Total Amount (auto)', 'calc'),
      f('collectedAmount', 'Collected Amount', 'number'),
      f('amountDue', 'Amount Due (auto)', 'calc'),
      f('paymentMethod', 'Payment Method', 'select', [
        'Cash',
        'Bank Transfer',
        'Cheque',
        'bKash',
        'Nagad',
        'Card',
        'Other',
      ]),
      f('transactionId', 'Transaction ID'),
      f('paymentDate', 'Payment Date', 'date'),
      f('paymentStatus', 'Payment Status', 'select', ['Paid', 'Partial', 'Unpaid', 'Refunded']),
      f('paymentReceipt', 'Payment Receipt'),
      f('refundAmount', 'Refund Amount (If Applicable)', 'number'),
    ],
  },
  {
    id: 'relationship',
    title: 'Relationship & Follow-up',
    fields: [
      f('firstContactDate', 'First Contact Date', 'date'),
      f('lastContactDate', 'Last Contact Date', 'date'),
      f('preferredContactMethod', 'Preferred Contact Method', 'select', [
        'Phone',
        'Mobile',
        'WhatsApp',
        'Email',
        'SMS',
        'In Person',
      ]),
      f('communicationNotes', 'Client Communication Notes', 'textarea'),
      f('pendingTasks', 'Pending Tasks', 'textarea'),
      f('upcomingRenewalDate', 'Upcoming Renewal Date', 'date'),
      f('nextAppointmentDate', 'Next Appointment Date', 'date'),
      f('clientFeedback', 'Client Feedback', 'textarea'),
      f('internalRemarks', 'Internal Remarks', 'textarea'),
    ],
  },
  {
    id: 'imported',
    title: 'Imported / Source Data',
    description:
      'Additional fields captured from CSV imports (e.g. customers.csv). Preserved alongside the 157 core compliance fields for reference.',
    fields: EXTRA_FIELDS,
  },
];

export const ALL_FIELDS: FieldDef[] = SECTIONS.flatMap((s) => s.fields);
export const TOTAL_FIELDS = ALL_FIELDS.length;
export const PAYMENT_KEYS = new Set([
  'serviceCharge',
  'governmentFee',
  'vatAdditionalCharge',
  'discount',
  'collectedAmount',
]);
export const STORAGE_KEY = 'clientDataManager.v2';
export const LEGACY_STORAGE_KEY = 'clientDataManager.v1';

export function uid(): string {
  return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? ''));
  return Number.isNaN(n) ? 0 : n;
}

export function recalcClientData(data: ClientData): ClientData {
  const next = { ...data };
  const total =
    toNum(next.serviceCharge) +
    toNum(next.governmentFee) +
    toNum(next.vatAdditionalCharge) -
    toNum(next.discount);
  next.totalAmount = total.toFixed(2);
  next.amountDue = (total - toNum(next.collectedAmount)).toFixed(2);
  return next;
}

export function displayName(c: ClientRecord): string {
  return (
    c.data.clientName ||
    c.data.companyName ||
    c.data.fullName ||
    c.data.clientId ||
    'Unnamed Client'
  ).trim();
}

export function nextClientId(clients: ClientRecord[]): string {
  let max = 0;
  for (const c of clients) {
    const m = /^CL-(\d+)$/.exec(c.data.clientId || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return 'CL-' + String(max + 1).padStart(4, '0');
}

export function countFilledFields(c: ClientRecord): number {
  return ALL_FIELDS.filter((fd) => {
    const v = c.data[fd.key];
    return v !== undefined && v !== null && String(v).trim() !== '';
  }).length;
}

export function getInitials(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();
  return initials || '?';
}

export interface ClientUpcomingAlert {
  hasAlert: boolean;
  renewalInDays: number | null;
  followUpInDays: number | null;
  soonestDays: number | null;
  label: string;
}

function parseLocalDateDaysDiff(dateStr: string | undefined, todayMidnightMs: number): number | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const targetMs = new Date(year, month - 1, day).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diffDays = Math.round((targetMs - todayMidnightMs) / 86400000);
  return diffDays >= 0 && diffDays <= 7 ? diffDays : null;
}

export function getClientUpcomingAlert(
  client: ClientRecord,
  referenceDate: Date = new Date()
): ClientUpcomingAlert {
  const todayMidnightMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  ).getTime();

  const renewalInDays = parseLocalDateDaysDiff(
    client.data.upcomingRenewalDate,
    todayMidnightMs
  );
  const followUpInDays = parseLocalDateDaysDiff(
    client.data.nextFollowUpDate,
    todayMidnightMs
  );

  if (renewalInDays === null && followUpInDays === null) {
    return {
      hasAlert: false,
      renewalInDays: null,
      followUpInDays: null,
      soonestDays: null,
      label: '',
    };
  }

  let soonestDays: number;
  let kind: 'Renewal' | 'Follow-up';

  if (renewalInDays !== null && (followUpInDays === null || renewalInDays <= followUpInDays)) {
    soonestDays = renewalInDays;
    kind = 'Renewal';
  } else {
    soonestDays = followUpInDays as number;
    kind = 'Follow-up';
  }

  const when = soonestDays === 0 ? 'Today' : `in ${soonestDays}d`;

  return {
    hasAlert: true,
    renewalInDays,
    followUpInDays,
    soonestDays,
    label: `${kind} ${when}`,
  };
}

/* =========================================================
   CSV PARSER (RFC 4180)
   ========================================================= */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else {
      if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field);
        field = '';
      } else if (c === '\r') {
        // skip CR
      } else if (c === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/* =========================================================
   CSV -> CLIENT DATA MAPPING
   ========================================================= */
export function mapCustomerRow(row: Record<string, string>): ClientData {
  const g = (k: string) => (row[k] ?? '').trim();
  const d: ClientData = {};
  const firstName = g('firstName');
  const lastName = g('lastName');
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const company = g('company');
  const mobile = g('mobile');
  const phone = g('phone');
  const primaryMobile = mobile || phone;
  const secondaryMobile = mobile && phone ? phone : '';
  const email = g('email');
  const website = g('website');

  const billingAddr = [
    g('billingAddress1'),
    g('billingAddress2'),
    g('billingCity'),
    g('billingProvince'),
    g('billingCountry'),
    g('billingPostalCode'),
  ]
    .filter(Boolean)
    .join(', ');

  const shippingAddr = [
    g('shippingAddress1'),
    g('shippingAddress2'),
    g('shippingCity'),
    g('shippingProvince'),
    g('shippingCountry'),
    g('shippingPostalCode'),
  ]
    .filter(Boolean)
    .join(', ');

  const created = g('createdAt');
  let regDate = todayStr();
  if (created) {
    const dt = new Date(created);
    if (!Number.isNaN(dt.getTime())) regDate = dt.toISOString().slice(0, 10);
  }

  const balance = parseFloat(g('balance')) || 0;
  const overdue = parseFloat(g('overdue')) || 0;

  d.clientName = company || fullName || primaryMobile || '';
  d.clientType = company ? 'Company' : 'Individual';
  const days = (Date.now() - new Date(regDate).getTime()) / 86400000;
  d.clientStatus = days <= 60 ? 'New' : 'Active';
  d.clientRegistrationDate = regDate;
  d.fullName = fullName;
  d.companyName = company;
  d.entityName = company;
  d.primaryMobile = primaryMobile;
  d.secondaryMobile = secondaryMobile;
  d.whatsappNumber = primaryMobile;
  d.primaryEmail = email;
  d.website = website;
  d.residentialAddress = billingAddr;
  d.permanentAddress = billingAddr;
  d.presentAddress = billingAddr;
  d.district = g('billingCity');
  d.area = g('billingProvince');
  d.postalCode = g('billingPostalCode');
  d.nationality = g('billingCountry');
  d.companyEmail = email;
  d.companyMobile = primaryMobile;
  d.companyWebsite = website;
  d.companyOfficeAddress = billingAddr;
  d.registeredOfficeAddress = billingAddr;
  d.branchOfficeAddress = shippingAddr;
  d.serviceCharge = balance ? String(balance) : '';
  d.collectedAmount = '';
  d.paymentStatus = balance > 0 ? 'Unpaid' : 'Paid';
  d.sourceId = g('id');
  d.currency = g('currency') || 'USD';
  d.balance = balance ? String(balance) : '';
  d.overdue = overdue ? String(overdue) : '';
  d.fax = g('fax');
  d.tollFree = g('tollFree');
  d.shippingAddress1 = g('shippingAddress1');
  d.shippingAddress2 = g('shippingAddress2');
  d.shippingCity = g('shippingCity');
  d.shippingProvince = g('shippingProvince');
  d.shippingCountry = g('shippingCountry');
  d.shippingPostalCode = g('shippingPostalCode');
  d.shipToContact = g('shipToContact');
  d.shipToPhone = g('shipToPhone');
  d.deliveryInstructions = g('deliveryInstructions');

  return recalcClientData(d);
}

export function mapGenericRow(row: Record<string, string>): ClientData {
  const d: ClientData = {};
  const norm = (k: string) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');

  // Support exact field labels exported by exportCSV as well as common aliases
  const labelToKey: Record<string, string> = {};
  for (const fd of ALL_FIELDS) {
    labelToKey[norm(fd.label)] = fd.key;
    labelToKey[norm(fd.key)] = fd.key;
  }

  const aliases: Record<string, string> = {
    ...labelToKey,
    clientid: 'clientId',
    clientname: 'clientName',
    name: 'clientName',
    company: 'companyName',
    companyname: 'companyName',
    firstname: 'firstName',
    lastname: 'lastName',
    fullname: 'fullName',
    email: 'primaryEmail',
    primaryemail: 'primaryEmail',
    emailaddress: 'primaryEmail',
    phone: 'primaryMobile',
    mobile: 'primaryMobile',
    primarymobile: 'primaryMobile',
    phonenumber: 'primaryMobile',
    secondarymobile: 'secondaryMobile',
    whatsapp: 'whatsappNumber',
    website: 'website',
    address: 'presentAddress',
    billingaddress: 'presentAddress',
    presentaddress: 'presentAddress',
    residentialaddress: 'residentialAddress',
    permanentaddress: 'permanentAddress',
    city: 'district',
    district: 'district',
    area: 'area',
    postalcode: 'postalCode',
    zip: 'postalCode',
    country: 'nationality',
    nationality: 'nationality',
    nid: 'nidNumber',
    nidnumber: 'nidNumber',
    passport: 'passportNumber',
    passportnumber: 'passportNumber',
    tin: 'tinNumber',
    tinnumber: 'tinNumber',
    bin: 'binNumber',
    binnumber: 'binNumber',
    status: 'clientStatus',
    clientstatus: 'clientStatus',
    type: 'clientType',
    clienttype: 'clientType',
    createdat: 'clientRegistrationDate',
    registrationdate: 'clientRegistrationDate',
    date: 'clientRegistrationDate',
    notes: 'communicationNotes',
    remarks: 'internalRemarks',
  };

  for (const k of Object.keys(row)) {
    const n = norm(k);
    const target = aliases[n];
    if (target) {
      d[target] = row[k];
    }
    if (n === 'id' || n === 'recordid') {
      d.sourceId = row[k];
    }
  }

  if (d.firstName || d.lastName) {
    const combined = [d.firstName, d.lastName].filter(Boolean).join(' ').trim();
    if (!d.fullName && combined) d.fullName = combined;
    delete d.firstName;
    delete d.lastName;
  }

  if (d.clientRegistrationDate) {
    const dt = new Date(d.clientRegistrationDate);
    if (!Number.isNaN(dt.getTime())) {
      d.clientRegistrationDate = dt.toISOString().slice(0, 10);
    }
  }
  if (!d.clientType) d.clientType = d.companyName ? 'Company' : 'Individual';
  if (!d.clientStatus) d.clientStatus = 'Active';
  if (!d.clientName) d.clientName = d.companyName || d.fullName || d.primaryMobile || '';

  return recalcClientData(d);
}

export function importClientsFromText(
  text: string,
  fileName: string,
  existing: ClientRecord[]
): { nextClients: ClientRecord[]; added: number; skipped: number } {
  const trimmed = text.trim();
  const isJson =
    fileName.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('[') ||
    trimmed.startsWith('{');

  const nextClients = [...existing];
  let added = 0;
  let skipped = 0;

  if (isJson) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (!Array.isArray(arr) || !arr.length) {
      throw new Error('Expected a JSON array of client records.');
    }
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const rawData =
        item.data && typeof item.data === 'object'
          ? (item.data as Record<string, unknown>)
          : (item as Record<string, unknown>);
      const data: ClientData = {};
      for (const [k, v] of Object.entries(rawData)) {
        if (v !== undefined && v !== null && typeof v !== 'object') {
          data[k] = String(v);
        }
      }
      if (data.sourceId && nextClients.some((c) => c.data.sourceId === data.sourceId)) {
        skipped++;
        continue;
      }
      nextClients.push({
        id:
          typeof item.id === 'string' && !nextClients.some((c) => c.id === item.id)
            ? item.id
            : uid(),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: Date.now(),
        data: recalcClientData(data),
      });
      added++;
    }
    return { nextClients, added, skipped };
  }

  const cleanText = text.replace(/^\uFEFF/, '');
  const rows = parseCSV(cleanText);
  if (rows.length < 2) {
    throw new Error('CSV has no data rows.');
  }
  const headers = rows[0].map((h) => h.trim());
  const objs = rows
    .slice(1)
    .filter((r) => r.some((v) => String(v).trim() !== ''))
    .map((r) => {
      const o: Record<string, string> = {};
      headers.forEach((h, i) => {
        o[h] = (r[i] ?? '').trim();
      });
      return o;
    });

  if (!objs.length) {
    throw new Error('No non-empty data rows found in CSV.');
  }

  const isCustomerCsv =
    headers.includes('company') &&
    headers.includes('firstName') &&
    headers.includes('mobile');

  let maxId = 0;
  for (const c of nextClients) {
    const m = /^CL-(\d+)$/.exec(c.data.clientId || '');
    if (m) maxId = Math.max(maxId, parseInt(m[1], 10));
  }

  const existingSourceIds = new Set(
    nextClients.map((c) => c.data.sourceId).filter(Boolean)
  );

  for (const row of objs) {
    const data = isCustomerCsv ? mapCustomerRow(row) : mapGenericRow(row);
    if (data.sourceId && existingSourceIds.has(data.sourceId)) {
      skipped++;
      continue;
    }
    if (!data.clientId) {
      maxId++;
      data.clientId = 'CL-' + String(maxId).padStart(4, '0');
    }
    if (!data.serialNumber) {
      data.serialNumber = String(nextClients.length + 1).padStart(3, '0');
    }
    if (!data.clientName) {
      data.clientName =
        data.companyName || data.fullName || data.primaryMobile || `Client ${data.clientId}`;
    }
    const now = Date.now();
    nextClients.push({
      id: uid(),
      createdAt: now,
      updatedAt: now,
      data,
    });
    if (data.sourceId) existingSourceIds.add(data.sourceId);
    added++;
  }

  return { nextClients, added, skipped };
}

export function serializeClientsToCSV(clients: ClientRecord[]): string {
  const headers = ['Record ID', 'Created', 'Last Updated', ...ALL_FIELDS.map((fd) => fd.label)];
  const rows = clients.map((c) => [
    c.id,
    new Date(c.createdAt).toISOString(),
    new Date(c.updatedAt).toISOString(),
    ...ALL_FIELDS.map((fd) => c.data[fd.key] ?? ''),
  ]);
  return (
    '\ufeff' +
    [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
  );
}
