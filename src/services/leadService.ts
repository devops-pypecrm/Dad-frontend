import { api } from './api';

export interface Lead {
    id: string;
    firstName: string;
    lastName?: string;
    email: string;
    phone?: string;
    secondaryPhone?: string;
    company?: string;
    enquiryAbout?: string;
    jobTitle?: string;
    leadScore: number;
    nextFollowUp?: string;
    status: string;
    // Won/Lost outcome of the opportunity this lead converted into (null if not converted or still open)
    closedOpportunityStatus?: 'Won' | 'Lost' | null;
    // Team of the opportunity's owner AT THE MOMENT it was marked closed_won — a
    // point-in-time snapshot, null if not won or won before this field existed (no backfill).
    wonTeamName?: string | null;
    // Whether this lead actually has a real Opportunity behind it (only present on GET /leads/:id).
    // Don't infer "converted" from `status` alone — 'won'/'lost'/'converted' can also just be a
    // manually-picked custom status unrelated to any real conversion.
    isConverted?: boolean;
    source: string;
    assignedTo?: {
        id: string;
        firstName: string;
        lastName: string;
    };
    address?: {
        street: string;
        city: string;
        state: string;
        country: string;
        zip: string;
    };
    activities?: {
        type: string;
        description: string;
        createdAt: string;
        createdBy: string;
    }[];
    // Re-enquiry fields
    isReEnquiry?: boolean;
    reEnquiryCount?: number;
    lastEnquiryDate?: string;
    originalLeadId?: string | null; // set when this is a repeat enquiry kept as its own lead (org setting)
    country?: string;
    countryCode?: string;
    phoneCountryCode?: string;
    sourceDetails?: {
        message?: string;
        originalSource?: string;
        campaignName?: string;
        metaCampaignName?: string;
        metaCreatedTime?: string;
        rawPayload?: any;
    };
    branchId?: string;
    branch?: {
        name: string;
    };
    interactions?: {
        description: string;
        date: string;
    }[];
    createdAt: string;
    updatedAt: string;
}

export interface LeadQueryParams {
    status?: string;
    source?: string;
    campaignId?: string;
    assignedTo?: string;
    search?: string;
    notesSearch?: string;
    page?: number;
    pageSize?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    branchId?: string;
    startDate?: string;
    endDate?: string;
}

export interface CreateLeadData {
    firstName: string;
    lastName?: string;
    email?: string;
    phone?: string;
    secondaryPhone?: string;
    company?: string;
    jobTitle?: string;
    leadScore?: number;
    status?: string;
    source: string;
    assignedTo?: string;
    address?: {
        street?: string;
        city?: string;
        state?: string;
        country?: string;
        zip?: string;
    };
    phoneCountryCode?: string;
    country?: string;
    countryCode?: string;
    branchId?: string;
    enquiryAbout?: string;
    campaignName?: string;
    campaign?: string;
}

export type UpdateLeadData = Partial<CreateLeadData>;

export const getLeads = async (params?: LeadQueryParams) => {
    const response = await api.get('/leads', { params });
    return response.data;
};

export const getLeadById = async (id: string) => {
    const response = await api.get(`/leads/${id}`);
    return response.data;
};

export const createLead = async (data: CreateLeadData) => {
    try {
        const response = await api.post('/leads', data);
        return response.data;
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } };
        throw err.response?.data || error;
    }
};

export const updateLead = async (id: string, data: UpdateLeadData) => {
    const response = await api.put(`/leads/${id}`, data);
    return response.data;
};

export const deleteLead = async (id: string) => {
    const response = await api.delete(`/leads/${id}`);
    return response.data;
};

export interface ImportLeadsOptions {
    assignmentRuleId?: string;
    applyAssignmentRules?: boolean;
    splitUserIds?: string[];
    flagAsReEnquiry?: boolean;
    splitStartIndex?: number;
    // Ties the batches of one file together in the saved import history.
    importSessionId?: string;
    fileName?: string;
    totalRowsInFile?: number;
}

export interface ImportNotCreatedRow {
    row: number;
    name: string;
    phone: string;
    outcome: 'blocked' | 'duplicate_skipped' | 're_enquiry' | 'error';
    reason: string;
    existingLeadId?: string;
}

export interface ImportLeadsResult {
    created: number;
    reEnquiries: number;
    duplicates: number;
    blocked?: number;
    errors?: { lead: unknown; error: string }[];
    notCreated?: ImportNotCreatedRow[];
    importJobId?: string;
    nextSplitIndex?: number;
}

export interface ImportJobSummary {
    id: string;
    status: string;
    total: number;
    successCount: number;
    failureCount: number;
    createdAt: string;
    createdBy?: { firstName?: string; lastName?: string; email?: string };
    metadata?: {
        fileName?: string | null; importSessionId?: string | null; totalRowsInFile?: number | null;
        created?: number; reEnquiries?: number; duplicatesSkipped?: number; blocked?: number; errored?: number; resumeMode?: boolean;
    };
}

export const getImportJobs = async (): Promise<ImportJobSummary[]> => {
    const response = await api.get('/import/jobs');
    return response.data.jobs;
};

