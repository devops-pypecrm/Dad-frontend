import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { DEFAULT_LEAD_STATUSES, DEFAULT_OPPORTUNITY_LEAD_STATUSES } from '@/hooks/useLeadStatuses';

const SANDBOX_STORAGE_KEY = 'pype_training_sandbox_active';

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((fn) => fn());
}

export function isTourSandboxActive(): boolean {
  try {
    return sessionStorage.getItem(SANDBOX_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function subscribeTourSandbox(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let originalFetch: typeof window.fetch | null = null;

function installFetchGuard() {
  if (typeof window === 'undefined' || originalFetch) return;
  originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (isTourSandboxActive() && urlStr.includes('/api/') && !urlStr.includes('/auth/me') && !urlStr.includes('/public/training-videos')) {
      return new Response(JSON.stringify({ success: true, sandbox: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch!(input, init);
  };
}

export function enableTourSandbox() {
  installFetchGuard();
  resetTourDummyStore();
  try {
    sessionStorage.setItem(SANDBOX_STORAGE_KEY, 'true');
  } catch {
    // ignore storage quota errors
  }
  emitChange();
}

export function disableTourSandbox() {
  try {
    sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
  } catch {
    // ignore
  }
  resetTourDummyStore();
  emitChange();
}

// ============================================================================
// Rich, realistic, 100% isolated in-memory dummy CRM dataset
// ============================================================================

const isoHoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const isoDaysFromNow = (d: number) => new Date(Date.now() + d * 86400_000).toISOString();

const DUMMY_BRANCHES = [
  { id: 'tour-branch-kochi', name: 'Kochi HQ (Demo)', code: 'KOC', isActive: true },
  { id: 'tour-branch-calicut', name: 'Calicut Campus (Demo)', code: 'CLT', isActive: true },
  { id: 'tour-branch-dubai', name: 'Dubai Hub (Demo)', code: 'DXB', isActive: true },
];

const DUMMY_USERS = [
  { id: 'tour-user-1', firstName: 'Aarav', lastName: 'Nair', email: 'aarav.demo@pypecrm.training', role: 'sales_manager', position: 'Sales Manager', branchId: 'tour-branch-kochi', isActive: true },
  { id: 'tour-user-2', firstName: 'Diya', lastName: 'Menon', email: 'diya.demo@pypecrm.training', role: 'sales_rep', position: 'Senior BDE', branchId: 'tour-branch-kochi', isActive: true },
  { id: 'tour-user-3', firstName: 'Rohan', lastName: 'Varma', email: 'rohan.demo@pypecrm.training', role: 'sales_rep', position: 'Academic Counsellor', branchId: 'tour-branch-calicut', isActive: true },
  { id: 'tour-user-4', firstName: 'Neha', lastName: 'Sharma', email: 'neha.demo@pypecrm.training', role: 'sales_rep', position: 'International Advisor', branchId: 'tour-branch-dubai', isActive: true },
];

const DUMMY_PRODUCTS = [
  { id: 'tour-prod-1', name: 'Full-Stack AI Engineering Bootcamp', sku: 'PRG-AI-101', category: 'Flagship Program', price: 145000, basePrice: 145000, currency: 'INR', status: 'active', isActive: true, description: '6-month intensive career accelerator with live mentorship and placement support.' },
  { id: 'tour-prod-2', name: 'Executive MBA — Global Business', sku: 'MBA-GLB-202', category: 'Postgraduate', price: 280000, basePrice: 280000, currency: 'INR', status: 'active', isActive: true, description: 'Weekend executive track partnered with international universities.' },
  { id: 'tour-prod-3', name: 'Data Analytics & BI Certification', sku: 'CERT-DA-303', category: 'Certification', price: 68000, basePrice: 68000, currency: 'INR', status: 'active', isActive: true, description: 'Hands-on SQL, Python, and Power BI certification cohort.' },
  { id: 'tour-prod-4', name: 'Cloud & DevOps Mastery Track', sku: 'CERT-CLD-404', category: 'Certification', price: 85000, basePrice: 85000, currency: 'INR', status: 'active', isActive: true, description: 'AWS, Kubernetes, Terraform, and CI/CD production engineering.' },
];

function createInitialStore() {
  const leads = [
    {
      id: 'tour-lead-1',
      firstName: 'Siddharth',
      lastName: 'Krishnan',
      email: 'siddharth.k@demo-example.com',
      phone: '+91 98470 11223',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      company: 'TechNova Solutions',
      enquiryAbout: 'Full-Stack AI Engineering Bootcamp',
      jobTitle: 'Product Analyst',
      leadScore: 92,
      isHotLead: true,
      status: 'qualified',
      source: 'meta_ads',
      sourceDetails: { campaignName: 'AI Bootcamp — Q4 Cohort', originalSource: 'Meta Lead Ads', message: 'Looking for weekend batch options starting next month.' },
      assignedTo: DUMMY_USERS[1],
      assignedToId: DUMMY_USERS[1].id,
      branchId: 'tour-branch-kochi',
      branch: { name: 'Kochi HQ (Demo)' },
      nextFollowUp: isoDaysFromNow(0),
      isReEnquiry: true,
      reEnquiryCount: 1,
      potentialValue: 145000,
      products: [{ id: 'lp-1', productId: DUMMY_PRODUCTS[0].id, quantity: 1, price: 145000, product: DUMMY_PRODUCTS[0] }],
      interactions: [{ description: 'Discussed syllabus & EMI split — ready for proposal.', date: isoHoursAgo(3) }],
      createdAt: isoHoursAgo(48),
      updatedAt: isoHoursAgo(2),
    },
    {
      id: 'tour-lead-2',
      firstName: 'Meera',
      lastName: 'Rajesh',
      email: 'meera.rajesh@demo-example.com',
      phone: '+91 97451 22890',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      company: ' Horizon Studio',
      enquiryAbout: 'Executive MBA — Global Business',
      jobTitle: 'Operations Lead',
      leadScore: 86,
      isHotLead: true,
      status: 'interested',
      source: 'website',
      sourceDetails: { campaignName: 'Website Brochure Download', originalSource: 'Website Form' },
      assignedTo: DUMMY_USERS[0],
      assignedToId: DUMMY_USERS[0].id,
      branchId: 'tour-branch-kochi',
      branch: { name: 'Kochi HQ (Demo)' },
      nextFollowUp: isoDaysFromNow(1),
      potentialValue: 280000,
      products: [{ id: 'lp-2', productId: DUMMY_PRODUCTS[1].id, quantity: 1, price: 280000, product: DUMMY_PRODUCTS[1] }],
      interactions: [{ description: 'Sent brochure on WhatsApp; booked counselling call.', date: isoHoursAgo(6) }],
      createdAt: isoHoursAgo(30),
      updatedAt: isoHoursAgo(5),
    },
    {
      id: 'tour-lead-3',
      firstName: 'Farhan',
      lastName: 'Ahmed',
      email: 'farhan.ahmed@demo-example.ae',
      phone: '+971 50 443 8910',
      phoneCountryCode: '+971',
      country: 'United Arab Emirates',
      countryCode: 'AE',
      company: 'Gulf Logistics LLC',
      enquiryAbout: 'Executive MBA — Global Business',
      jobTitle: 'Regional Coordinator',
      leadScore: 79,
      status: 'contacted',
      source: 'whatsapp',
      sourceDetails: { campaignName: 'WhatsApp Inbound', originalSource: 'WhatsApp' },
      assignedTo: DUMMY_USERS[3],
      assignedToId: DUMMY_USERS[3].id,
      branchId: 'tour-branch-dubai',
      branch: { name: 'Dubai Hub (Demo)' },
      nextFollowUp: isoDaysFromNow(0),
      potentialValue: 280000,
      interactions: [{ description: 'Inbound WhatsApp enquiry about Dubai weekend cohort.', date: isoHoursAgo(8) }],
      createdAt: isoHoursAgo(24),
      updatedAt: isoHoursAgo(8),
    },
    {
      id: 'tour-lead-4',
      firstName: 'Anjali',
      lastName: 'Nambiar',
      email: 'anjali.n@demo-example.com',
      phone: '+91 96332 77412',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      enquiryAbout: 'Data Analytics & BI Certification',
      leadScore: 68,
      status: 'new',
      source: 'google_ads',
      sourceDetails: { campaignName: 'Search — Data Analytics Kerala', originalSource: 'Google Ads' },
      assignedTo: DUMMY_USERS[2],
      assignedToId: DUMMY_USERS[2].id,
      branchId: 'tour-branch-calicut',
      branch: { name: 'Calicut Campus (Demo)' },
      potentialValue: 68000,
      interactions: [],
      createdAt: isoHoursAgo(4),
      updatedAt: isoHoursAgo(4),
    },
    {
      id: 'tour-lead-5',
      firstName: 'Karthik',
      lastName: 'Subramanian',
      email: 'karthik.s@demo-example.com',
      phone: '+91 98950 55321',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      company: 'FinEdge Analytics',
      enquiryAbout: 'Cloud & DevOps Mastery Track',
      leadScore: 95,
      isHotLead: true,
      status: 'converted',
      closedOpportunityStatus: 'Won' as const,
      isConverted: true,
      source: 'referral',
      sourceDetails: { campaignName: 'Alumni Referral', originalSource: 'Referral' },
      assignedTo: DUMMY_USERS[1],
      assignedToId: DUMMY_USERS[1].id,
      branchId: 'tour-branch-kochi',
      branch: { name: 'Kochi HQ (Demo)' },
      potentialValue: 85000,
      interactions: [{ description: 'Converted to Opportunity & completed full fee payment.', date: isoHoursAgo(20) }],
      createdAt: isoHoursAgo(96),
      updatedAt: isoHoursAgo(20),
    },
    {
      id: 'tour-lead-6',
      firstName: 'Nadia',
      lastName: 'Hussain',
      email: 'nadia.h@demo-example.com',
      phone: '+91 94471 88901',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      enquiryAbout: 'Full-Stack AI Engineering Bootcamp',
      leadScore: 74,
      status: 'pre_qualified',
      source: 'meta_ads',
      sourceDetails: { campaignName: 'AI Bootcamp — Q4 Cohort', originalSource: 'Instagram Lead Ad' },
      assignedTo: DUMMY_USERS[2],
      assignedToId: DUMMY_USERS[2].id,
      branchId: 'tour-branch-calicut',
      branch: { name: 'Calicut Campus (Demo)' },
      nextFollowUp: isoDaysFromNow(-1),
      potentialValue: 145000,
      interactions: [{ description: 'Attended live demo webinar; requested scholarship check.', date: isoHoursAgo(28) }],
      createdAt: isoHoursAgo(60),
      updatedAt: isoHoursAgo(28),
    },
    {
      id: 'tour-lead-7',
      firstName: 'pranav',
      lastName: 'Mohan',
      email: 'pranav.mohan@demo-example.com',
      phone: '+91 90721 66450',
      phoneCountryCode: '+91',
      country: 'India',
      countryCode: 'IN',
      enquiryAbout: 'Data Analytics & BI Certification',
      leadScore: 55,
      status: 'nurturing',
      source: 'website',
      sourceDetails: { campaignName: 'Course Finder Quiz', originalSource: 'Website' },
      assignedTo: DUMMY_USERS[1],
      assignedToId: DUMMY_USERS[1].id,
      branchId: 'tour-branch-kochi',
      branch: { name: 'Kochi HQ (Demo)' },
      nextFollowUp: isoDaysFromNow(3),
      potentialValue: 68000,
      interactions: [{ description: 'Final semester student — planning to join January intake.', date: isoHoursAgo(40) }],
      createdAt: isoHoursAgo(72),
      updatedAt: isoHoursAgo(40),
    },
    {
      id: 'tour-lead-8',
      firstName: 'Zara',
      lastName: 'Al Mansoor',
      email: 'zara.mansoor@demo-example.ae',
      phone: '+971 55 901 3342',
      phoneCountryCode: '+971',
      country: 'United Arab Emirates',
      countryCode: 'AE',
      company: 'Emirates Retail Group',
      enquiryAbout: 'Executive MBA — Global Business',
      leadScore: 88,
      isHotLead: true,
      status: 'qualified',
      source: 'meta_ads',
      sourceDetails: { campaignName: 'UAE Executive MBA Campaign', originalSource: 'Meta Lead Ads' },
      assignedTo: DUMMY_USERS[3],
      assignedToId: DUMMY_USERS[3].id,
      branchId: 'tour-branch-dubai',
      branch: { name: 'Dubai Hub (Demo)' },
      nextFollowUp: isoDaysFromNow(1),
      potentialValue: 280000,
      interactions: [{ description: 'Company sponsorship approved; reviewing installment dates.', date: isoHoursAgo(10) }],
      createdAt: isoHoursAgo(52),
      updatedAt: isoHoursAgo(10),
    },
  ];
  leads[6].firstName = 'Pranav';

  const accounts = [
    { id: 'tour-acc-1', name: 'TechNova Solutions (Demo)', industry: 'Technology', type: 'customer', phone: '+91 98470 11223', website: 'https://technova.demo', owner: DUMMY_USERS[1], branch: { name: 'Kochi HQ (Demo)' }, createdAt: isoHoursAgo(90) },
    { id: 'tour-acc-2', name: 'FinEdge Analytics (Demo)', industry: 'Finance', type: 'customer', phone: '+91 98950 55321', website: 'https://finedge.demo', owner: DUMMY_USERS[1], branch: { name: 'Kochi HQ (Demo)' }, createdAt: isoHoursAgo(120) },
    { id: 'tour-acc-3', name: 'Emirates Retail Group (Demo)', industry: 'Retail', type: 'prospect', phone: '+971 55 901 3342', website: 'https://erg.demo', owner: DUMMY_USERS[3], branch: { name: 'Dubai Hub (Demo)' }, createdAt: isoHoursAgo(60) },
  ];

  const contacts = [
    { id: 'tour-con-1', firstName: 'Karthik', lastName: 'Subramanian', email: 'karthik.s@demo-example.com', phones: [{ type: 'mobile', number: '+91 98950 55321' }], jobTitle: 'Engineering Lead', account: { id: 'tour-acc-2', name: 'FinEdge Analytics (Demo)' }, owner: DUMMY_USERS[1], isBlocked: false, createdAt: isoHoursAgo(90) },
    { id: 'tour-con-2', firstName: 'Siddharth', lastName: 'Krishnan', email: 'siddharth.k@demo-example.com', phones: [{ type: 'mobile', number: '+91 98470 11223' }], jobTitle: 'Product Analyst', account: { id: 'tour-acc-1', name: 'TechNova Solutions (Demo)' }, owner: DUMMY_USERS[1], isBlocked: false, createdAt: isoHoursAgo(48) },
    { id: 'tour-con-3', firstName: 'Zara', lastName: 'Al Mansoor', email: 'zara.mansoor@demo-example.ae', phones: [{ type: 'mobile', number: '+971 55 901 3342' }], jobTitle: 'HR Director', account: { id: 'tour-acc-3', name: 'Emirates Retail Group (Demo)' }, owner: DUMMY_USERS[3], isBlocked: false, createdAt: isoHoursAgo(50) },
  ];

  const opportunities = [
    {
      id: 'tour-opp-1',
      name: 'Deal — Siddharth Krishnan (AI Bootcamp)',
      amount: 145000,
      stage: 'negotiation',
      probability: 80,
      closeDate: isoDaysFromNow(5),
      leadSource: 'meta_ads',
      leadStatus: 'negotiation',
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-1', id: 'tour-acc-1', name: 'TechNova Solutions (Demo)' },
      contact: { _id: 'tour-con-2', firstName: 'Siddharth', lastName: 'Krishnan' },
      owner: { _id: DUMMY_USERS[1].id, id: DUMMY_USERS[1].id, firstName: 'Diya', lastName: 'Menon', email: DUMMY_USERS[1].email },
      branch: { name: 'Kochi HQ (Demo)' },
      lead: { id: 'tour-lead-1', firstName: 'Siddharth', lastName: 'Krishnan', status: 'qualified', source: 'meta_ads' },
      createdAt: isoHoursAgo(36),
      updatedAt: isoHoursAgo(2),
    },
    {
      id: 'tour-opp-2',
      name: 'Deal — Zara Al Mansoor (Executive MBA)',
      amount: 280000,
      stage: 'proposal',
      probability: 65,
      closeDate: isoDaysFromNow(7),
      leadSource: 'meta_ads',
      leadStatus: 'proposal_sent',
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-3', id: 'tour-acc-3', name: 'Emirates Retail Group (Demo)' },
      contact: { _id: 'tour-con-3', firstName: 'Zara', lastName: 'Al Mansoor' },
      owner: { _id: DUMMY_USERS[3].id, id: DUMMY_USERS[3].id, firstName: 'Neha', lastName: 'Sharma', email: DUMMY_USERS[3].email },
      branch: { name: 'Dubai Hub (Demo)' },
      lead: { id: 'tour-lead-8', firstName: 'Zara', lastName: 'Al Mansoor', status: 'qualified', source: 'meta_ads' },
      createdAt: isoHoursAgo(44),
      updatedAt: isoHoursAgo(8),
    },
    {
      id: 'tour-opp-3',
      name: 'Deal — Meera Rajesh (Executive MBA)',
      amount: 280000,
      stage: 'qualification',
      probability: 45,
      closeDate: isoDaysFromNow(12),
      leadSource: 'website',
      leadStatus: 'demo_scheduled',
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-1', id: 'tour-acc-1', name: 'Horizon Studio (Demo)' },
      owner: { _id: DUMMY_USERS[0].id, id: DUMMY_USERS[0].id, firstName: 'Aarav', lastName: 'Nair', email: DUMMY_USERS[0].email },
      branch: { name: 'Kochi HQ (Demo)' },
      lead: { id: 'tour-lead-2', firstName: 'Meera', lastName: 'Rajesh', status: 'interested', source: 'website' },
      createdAt: isoHoursAgo(24),
      updatedAt: isoHoursAgo(5),
    },
    {
      id: 'tour-opp-4',
      name: 'Deal — Nadia Hussain (AI Bootcamp)',
      amount: 145000,
      stage: 'prospecting',
      probability: 25,
      closeDate: isoDaysFromNow(15),
      leadSource: 'meta_ads',
      leadStatus: 'new_opportunity',
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-2', id: 'tour-acc-2', name: 'Nadia Hussain' },
      owner: { _id: DUMMY_USERS[2].id, id: DUMMY_USERS[2].id, firstName: 'Rohan', lastName: 'Varma', email: DUMMY_USERS[2].email },
      branch: { name: 'Calicut Campus (Demo)' },
      lead: { id: 'tour-lead-6', firstName: 'Nadia', lastName: 'Hussain', status: 'pre_qualified', source: 'meta_ads' },
      createdAt: isoHoursAgo(30),
      updatedAt: isoHoursAgo(12),
    },
    {
      id: 'tour-opp-5',
      name: 'Deal — Karthik Subramanian (Cloud & DevOps)',
      amount: 85000,
      stage: 'closed_won',
      probability: 100,
      closeDate: isoHoursAgo(20),
      leadSource: 'referral',
      leadStatus: 'won',
      paymentStatus: 'paid',
      paymentDate: isoHoursAgo(20),
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-2', id: 'tour-acc-2', name: 'FinEdge Analytics (Demo)' },
      contact: { _id: 'tour-con-1', firstName: 'Karthik', lastName: 'Subramanian' },
      owner: { _id: DUMMY_USERS[1].id, id: DUMMY_USERS[1].id, firstName: 'Diya', lastName: 'Menon', email: DUMMY_USERS[1].email },
      branch: { name: 'Kochi HQ (Demo)' },
      lead: { id: 'tour-lead-5', firstName: 'Karthik', lastName: 'Subramanian', status: 'won', source: 'referral' },
      createdAt: isoHoursAgo(90),
      updatedAt: isoHoursAgo(20),
    },
    {
      id: 'tour-opp-6',
      name: 'Deal — Nikhil Menon (AI Bootcamp)',
      amount: 145000,
      stage: 'closed_won',
      probability: 100,
      closeDate: isoHoursAgo(72),
      leadSource: 'meta_ads',
      leadStatus: 'won',
      paymentStatus: 'partial',
      paymentDate: isoHoursAgo(72),
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-1', id: 'tour-acc-1', name: 'Nikhil Menon' },
      owner: { _id: DUMMY_USERS[0].id, id: DUMMY_USERS[0].id, firstName: 'Aarav', lastName: 'Nair', email: DUMMY_USERS[0].email },
      branch: { name: 'Kochi HQ (Demo)' },
      createdAt: isoHoursAgo(160),
      updatedAt: isoHoursAgo(72),
    },
    {
      id: 'tour-opp-7',
      name: 'Deal — Vivek Pillai (Data Analytics)',
      amount: 68000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: isoHoursAgo(48),
      lostReason: 'Joined another intake timing',
      leadSource: 'google_ads',
      leadStatus: 'lost',
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      account: { _id: 'tour-acc-2', id: 'tour-acc-2', name: 'Vivek Pillai' },
      owner: { _id: DUMMY_USERS[2].id, id: DUMMY_USERS[2].id, firstName: 'Rohan', lastName: 'Varma', email: DUMMY_USERS[2].email },
      branch: { name: 'Calicut Campus (Demo)' },
      createdAt: isoHoursAgo(140),
      updatedAt: isoHoursAgo(48),
    },
  ];

  const followUps = [
    {
      id: 'tour-fu-1',
      subject: 'Send EMI installment breakdown to Siddharth',
      description: 'Confirm 3-month no-cost EMI plan and share payment link before 5 PM.',
      status: 'not_started',
      priority: 'high',
      dueDate: isoHoursAgo(-2), // due today
      assignedTo: DUMMY_USERS[1],
      createdBy: DUMMY_USERS[1],
      leadId: 'tour-lead-1',
      relatedTo: { id: 'tour-lead-1', firstName: 'Siddharth', lastName: 'Krishnan', phone: '+91 98470 11223' },
      onModel: 'Lead',
      branch: DUMMY_BRANCHES[0],
      createdAt: isoHoursAgo(12),
      updatedAt: isoHoursAgo(2),
    },
    {
      id: 'tour-fu-2',
      subject: 'Scholarship eligibility callback — Nadia Hussain',
      description: 'Follow up on academic transcripts for merit scholarship approval.',
      status: 'in_progress',
      priority: 'high',
      dueDate: isoDaysFromNow(-1), // overdue
      assignedTo: DUMMY_USERS[2],
      createdBy: DUMMY_USERS[2],
      leadId: 'tour-lead-6',
      relatedTo: { id: 'tour-lead-6', firstName: 'Nadia', lastName: 'Hussain', phone: '+91 94471 88901' },
      onModel: 'Lead',
      branch: DUMMY_BRANCHES[1],
      createdAt: isoHoursAgo(36),
      updatedAt: isoHoursAgo(18),
    },
    {
      id: 'tour-fu-3',
      subject: 'Dubai weekend cohort orientation call — Farhan',
      description: 'Walk through hybrid lab schedule and faculty mentorship hours.',
      status: 'not_started',
      priority: 'medium',
      dueDate: isoHoursAgo(-4), // due today
      assignedTo: DUMMY_USERS[3],
      createdBy: DUMMY_USERS[3],
      leadId: 'tour-lead-3',
      relatedTo: { id: 'tour-lead-3', firstName: 'Farhan', lastName: 'Ahmed', phone: '+971 50 443 8910' },
      onModel: 'Lead',
      branch: DUMMY_BRANCHES[2],
      createdAt: isoHoursAgo(15),
      updatedAt: isoHoursAgo(15),
    },
    {
      id: 'tour-fu-4',
      subject: 'Executive MBA panel intro — Meera Rajesh',
      description: 'Connect Meera with alumni advisor prior to application deadline.',
      status: 'not_started',
      priority: 'medium',
      dueDate: isoDaysFromNow(2), // upcoming
      assignedTo: DUMMY_USERS[0],
      createdBy: DUMMY_USERS[0],
      leadId: 'tour-lead-2',
      relatedTo: { id: 'tour-lead-2', firstName: 'Meera', lastName: 'Rajesh', phone: '+91 97451 22890' },
      onModel: 'Lead',
      branch: DUMMY_BRANCHES[0],
      createdAt: isoHoursAgo(10),
      updatedAt: isoHoursAgo(10),
    },
    {
      id: 'tour-fu-5',
      subject: 'Corporate sponsorship invoice review — Zara',
      description: 'Share pro-forma invoice with Emirates Retail HR team.',
      status: 'completed',
      priority: 'high',
      dueDate: isoHoursAgo(8),
      assignedTo: DUMMY_USERS[3],
      createdBy: DUMMY_USERS[3],
      leadId: 'tour-lead-8',
      relatedTo: { id: 'tour-lead-8', firstName: 'Zara', lastName: 'Al Mansoor', phone: '+971 55 901 3342' },
      onModel: 'Lead',
      branch: DUMMY_BRANCHES[2],
      createdAt: isoHoursAgo(24),
      updatedAt: isoHoursAgo(6),
    },
  ];

  const calls = [
    {
      id: 'tour-call-1',
      type: 'call',
      direction: 'outbound',
      subject: 'Counselling Call — Siddharth Krishnan',
      description: 'Explained AI Bootcamp capstone projects and placement guarantee.',
      date: isoHoursAgo(3),
      duration: 6.5, // minutes or seconds handled gracefully
      recordingDuration: 390,
      callStatus: 'completed',
      phoneNumber: '+91 98470 11223',
      createdBy: DUMMY_USERS[1],
      lead: { id: 'tour-lead-1', firstName: 'Siddharth', lastName: 'Krishnan', phone: '+91 98470 11223', company: 'TechNova Solutions' },
      createdAt: isoHoursAgo(3),
      updatedAt: isoHoursAgo(3),
    },
    {
      id: 'tour-call-2',
      type: 'call',
      direction: 'inbound',
      subject: 'Inbound Enquiry — Zara Al Mansoor',
      description: 'Asked about corporate invoicing and Dubai weekend immersion dates.',
      date: isoHoursAgo(6),
      duration: 8.2,
      recordingDuration: 492,
      callStatus: 'completed',
      phoneNumber: '+971 55 901 3342',
      createdBy: DUMMY_USERS[3],
      lead: { id: 'tour-lead-8', firstName: 'Zara', lastName: 'Al Mansoor', phone: '+971 55 901 3342', company: 'Emirates Retail Group' },
      createdAt: isoHoursAgo(6),
      updatedAt: isoHoursAgo(6),
    },
    {
      id: 'tour-call-3',
      type: 'call',
      direction: 'outbound',
      subject: 'Brochure Follow-up — Meera Rajesh',
      description: 'Confirmed demo session slot for tomorrow 11:00 AM.',
      date: isoHoursAgo(9),
      duration: 4.1,
      recordingDuration: 246,
      callStatus: 'completed',
      phoneNumber: '+91 97451 22890',
      createdBy: DUMMY_USERS[0],
      lead: { id: 'tour-lead-2', firstName: 'Meera', lastName: 'Rajesh', phone: '+91 97451 22890', company: 'Horizon Studio' },
      createdAt: isoHoursAgo(9),
      updatedAt: isoHoursAgo(9),
    },
    {
      id: 'tour-call-4',
      type: 'call',
      direction: 'inbound',
      subject: 'Missed Call — Anjali Nambiar',
      description: 'Missed inbound call; auto follow-up task queued.',
      date: isoHoursAgo(11),
      duration: 0,
      recordingDuration: 0,
      callStatus: 'missed',
      phoneNumber: '+91 96332 77412',
      createdBy: DUMMY_USERS[2],
      lead: { id: 'tour-lead-4', firstName: 'Anjali', lastName: 'Nambiar', phone: '+91 96332 77412' },
      createdAt: isoHoursAgo(11),
      updatedAt: isoHoursAgo(11),
    },
    {
      id: 'tour-call-5',
      type: 'call',
      direction: 'outbound',
      subject: 'Onboarding Confirmation — Karthik Subramanian',
      description: 'Shared LMS credentials and welcome kit details.',
      date: isoHoursAgo(22),
      duration: 5.4,
      recordingDuration: 324,
      callStatus: 'completed',
      phoneNumber: '+91 98950 55321',
      createdBy: DUMMY_USERS[1],
      lead: { id: 'tour-lead-5', firstName: 'Karthik', lastName: 'Subramanian', phone: '+91 98950 55321', company: 'FinEdge Analytics' },
      createdAt: isoHoursAgo(22),
      updatedAt: isoHoursAgo(22),
    },
  ];

  const notifications = [
    { id: 'tour-notif-1', title: 'Hot Lead Alert (Demo)', message: 'Siddharth Krishnan reached score 92 after replying on WhatsApp.', type: 'info', isRead: false, createdAt: isoHoursAgo(1) },
    { id: 'tour-notif-2', title: 'Deal Closed Won (Demo)', message: 'Diya Menon closed Cloud & DevOps Mastery Track (₹85,000).', type: 'success', isRead: false, createdAt: isoHoursAgo(5) },
    { id: 'tour-notif-3', title: 'Follow-up Due Today (Demo)', message: 'Send EMI installment breakdown to Siddharth Krishnan.', type: 'warning', isRead: true, createdAt: isoHoursAgo(8) },
  ];

  return {
    leads,
    accounts,
    contacts,
    opportunities,
    followUps,
    calls,
    products: [...DUMMY_PRODUCTS],
    notifications,
  };
}

let store = createInitialStore();

export function resetTourDummyStore() {
  store = createInitialStore();
  emitChange();
}

function parseBody(data: unknown): any {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
}

function computeSandboxPayload(method: string, rawPath: string, params: Record<string, any>, body: any): any {
  const path = rawPath.replace(/^\/api(?=\/|$)/, '').split('?')[0] || '/';
  const queryParams = new URLSearchParams(rawPath.includes('?') ? rawPath.split('?')[1] : '');
  const mergedParams: Record<string, any> = { ...Object.fromEntries(queryParams.entries()), ...(params || {}) };

  // Count-only shortcut used by useEntityTotalCount
  if (String(mergedParams.countOnly) === 'true') {
    if (path === '/leads') return { total: store.leads.length };
    if (path === '/opportunities') return { total: store.opportunities.length };
    if (path === '/contacts') return { total: store.contacts.length };
    if (path === '/accounts') return { total: store.accounts.length };
    return { total: 8 };
  }

  // ---- Organisation, Branches, Users, Pipelines ----
  if (path === '/organisation') {
    return {
      organisation: {
        id: 'tour-org-demo',
        name: 'Acme Academy (Training Sandbox)',
        currency: 'INR',
        leadStatuses: DEFAULT_LEAD_STATUSES,
        opportunityLeadStatuses: DEFAULT_OPPORTUNITY_LEAD_STATUSES,
        enabledFeatures: ['whatsapp', 'instagram', 'ai_assistant', 'workflow_automation'],
      },
    };
  }
  if (path === '/branches') return DUMMY_BRANCHES;
  if (path === '/users') return { users: DUMMY_USERS };
  if (path === '/users/my-team') return { team: DUMMY_USERS };
  if (path.startsWith('/users/')) {
    const uid = path.split('/')[2];
    const u = DUMMY_USERS.find((x) => x.id === uid) || DUMMY_USERS[0];
    if (path.endsWith('/stats')) return { totalLeads: 24, convertedLeads: 6, totalCalls: 48, revenue: 230000 };
    return { user: u, ...u };
  }
  if (path === '/pipelines') {
    return {
      pipelines: [
        {
          id: 'tour-pipeline-default',
          name: 'Standard Admissions Pipeline (Demo)',
          isDefault: true,
          stages: [
            { id: 'prospecting', name: 'Prospecting', probability: 20, order: 0 },
            { id: 'qualification', name: 'Qualification', probability: 45, order: 1 },
            { id: 'proposal', name: 'Proposal Sent', probability: 65, order: 2 },
            { id: 'negotiation', name: 'Negotiation', probability: 80, order: 3 },
            { id: 'closed_won', name: 'Closed Won', probability: 100, order: 4 },
            { id: 'closed_lost', name: 'Closed Lost', probability: 0, order: 5 },
          ],
        },
      ],
    };
  }
  if (path === '/multi-org') {
    return {
      enabled: false,
      canCreate: false,
      organisations: [{ organisationId: 'tour-org-demo', name: 'Acme Academy (Training Sandbox)', status: 'active', isCurrent: true }],
    };
  }

  // ---- Notifications & Popups (keep quiet & clean during tour) ----
  if (path === '/notifications') {
    return {
      notifications: store.notifications,
      unreadCount: store.notifications.filter((n) => !n.isRead).length,
    };
  }
  if (path.startsWith('/notifications/') && method !== 'get') {
    store.notifications = store.notifications.map((n) => ({ ...n, isRead: true }));
    return { success: true };
  }
  if (path === '/leads/violations') return { violations: [] };
  if (path === '/audit-logs') {
    return {
      logs: [
        { id: 'al-1', action: 'LEAD_QUALIFIED', entity: 'Lead', createdAt: isoHoursAgo(2), actor: DUMMY_USERS[1], details: { summary: 'Qualified Siddharth Krishnan (Score 92)' } },
        { id: 'al-2', action: 'DEAL_WON', entity: 'Opportunity', createdAt: isoHoursAgo(5), actor: DUMMY_USERS[1], details: { summary: 'Closed Won — Karthik Subramanian (₹85,000)' } },
        { id: 'al-3', action: 'CALL_LOGGED', entity: 'Interaction', createdAt: isoHoursAgo(6), actor: DUMMY_USERS[3], details: { summary: 'Inbound call with Zara Al Mansoor (8m 12s)' } },
      ],
      total: 3,
    };
  }

  // ---- Dashboard & Analytics ----
  if (path === '/analytics/dashboard') {
    const openOpps = store.opportunities.filter((o) => o.stage !== 'closed_won' && o.stage !== 'closed_lost');
    const wonOpps = store.opportunities.filter((o) => o.stage === 'closed_won');
    const lostOpps = store.opportunities.filter((o) => o.stage === 'closed_lost');
    const wonRevenue = wonOpps.reduce((s, o) => s + o.amount, 0);
    return {
      totalLeads: store.leads.length,
      newLeadsThisMonth: store.leads.length,
      activeOpportunities: openOpps.length,
      pendingFollowUps: store.followUps.filter((f) => f.status !== 'completed').length,
      opportunities: { won: wonOpps.length, lost: lostOpps.length },
      revenueThisMonth: wonRevenue,
      winRate: Math.round((wonOpps.length / Math.max(1, wonOpps.length + lostOpps.length)) * 100),
      trends: { revenue: 24, leads: 18 },
    };
  }
  if (path === '/analytics/forecast') {
    const totalPipeline = store.opportunities
      .filter((o) => o.stage !== 'closed_won' && o.stage !== 'closed_lost')
      .reduce((s, o) => s + o.amount, 0);
    return { totalPipeline, weightedForecast: Math.round(totalPipeline * 0.62) };
  }
  if (path === '/analytics/lead-health') {
    return {
      unattendedLeads: store.leads.filter((l) => l.status === 'new').length,
      noActivityLeads: 2,
      reEnquiries: store.leads.filter((l) => l.isReEnquiry).length,
      overdueFollowUps: 1,
    };
  }
  if (path === '/analytics/leads-by-stage') {
    const counts = new Map<string, number>();
    store.leads.forEach((l) => counts.set(l.status, (counts.get(l.status) || 0) + 1));
    const stages = DEFAULT_LEAD_STATUSES
      .map((s) => ({ id: s.id, label: s.label, color: s.color, count: counts.get(s.id) || 0 }))
      .filter((s) => s.count > 0);
    return { stages, total: store.leads.length };
  }
  if (path === '/analytics/lead-campaigns') {
    return ['AI Bootcamp — Q4 Cohort', 'UAE Executive MBA Campaign', 'Website Brochure Download', 'Search — Data Analytics Kerala'];
  }
  if (path === '/analytics/call-activity-trend') {
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(Date.now() - (6 - idx) * 86400_000);
      const total = 18 + ((idx * 5) % 14);
      return { date: d.toISOString().slice(0, 10), total, connected: Math.round(total * 0.78) };
    });
  }
  if (path === '/analytics/lead-sources') {
    return [
      { source: 'Meta Lead Ads', count: 3 },
      { source: 'Website Form', count: 2 },
      { source: 'WhatsApp', count: 1 },
      { source: 'Google Ads', count: 1 },
      { source: 'Referral', count: 1 },
    ];
  }
  if (path === '/analytics/opportunity-pipeline-value') {
    return [
      { id: 'prospecting', label: 'Prospecting', value: 145000, count: 1 },
      { id: 'qualification', label: 'Qualification', value: 280000, count: 1 },
      { id: 'proposal', label: 'Proposal', value: 280000, count: 1 },
      { id: 'negotiation', label: 'Negotiation', value: 145000, count: 1 },
      { id: 'closed_won', label: 'Closed Won', value: 230000, count: 2 },
    ];
  }
  if (path === '/analytics/task-followup-completion') {
    return [
      { status: 'completed', label: 'Completed', tasks: 5, followUps: 9, total: 14 },
      { status: 'in_progress', label: 'In Progress', tasks: 2, followUps: 4, total: 6 },
      { status: 'not_started', label: 'Pending', tasks: 3, followUps: 3, total: 6 },
    ];
  }
  if (path === '/analytics/branch-performance') {
    return [
      { id: 'tour-branch-kochi', name: 'Kochi HQ (Demo)', totalLeads: 18, convertedLeads: 6 },
      { id: 'tour-branch-dubai', name: 'Dubai Hub (Demo)', totalLeads: 12, convertedLeads: 4 },
      { id: 'tour-branch-calicut', name: 'Calicut Campus (Demo)', totalLeads: 10, convertedLeads: 3 },
    ];
  }
  if (path === '/analytics/user-trends-summary') {
    return [
      { key: 'calls', label: 'Calls Made', current: 84, previous: 68, changePct: 23.5 },
      { key: 'leads', label: 'Leads Contacted', current: 42, previous: 35, changePct: 20 },
      { key: 'deals', label: 'Deals Won', current: 6, previous: 4, changePct: 50 },
    ];
  }
  if (path === '/analytics/user-deal-ranking') {
    return {
      reportData: [
        { userId: 'tour-user-2', agentName: 'Diya Menon', branch: 'Kochi HQ (Demo)', wonDeals: 3, wonValue: 375000 },
        { userId: 'tour-user-4', agentName: 'Neha Sharma', branch: 'Dubai Hub (Demo)', wonDeals: 2, wonValue: 560000 },
        { userId: 'tour-user-1', agentName: 'Aarav Nair', branch: 'Kochi HQ (Demo)', wonDeals: 2, wonValue: 290000 },
        { userId: 'tour-user-3', agentName: 'Rohan Varma', branch: 'Calicut Campus (Demo)', wonDeals: 1, wonValue: 145000 },
      ],
    };
  }
  if (path === '/analytics/sales-chart') {
    return [
      { month: 'Aug', revenue: 420000 },
      { month: 'Sep', revenue: 580000 },
      { month: 'Oct', revenue: 640000 },
      { month: 'Nov', revenue: 790000 },
      { month: 'Dec', revenue: 850000 },
    ];
  }

  // ---- Sales Targets & Role Tier Subordinates ----
  if (path === '/sales-targets/subordinates') {
    return { subordinates: DUMMY_USERS.slice(1) };
  }
  if (path === '/sales-targets/daily') {
    return { hasTarget: false, showNotification: false };
  }
  if (path.startsWith('/sales-targets')) {
    return {
      targets: [
        {
          id: 'tour-target-1',
          targetValue: 500000,
          achievedValue: 315000,
          period: 'monthly',
          startDate: isoHoursAgo(24 * 15),
          endDate: isoDaysFromNow(15),
          assignedTo: DUMMY_USERS[1],
          assignedBy: DUMMY_USERS[0],
          status: 'active',
          autoDistributed: false,
          createdAt: isoHoursAgo(24 * 15),
          metric: 'revenue',
          scope: 'INDIVIDUAL',
        },
        {
          id: 'tour-target-2',
          targetValue: 600000,
          achievedValue: 420000,
          period: 'monthly',
          startDate: isoHoursAgo(24 * 15),
          endDate: isoDaysFromNow(15),
          assignedTo: DUMMY_USERS[3],
          assignedBy: DUMMY_USERS[0],
          status: 'active',
          autoDistributed: false,
          createdAt: isoHoursAgo(24 * 15),
          metric: 'revenue',
          scope: 'INDIVIDUAL',
        },
      ],
    };
  }

  // ---- Leads CRUD & Sub-routes ----
  if (path === '/leads' && method === 'get') {
    let list = [...store.leads];
    if (mergedParams.status) list = list.filter((l) => l.status === mergedParams.status);
    if (mergedParams.source) list = list.filter((l) => l.source === mergedParams.source);
    if (mergedParams.branchId) list = list.filter((l) => l.branchId === mergedParams.branchId);
    if (mergedParams.assignedTo) list = list.filter((l) => l.assignedToId === mergedParams.assignedTo);
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter((l) =>
        `${l.firstName} ${l.lastName || ''} ${l.email || ''} ${l.phone || ''} ${l.enquiryAbout || ''}`.toLowerCase().includes(q)
      );
    }
    return {
      leads: list,
      total: list.length,
      page: 1,
      totalPages: 1,
      pagination: { page: 1, limit: 1000, total: list.length, totalPages: 1 },
    };
  }
  if (path === '/leads' && method === 'post') {
    const created = {
      id: `tour-lead-${Date.now()}`,
      firstName: body.firstName || 'New Demo',
      lastName: body.lastName || 'Lead',
      email: body.email || 'demo.lead@pypecrm.training',
      phone: body.phone || '+91 90000 12345',
      company: body.company || 'Sandbox Corp',
      enquiryAbout: body.enquiryAbout || 'Full-Stack AI Engineering Bootcamp',
      leadScore: 65,
      status: body.status || 'new',
      source: body.source || 'manual',
      assignedTo: DUMMY_USERS[1],
      assignedToId: DUMMY_USERS[1].id,
      branchId: body.branchId || 'tour-branch-kochi',
      branch: { name: 'Kochi HQ (Demo)' },
      interactions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.leads = [created as any, ...store.leads];
    return created;
  }
  if (path === '/leads/re-enquiries') return { leads: store.leads.filter((l) => l.isReEnquiry), total: 1 };
  if (path === '/leads/unattended') return { leads: store.leads.filter((l) => l.status === 'new'), total: 1 };
  if (path === '/leads/no-activity') return { leads: store.leads.slice(0, 2), total: 2 };
  if (path === '/leads/duplicates') return { groups: [], duplicates: [] };
  if (path === '/bulk/leads' && method === 'post') {
    const ids: string[] = body.leadIds || [];
    if (body.action === 'update-status' && body.data?.status) {
      store.leads = store.leads.map((l) => (ids.includes(l.id) ? { ...l, status: body.data.status } : l));
    }
    return { count: ids.length, message: 'Updated in Training Sandbox' };
  }
  if (path.startsWith('/leads/')) {
    const parts = path.split('/');
    const leadId = parts[2];
    const sub = parts[3];
    const found = store.leads.find((l) => l.id === leadId) || store.leads[0];
    if (!sub && method === 'get') return found;
    if (!sub && (method === 'put' || method === 'patch')) {
      store.leads = store.leads.map((l) => (l.id === leadId ? { ...l, ...body, updatedAt: new Date().toISOString() } : l));
      return store.leads.find((l) => l.id === leadId) || found;
    }
    if (!sub && method === 'delete') {
      store.leads = store.leads.filter((l) => l.id !== leadId);
      return { success: true };
    }
    if (sub === 'history') {
      return [
        { id: 'lh-1', fieldName: 'status', oldValue: 'new', newValue: 'contacted', reason: 'Counselling Call Logged', createdAt: isoHoursAgo(24), changedBy: DUMMY_USERS[1] },
        { id: 'lh-2', fieldName: 'status', oldValue: 'contacted', newValue: found.status, reason: 'Attended Demo Session', createdAt: isoHoursAgo(3), changedBy: DUMMY_USERS[1] },
      ];
    }
    if (sub === 're-enquiry-history') return { reEnquiries: [] };
    if (sub === 'suggest-next-step') {
      return {
        subject: `Share syllabus & fee schedule with ${found.firstName}`,
        description: 'High engagement score — follow up with cohort start dates and EMI option.',
        priority: 'high',
        dueDate: isoDaysFromNow(1),
        assignedToId: found.assignedToId || DUMMY_USERS[1].id,
        source: 'rule-based',
      };
    }
  }

  // ---- Timeline, Interactions, WhatsApp per lead (TimelineFeed & LeadDetailPage expect direct arrays!) ----
  if (path.startsWith('/timeline/')) {
    return [
      {
        id: 'tl-1',
        type: 'interaction',
        subType: 'call',
        title: 'Outbound Counselling Call',
        description: 'Explained AI Bootcamp curriculum, capstone project, and 3-month EMI options.',
        date: isoHoursAgo(3),
        actor: DUMMY_USERS[1],
        meta: { direction: 'outbound', duration: 390, recordingDuration: 390 },
      },
      {
        id: 'tl-2',
        type: 'followUp',
        subType: 'followUp',
        title: 'Follow-up Scheduled',
        description: 'Send EMI installment breakdown & payment link before 5 PM.',
        date: isoHoursAgo(12),
        actor: DUMMY_USERS[1],
        meta: { priority: 'high' },
      },
      {
        id: 'tl-3',
        type: 'audit',
        subType: 'status',
        title: 'Status moved to Qualified Lead',
        description: 'Prospect attended demo webinar and confirmed batch preference.',
        date: isoHoursAgo(18),
        actor: DUMMY_USERS[1],
      },
      {
        id: 'tl-4',
        type: 'audit',
        subType: 'created',
        title: 'Lead created',
        description: 'Captured automatically via Meta Lead Ads (AI Bootcamp — Q4 Cohort).',
        date: isoHoursAgo(48),
        actor: DUMMY_USERS[0],
      },
    ];
  }
  if (path.startsWith('/calls/lead/')) {
    const lid = path.split('/')[3];
    const matched = store.calls.filter((c) => c.lead?.id === lid);
    return matched.length > 0 ? matched : store.calls.slice(0, 2);
  }
  if (path.startsWith('/contacts/by-lead/')) {
    return { contacts: store.contacts.slice(0, 1) };
  }
  if (path.startsWith('/whatsapp/lead/')) {
    return [
      { id: 'wm-1', direction: 'inbound', type: 'text', content: 'Hi! Can you share the weekend batch timings and fee details?', body: 'Hi! Can you share the weekend batch timings and fee details?', date: isoHoursAgo(14), createdAt: isoHoursAgo(14), timestamp: isoHoursAgo(14), status: 'read' },
      { id: 'wm-2', direction: 'outbound', type: 'text', content: 'Hello! Just shared the complete brochure — weekend live sessions run Sat & Sun 10 AM – 1 PM IST.', body: 'Hello! Just shared the complete brochure — weekend live sessions run Sat & Sun 10 AM – 1 PM IST.', date: isoHoursAgo(13), createdAt: isoHoursAgo(13), timestamp: isoHoursAgo(13), actor: 'Diya Menon', status: 'read' },
    ];
  }

  // ---- Opportunities ----
  if (path === '/opportunities' && method === 'get') {
    let list = [...store.opportunities];
    if (mergedParams.stage && mergedParams.stage !== 'all') {
      if (mergedParams.stage === 'expected') {
        list = list.filter((o) => o.stage !== 'closed_won' && o.stage !== 'closed_lost');
      } else {
        list = list.filter((o) => o.stage === mergedParams.stage);
      }
    }
    if (mergedParams.ownerId) list = list.filter((o) => o.owner?.id === mergedParams.ownerId);
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter((o) => o.name.toLowerCase().includes(q) || o.account.name.toLowerCase().includes(q));
    }
    return {
      opportunities: list,
      total: list.length,
      pagination: { page: 1, limit: 100, total: list.length, totalPages: 1 },
    };
  }
  if (path === '/opportunities' && method === 'post') {
    const created = {
      id: `tour-opp-${Date.now()}`,
      name: body.name || 'New Demo Opportunity',
      amount: Number(body.amount) || 120000,
      stage: body.stage || 'prospecting',
      probability: body.probability || 25,
      closeDate: body.closeDate || isoDaysFromNow(14),
      account: { _id: 'tour-acc-1', id: 'tour-acc-1', name: 'TechNova Solutions (Demo)' },
      owner: { _id: DUMMY_USERS[1].id, id: DUMMY_USERS[1].id, firstName: 'Diya', lastName: 'Menon', email: DUMMY_USERS[1].email },
      branch: { name: 'Kochi HQ (Demo)' },
      paymentStatus: 'pending',
      type: 'NEW_BUSINESS',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.opportunities = [created as any, ...store.opportunities];
    return created;
  }
  if (path.startsWith('/opportunities/')) {
    const oppId = path.split('/')[2];
    const found = store.opportunities.find((o) => o.id === oppId) || store.opportunities[0];
    if (method === 'get') return { ...found, contacts: store.contacts.slice(0, 1), paymentRecords: [] };
    if (method === 'put' || method === 'patch') {
      store.opportunities = store.opportunities.map((o) => (o.id === oppId ? { ...o, ...body, updatedAt: new Date().toISOString() } : o));
      return store.opportunities.find((o) => o.id === oppId) || found;
    }
    if (method === 'delete') {
      store.opportunities = store.opportunities.filter((o) => o.id !== oppId);
      return { success: true };
    }
  }

  // ---- Follow-Ups ----
  if (path === '/follow-ups' && method === 'get') {
    const active = store.followUps.filter((t) => t.status !== 'completed');
    return {
      tasks: store.followUps,
      counts: {
        active: active.length,
        overdue: 1,
        today: 2,
        upcoming: Math.max(0, active.length - 3),
      },
      pagination: { page: 1, limit: 1000, total: store.followUps.length, totalPages: 1 },
    };
  }
  if (path === '/follow-ups' && method === 'post') {
    const created = {
      id: `tour-fu-${Date.now()}`,
      subject: body.subject || 'New Sandbox Follow-up',
      description: body.description || '',
      status: 'not_started' as const,
      priority: body.priority || ('medium' as const),
      dueDate: body.dueDate || isoDaysFromNow(1),
      assignedTo: DUMMY_USERS[1],
      createdBy: DUMMY_USERS[1],
      branch: DUMMY_BRANCHES[0],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.followUps = [created as any, ...store.followUps];
    return created;
  }
  if (path === '/follow-ups/bulk-status' && method === 'put') {
    const ids: string[] = body.ids || [];
    store.followUps = store.followUps.map((f) => (ids.includes(f.id) ? { ...f, status: body.status } : f));
    return { updated: ids.length, skipped: 0 };
  }
  if (path.startsWith('/follow-ups/')) {
    const fid = path.split('/')[2];
    if (method === 'put' || method === 'patch') {
      store.followUps = store.followUps.map((f) => (f.id === fid ? { ...f, ...body } : f));
      return store.followUps.find((f) => f.id === fid);
    }
  }

  // ---- Calls ----
  if (path === '/calls/stats') {
    return {
      totalCalls: 42,
      outboundCalls: 28,
      inboundCalls: 14,
      missedCalls: 4,
      completedCalls: 34,
      connectedCalls: 34,
      avgDuration: 275,
      callsWithRecording: 31,
      period: mergedParams.period || 'week',
    };
  }
  if (path === '/calls') {
    return {
      calls: store.calls,
      pagination: { page: 1, limit: 25, total: store.calls.length, totalPages: 1 },
    };
  }

  // ---- Contacts, Accounts, Products ----
  if (path === '/contacts/blocked') return { contacts: [] };
  if (path === '/contacts' && method === 'get') {
    return { contacts: store.contacts, total: store.contacts.length, pagination: { page: 1, limit: 50, total: store.contacts.length, totalPages: 1 } };
  }
  if (path.startsWith('/contacts/')) return store.contacts[0];

  if (path === '/accounts' && method === 'get') {
    return { accounts: store.accounts, total: store.accounts.length, pagination: { page: 1, limit: 50, total: store.accounts.length, totalPages: 1 } };
  }
  if (path.startsWith('/accounts/')) return store.accounts[0];

  if (path === '/products' && method === 'get') {
    return { products: store.products, total: store.products.length };
  }

  // ---- Global Search ----
  if (path === '/search/global' || path === '/search/suggestions') {
    const q = String(mergedParams.q || '').toLowerCase();
    const matchedLeads = store.leads
      .filter((l) => !q || `${l.firstName} ${l.lastName || ''} ${l.email}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((l) => ({ id: l.id, type: 'lead', title: `${l.firstName} ${l.lastName || ''}`, subtitle: `${l.enquiryAbout} • ${l.phone}`, url: `/leads/${l.id}` }));
    return { results: matchedLeads, suggestions: matchedLeads, leads: store.leads.slice(0, 4), contacts: store.contacts.slice(0, 2), opportunities: store.opportunities.slice(0, 2) };
  }

  // ---- Active Campaigns & Reports & Secondary Modules ----
  if (path === '/ads/meta/lead-campaigns') {
    return [
      { id: 'camp-1', name: 'AI Bootcamp — Q4 Cohort' },
      { id: 'camp-2', name: 'UAE Executive MBA Campaign' },
      { id: 'camp-3', name: 'Website Brochure Download' },
    ];
  }
  if (path === '/analytics/ai-insight') {
    return {
      insight: 'Call connectivity rose 23.5% this week — leads contacted within 15 minutes are converting at 2.4x the baseline rate.',
      source: 'computed',
    };
  }
  if (path === '/analytics/expected-revenue') {
    const openDeals = store.opportunities.filter((o) => o.stage !== 'closed_won' && o.stage !== 'closed_lost');
    const totalExpected = openDeals.reduce((s, o) => s + o.amount, 0);
    return {
      periodLabel: 'This Month (Sandbox)',
      periodStart: isoHoursAgo(24 * 15),
      periodEnd: isoDaysFromNow(15),
      summary: {
        totalExpectedRevenue: totalExpected,
        currentPeriodAmount: totalExpected,
        currentPeriodCount: openDeals.length,
        carriedForwardAmount: 0,
        carriedForwardCount: 0,
        upcomingAmount: 0,
        upcomingCount: 0,
        noCloseDateAmount: 0,
        noCloseDateCount: 0,
      },
      deals: openDeals.map((o) => ({
        id: o.id,
        name: o.name,
        customerName: o.account.name,
        ownerName: `${o.owner?.firstName || ''} ${o.owner?.lastName || ''}`.trim(),
        branchName: o.branch?.name || 'Kochi HQ (Demo)',
        stage: o.stage,
        amount: o.amount,
        probability: o.probability,
        closeDate: o.closeDate || null,
        status: 'current',
      })),
    };
  }
  if (path === '/analytics/sales-book') {
    return store.opportunities
      .filter((o) => o.stage === 'closed_won')
      .map((o) => ({
        id: o.id,
        opportunityName: o.name,
        customerName: o.account.name,
        amount: o.amount,
        closeDate: o.closeDate || o.updatedAt,
        ownerName: `${o.owner?.firstName || ''} ${o.owner?.lastName || ''}`.trim(),
        branchName: o.branch?.name || 'Kochi HQ (Demo)',
        paymentStatus: o.paymentStatus || 'paid',
      }));
  }
  if (path === '/analytics/user-sales' || path === '/analytics/top-performers' || path === '/reports/user-performance-details') {
    return DUMMY_USERS.map((u, idx) => ({
      userId: u.id,
      id: u.id,
      name: `${u.firstName} ${u.lastName}`,
      userName: `${u.firstName} ${u.lastName}`,
      branch: idx === 3 ? 'Dubai Hub (Demo)' : idx === 2 ? 'Calicut Campus (Demo)' : 'Kochi HQ (Demo)',
      totalLeads: 14 - idx * 2,
      contactedLeads: 11 - idx * 2,
      wonDeals: 3 - Math.min(2, idx),
      revenue: (3 - Math.min(2, idx)) * 145000,
      totalCalls: 32 - idx * 5,
    }));
  }
  if (path === '/analytics/top-leads') {
    return store.leads.slice(0, 5);
  }
  if (path === '/reports/daily-report') {
    return {
      table: DUMMY_USERS.map((u, idx) => ({
        userId: u.id,
        userName: `${u.firstName} ${u.lastName}`,
        role: u.position,
        branchName: idx === 3 ? 'Dubai Hub (Demo)' : 'Kochi HQ (Demo)',
        totalCalls: 24 - idx * 4,
        connectedCalls: 19 - idx * 3,
        totalDuration: (48 - idx * 7) * 60,
        leadsAssigned: 8 - idx,
        leadsContacted: 7 - idx,
        followUpsCompleted: 5 - idx,
        wonDeals: idx < 2 ? 1 : 0,
      })),
      summary: {
        totalCalls: 72,
        connectedCalls: 56,
        totalDuration: 9420,
        leadsAssigned: 26,
        wonDeals: 2,
      },
    };
  }
  if (path === '/reports/lead-distribution') {
    return {
      leads: store.leads,
      summary: {
        total: store.leads.length,
        byUser: DUMMY_USERS.map((u) => ({ userId: u.id, name: `${u.firstName} ${u.lastName}`, count: 2 })),
        byDate: [{ date: new Date().toISOString().slice(0, 10), count: store.leads.length }],
      },
    };
  }
  if (path === '/emi-schedules') {
    return {
      schedules: [
        {
          id: 'tour-emi-1',
          opportunityId: 'tour-opp-6',
          opportunity: store.opportunities[5],
          totalAmount: 145000,
          paidAmount: 50000,
          remainingAmount: 95000,
          status: 'active',
          installments: [
            { id: 'inst-1', installmentNumber: 1, amount: 50000, dueDate: isoHoursAgo(72), status: 'paid', paidDate: isoHoursAgo(72) },
            { id: 'inst-2', installmentNumber: 2, amount: 47500, dueDate: isoDaysFromNow(15), status: 'pending' },
            { id: 'inst-3', installmentNumber: 3, amount: 47500, dueDate: isoDaysFromNow(45), status: 'pending' },
          ],
          createdAt: isoHoursAgo(72),
          updatedAt: isoHoursAgo(72),
        },
      ],
    };
  }
  if (path === '/events') {
    return {
      events: [
        {
          id: 'tour-evt-1',
          title: 'AI Bootcamp Live Demo — Siddharth Krishnan',
          description: '1-on-1 curriculum walkthrough & Q&A',
          startTime: isoHoursAgo(-2),
          endTime: isoHoursAgo(-3),
          type: 'meeting',
          createdBy: DUMMY_USERS[1],
        },
        {
          id: 'tour-evt-2',
          title: 'Dubai Executive MBA Admissions Panel',
          description: 'Group orientation with Neha Sharma',
          startTime: isoDaysFromNow(1),
          endTime: isoDaysFromNow(1),
          type: 'call',
          createdBy: DUMMY_USERS[3],
        },
      ],
    };
  }
  if (path === '/checkins') {
    return {
      checkIns: [
        { id: 'chk-1', type: 'CHECK_IN', address: 'Infopark Phase 2, Kakkanad, Kochi (Demo)', latitude: 10.0159, longitude: 76.3419, user: DUMMY_USERS[1], createdAt: isoHoursAgo(2) },
        { id: 'chk-2', type: 'CHECK_IN', address: 'Cyberpark, Kozhikode (Demo)', latitude: 11.2488, longitude: 75.8344, user: DUMMY_USERS[2], createdAt: isoHoursAgo(4) },
      ],
      total: 2,
    };
  }
  if (path === '/commissions') {
    return [
      { id: 'comm-1', amount: 8500, status: 'approved', rate: 10, user: DUMMY_USERS[1], opportunity: store.opportunities[4], createdAt: isoHoursAgo(20) },
    ];
  }
  if (path.includes('campaigns')) {
    return [
      { id: 'camp-1', name: 'AI Bootcamp — Q4 Cohort (Demo)', status: 'ACTIVE', leadsCount: 48, spend: 32500 },
      { id: 'camp-2', name: 'UAE Executive MBA Campaign (Demo)', status: 'ACTIVE', leadsCount: 29, spend: 54000 },
    ];
  }

  // Safe default fallback for any other route in Sandbox Mode:
  // Returning [] for unmapped GETs satisfies both direct `.map()`/`.filter()` callers
  // AND optional-chained wrapper callers (`data?.items || []` -> `[]`).
  if (method !== 'get') {
    return { success: true, sandbox: true, message: 'Simulated in Training Sandbox (no live data modified)' };
  }
  return [];
}

export async function handleTourSandboxRequest(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = config.url || '/';
  const body = parseBody(config.data);
  const data = computeSandboxPayload(method, rawUrl, (config.params as Record<string, any>) || {}, body);

  return {
    data,
    status: 200,
    statusText: 'OK (Training Sandbox)',
    headers: { 'x-pype-sandbox': 'true' },
    config,
  };
}