export const getImportJobRows = async (id: string): Promise<ImportNotCreatedRow[]> => {
    const response = await api.get(`/import/job/${id}`);
    return Array.isArray(response.data?.errors) ? response.data.errors : [];
};

// The server processes import rows one at a time (duplicate check + assignment
// rules + insert per row), so a single batch must stay small enough to finish
// well inside this timeout even for orgs with a large existing lead table.
const IMPORT_BATCH_TIMEOUT_MS = 5 * 60 * 1000;

export const importLeads = async (leads: CreateLeadData[], options?: ImportLeadsOptions): Promise<ImportLeadsResult> => {
    const payload = options ? { leads, ...options } : leads;
    const response = await api.post('/leads/bulk', payload, { timeout: IMPORT_BATCH_TIMEOUT_MS });
    return response.data;
};

export const bulkAssignLeads = async (leadIds: string[], assignedTo: string) => {
    const response = await api.post('/leads/bulk-assign', { leadIds, assignedTo });
    return response.data;
};

export const bulkLeadAction = async (action: string, leadIds: string[], data?: any) => {
    const response = await api.post('/bulk/leads', { action, leadIds, data });
    return response.data;
};

export const getLeadHistory = async (id: string) => {
    const response = await api.get(`/leads/${id}/history`);
    return response.data;
};

export interface LeadTransferLogParams {
    page?: number;
    pageSize?: number;
    search?: string;
    startDate?: string;
    endDate?: string;
}

export const getLeadTransferLog = async (params?: LeadTransferLogParams) => {
    const response = await api.get('/leads/transfer-log', { params });
    return response.data;
};

export interface ReEnquiryEvent {
    // 're_enquiry' events keep their original eventIndex (used for splitReEnquiryIntoLead);
    // 'follow_up' events always have eventIndex: null, they can't be split.
    type: "re_enquiry" | "follow_up";
    eventIndex: number | null;
    date: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    source: string | null;
    details: Record<string, any> | null;
    hasFullSnapshot: boolean;
    alreadySplitLeadId: string | null;
    // Only present on 're_enquiry' events.
    enquiryAbout?: string | null;
    // Only present on 'follow_up' events.
    followUp?: {
        id: string;
        subject: string | null;
        description: string | null;
        status: string | null;
        priority: string | null;
        assignedTo: { id: string; firstName: string; lastName: string } | null;
    } | null;
}
export interface ReEnquiryHistory {
    leadId: string;
    currentName: string;
    currentPhone: string;
    currentEmail?: string | null;
    reEnquiryCount: number;
    events: ReEnquiryEvent[];
}
export const getReEnquiryHistory = async (leadId: string): Promise<ReEnquiryHistory> => {
    const response = await api.get(`/leads/${leadId}/re-enquiry-history`);
    return response.data;
};

export const getReEnquiryLeads = async () => {
    const response = await api.get('/leads/re-enquiries');
    return response.data;
};

export interface LeadHealthListParams {
    page?: number;
    pageSize?: number;
    branchId?: string;
    startDate?: string;
    endDate?: string;
    assignedTo?: string;
    source?: string;
    status?: string;
}

export const getUnattendedLeads = async (params?: LeadHealthListParams) => {
    const response = await api.get('/leads/unattended', { params });
    return response.data;
};

export const getNoActivityLeads = async (params?: LeadHealthListParams) => {
    const response = await api.get('/leads/no-activity', { params });
    return response.data;
};

export const getDuplicateLeads = async () => {
    const response = await api.get('/leads/duplicates');
    return response.data;
};

// --- No-activity clean-up tool ---
export interface NoActivityStatus {
    id: string;
    label: string;
    category: 'active' | 'closed' | 'invalid';
    source: 'system' | 'ai' | 'keywords';
    leadCount?: number;
}

export interface NoActivityCleanupFilters {
    statuses: string[];
    inactiveDays?: number;
    createdBefore?: string;
    createdAfter?: string;
    ownerIds?: string[];
    includeUnassigned?: boolean;
    neverContacted?: boolean;
}

export interface NoActivityCleanupPreview {
    total: number;
    inactiveDays: number;
    byStatus: { status: string; count: number }[];
    oldestCreated: string | null;
    newestCreated: string | null;
    sample: { id: string; firstName: string; lastName?: string | null; phone: string; status: string; createdAt: string; updatedAt: string }[];
}

export const getNoActivityStatuses = async (refresh = false): Promise<NoActivityStatus[]> => {
    const response = await api.get('/leads/no-activity/statuses', { params: refresh ? { refresh: 1 } : undefined });
    return response.data.statuses;
};

export const previewNoActivityCleanup = async (filters: NoActivityCleanupFilters): Promise<NoActivityCleanupPreview> => {
    const response = await api.post('/leads/no-activity/cleanup/preview', filters);
    return response.data;
};

export const executeNoActivityCleanup = async (filters: NoActivityCleanupFilters, expectedCount: number): Promise<{ deleted: number }> => {
    const response = await api.post('/leads/no-activity/cleanup/execute', { ...filters, expectedCount });
    return response.data;
};
