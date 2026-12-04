import React, { useState, useMemo, useCallback, useEffect } from "react"
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import { type RowSelectionState } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { columns } from "./columns"
import { getLeads, type Lead } from "@/services/leadService"
import { getTasks, type Task } from "@/services/taskService"
import { getFollowUps } from "@/services/followUpService"
import { FollowUpMobileCard } from "@/pages/follow-ups/FollowUpMobileCard"
import { getUsers } from "@/services/userService"
import { useEntityTotalCount } from "@/hooks/useEntityTotalCount"
import { getBranches } from "@/services/settingsService"
import { EnvironmentWarning } from "@/components/shared/EnvironmentWarning"
import { LoadingCard } from "@/components/ui/loading-spinner"
import * as XLSX from 'xlsx'
import { toast } from "sonner"
import { cn, formatWhatsAppNumber, formatPhoneForCall } from "@/lib/utils"
import { formatIST, toISTDateString, getISTNow } from "@/lib/dateUtils"
import { isMobileApp, initiateCall as initiateCallBridge } from "@/utils/mobileBridge"
import { Button } from "@/components/ui/button"
import { Link, useSearchParams } from "react-router-dom"
import {
  Plus,
  Phone,
  MessageCircle,
  CalendarCheck,
  RefreshCw,
  Download,
  ArrowUpDown,
  Users,
  CheckCircle2,
  X,
  Building,
  LayoutGrid,
  Search,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  Globe,
  Megaphone,
  PieChart as PieChartIcon
} from "lucide-react"
import { BulkActionsToolbar } from "@/components/shared/BulkActionsToolbar"
import { BulkAssignDialog } from "./BulkAssignDialog"
import { BulkStatusDialog } from "./BulkStatusDialog"
import { BulkScheduleFollowUpDialog } from "./BulkScheduleFollowUpDialog"
import { BulkSendEmailDialog } from "./BulkSendEmailDialog"
import { DeleteConfirmationDialog } from "@/components/shared/DeleteConfirmationDialog"
import { bulkLeadAction } from "@/services/leadService"
import { isOrgAdmin as checkIsOrgAdmin, isManager } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel
} from "@/components/ui/select"

// --- Sidebar Item Component (removed - now using dropdown) ---


import { 
  format, 
  isSameDay, 
  isPast, 
  isFuture, 
  isToday,
  subDays,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subMonths,
  addMonths,
  eachDayOfInterval,
  isBefore,
  isAfter
} from "date-fns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ResponsiveContainer, PieChart as RechartsPie, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { CHART_COLORS } from "@/components/dashboard-v2/chartColors"
import { LeadTableRow } from "./LeadTableRow"
import { FILTER_CARD_CLASS, FILTER_ICON_CLASS, FILTER_LABEL_CLASS, FILTER_TRIGGER_CLASS } from "./filterStyles"
import { useLeadStatuses } from "@/hooks/useLeadStatuses"
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar as CalendarIcon } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"

// --- Helper Components & Logiccc ---


// Task Table Component (Simple version for Follow Ups view)
function TaskTable({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <div className="text-center py-8 text-muted-foreground">No tasks found.</div>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Subject</TableHead>
          <TableHead>Related To</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Assigned To</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => {
          let statusClassName = "capitalize ";
          switch (task.status) {
            case 'completed': statusClassName += "bg-success/10 text-success border-success/20"; break;
            case 'in_progress': statusClassName += "bg-warning/10 text-warning border-warning/20"; break;
            case 'deferred': statusClassName += "bg-muted text-muted-foreground border-border"; break;
            case 'not_started': default: statusClassName += "bg-blue-500/10 text-blue-500 border-blue-500/20"; break;
          }

          return (
            <TableRow key={task.id}>
              <TableCell className="font-medium">{task.subject}</TableCell>
              <TableCell>
                {task.relatedTo ? `${task.onModel}: ${task.relatedTo.firstName || task.relatedTo.name || ''} ${task.relatedTo.lastName || ''}`.trim() : '-'}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className={statusClassName}>
                  {task.status.replace('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell>{task.dueDate ? formatIST(task.dueDate, 'MMM d, yyyy') : '-'}</TableCell>
              <TableCell>{task.assignedTo?.firstName || 'Unknown'} {task.assignedTo?.lastName || ''}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

// Chart Components
const StatusPieChart = React.memo(({ data }: { data: { name: string; value: number }[] }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <ResponsiveContainer minWidth={1} minHeight={1} width="100%" height={340}>
      <RechartsPie>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={90}
          paddingAngle={3}
          dataKey="value"
          nameKey="name"
          labelLine={false}
          label={({ cx, cy, midAngle = 0, outerRadius: r, value }) => {
            const RADIAN = Math.PI / 180;
            const radius = r + 16;
            const x = cx + radius * Math.cos(-midAngle * RADIAN);
            const y = cy + radius * Math.sin(-midAngle * RADIAN);
            return (
              <text
                x={x}
                y={y}
                textAnchor={x > cx ? "start" : "end"}
                dominantBaseline="central"
                fontFamily="Poppins, sans-serif"
                fontSize={12}
                fill="hsl(var(--foreground))"
              >
                {total ? `${Math.round((value / total) * 100)}%` : "0%"}
              </text>
            );
          }}
        >
          {data.map((entry, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip
          contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontFamily: "Poppins, sans-serif" }}
          itemStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value?: number, name?: string) => [`${value ?? 0} leads`, name ?? ""]}
        />
        <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 12, fontFamily: "Poppins, sans-serif" }} />
      </RechartsPie>
    </ResponsiveContainer>
  );
});

const VerticalBarChart = React.memo(({ data }: { data: { name: string; value: number }[] }) => (
  <ResponsiveContainer minWidth={1} minHeight={1} width="100%" height={Math.max(340, data.length * 44)}>
    <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
      <XAxis type="number" tick={{ fontSize: 12, fontFamily: "Poppins, sans-serif", fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
      <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 12, fontFamily: "Poppins, sans-serif", fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
      <Tooltip
        cursor={{ fill: "hsl(var(--muted))" }}
        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontFamily: "Poppins, sans-serif" }}
        itemStyle={{ color: "hsl(var(--foreground))" }}
      />
      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} barSize={22}>
        {data.map((entry, index) => <Cell key={`bar-cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
));


const formatSourceLabel = (src: string) => {
  if (!src) return 'Unknown';
  if (src === 'meta_leadgen') return 'Meta Ads';
  if (src === 'meta_ads') return 'Meta Ads (Custom)';
  if (src === 'google_ads') return 'Google Ads';
  if (src === 'facebook_payload') return 'Facebook Lead';
  if (src === 'lead_squared') return 'LeadSquared';
  return src.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

// --- Mobile Lead Card ---
const LeadCard = ({ lead }: { lead: Lead }) => {
  const phone = formatWhatsAppNumber(lead.phone, lead.phoneCountryCode); // digits-only for WhatsApp
  const callPhone = formatPhoneForCall(lead.phone, lead.phoneCountryCode); // +E.164 for tel: link

  const handleWhatsApp = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!phone) {
      toast.error('No phone number available for this lead');
      return;
    }

    const callSessionId = crypto.randomUUID();

    try {
      const userInfo = localStorage.getItem('userInfo');
      const token = userInfo ? JSON.parse(userInfo).token : null;
      await fetch(`/api/interactions/leads/${lead.id}/quick-log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ type: 'whatsapp', phoneNumber: phone, callSessionId })
      });
    } catch (err) {
      console.warn('Failed to log WhatsApp interaction:', err);
    }
    window.location.href = `https://wa.me/${phone}`;
  };

  const handleCall = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!phone) return;

    const callSessionId = crypto.randomUUID();

    // DUAL TRIGGER: Try bridge AND standard tel link for reliability
    initiateCallBridge(phone, callSessionId);
    
    // Always fire tel link on mobile just in case bridge is restricted
    if (isMobileApp() || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      window.location.href = `tel:${callPhone}`;
    }

    try {
      const userInfo = localStorage.getItem('userInfo');
      const token = userInfo ? JSON.parse(userInfo).token : null;
      await fetch(`/api/interactions/leads/${lead.id}/quick-log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ type: 'call', phoneNumber: phone, callSessionId })
      });
    } catch (err) {
      console.warn('Failed to log Call interaction:', err);
    }
  };

  const { getStatusDetails } = useLeadStatuses();
  const { label, color } = getStatusDetails(lead.status);

  return (
    <Card className="shadow-sm border-l-4 overflow-hidden mb-3" style={{ borderLeftColor: color }}>
      <CardContent className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h4 className="font-bold text-foreground truncate">{lead.firstName} {lead.lastName}</h4>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p className="text-xs text-muted-foreground truncate font-medium">{lead.phone || 'No phone'}</p>
              {lead.phone && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(lead.phone!);
                    toast.success('Number copied');
                  }}
                  className="p-1 hover:bg-primary/10 rounded-md text-muted-foreground/60 hover:text-primary transition-colors"
                  title="Copy Number"
                >
                  <Copy className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <Badge 
            variant="outline" 
            className="text-[10px] uppercase font-bold tracking-tighter"
            style={{ 
              backgroundColor: `${color}15`,
              color: color,
              borderColor: `${color}30`
            }}
          >
            {label}
          </Badge>
        </div>

        <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Plus className="h-3 w-3" />
            <span>{formatIST(lead.createdAt, 'MMM d')}</span>
          </div>
          {(lead.sourceDetails?.campaignName || lead.sourceDetails?.metaCampaignName) && (
            <div className="flex items-center gap-1 text-primary/80 font-medium truncate max-w-[150px]">
              <span className="w-1 h-1 rounded-full bg-primary/40" />
              <span className="truncate">{lead.sourceDetails?.campaignName || lead.sourceDetails?.metaCampaignName}</span>
            </div>
          )}
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-border">
          <div className="flex gap-4">
            <Button
              size="sm"
              variant="outline"
              className="h-10 w-10 p-0 text-success border-success/20 hover:bg-success/10 rounded-xl"
              onClick={handleWhatsApp}
              title="WhatsApp"
            >
              <MessageCircle className="h-5 w-5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-10 w-10 p-0 text-info border-info/20 hover:bg-info/10 rounded-xl"
              onClick={handleCall}
              title="Call"
            >
              <Phone className="h-5 w-5" />
            </Button>
          </div>
          <Link to={`/leads/${lead.id}`}>
            <Button size="sm" variant="ghost" className="text-xs h-10 px-4 rounded-xl font-bold uppercase tracking-tight text-primary">
              Details
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default function LeadsPage() {
  const { statuses, getStatusDetails } = useLeadStatuses()
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const updateSearchParams = useCallback((newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, val]) => {
      if (val === undefined || val === null || val === '') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  // Default view is 'all-leads' if not specified
  const currentView = searchParams.get('view') || 'all-leads';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentOwner = searchParams.get('owner') || 'all';
  const currentBranch = searchParams.get('branch') || 'all';
  const currentSource = searchParams.get('source') || 'all';
  const currentCampaign = searchParams.get('campaignId') || 'all';
  const currentStatus = searchParams.get('status') || 'all';

  // Save active filters to sessionStorage whenever they change
  useEffect(() => {
    const paramsString = searchParams.toString();
    if (paramsString) {
      sessionStorage.setItem('last-leads-filters', paramsString);
    }
  }, [searchParams]);

  // Restore filters on mount if URL is empty
  useEffect(() => {
    if (!searchParams.get('view')) {
      const savedFilters = sessionStorage.getItem('last-leads-filters');
      if (savedFilters) {
        setSearchParams(new URLSearchParams(savedFilters));
      }
    }
  }, []);

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [notesSearchTerm, setNotesSearchTerm] = useState("");
  const [debouncedNotesSearchTerm, setDebouncedNotesSearchTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedNotesSearchTerm(notesSearchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [notesSearchTerm]);

  const [isBulkAssignDialogOpen, setIsBulkAssignDialogOpen] = useState(false);
  const [isBulkStatusDialogOpen, setIsBulkStatusDialogOpen] = useState(false);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [isBulkFollowUpDialogOpen, setIsBulkFollowUpDialogOpen] = useState(false);
  const [isBulkEmailDialogOpen, setIsBulkEmailDialogOpen] = useState(false);

  // Export scope dialog - "All" (current filters, client-side), "Users", or
  // "Campaign". The latter two fetch their own fresh set of leads from the
  // server (not just whatever's currently loaded on screen) so the export
  // isn't limited to the first 1000 rows already in memory.
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportScope, setExportScope] = useState<'all' | 'users' | 'campaign'>('all');
  const [exportUserIds, setExportUserIds] = useState<string[]>([]);
  const [exportCampaignIds, setExportCampaignIds] = useState<string[]>([]);
  const [exportUserSearch, setExportUserSearch] = useState('');
  const [exportCampaignSearch, setExportCampaignSearch] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Searchable "Assigned To" filter dropdown (the plain Select had no way to
  // search a long user list).
  const [ownerFilterOpen, setOwnerFilterOpen] = useState(false);
  const [ownerSearch, setOwnerSearch] = useState('');

  const pageSize = parseInt(searchParams.get('pageSize') || '50', 10);
  const setPageSize = (val: number | ((prev: number) => number)) => {
    const next = typeof val === 'function' ? val(pageSize) : val;
    updateSearchParams({ pageSize: next.toString() });
  };

  const dateFrom = searchParams.get('dateFrom') || '';
  const dateTo = searchParams.get('dateTo') || '';
  const dateFilter = useMemo(() => ({ from: dateFrom, to: dateTo }), [dateFrom, dateTo]);

  const hasActiveFilters = useMemo(() => {
    return (
      currentView !== 'all-leads' ||
      currentStatus !== 'all' ||
      currentOwner !== 'all' ||
      currentBranch !== 'all' ||
      currentSource !== 'all' ||
      currentCampaign !== 'all' ||
      dateFrom !== '' ||
      dateTo !== ''
    );
  }, [currentView, currentStatus, currentOwner, currentBranch, currentSource, currentCampaign, dateFrom, dateTo]);


  const handleClearAllFilters = () => {
    setSearchParams(new URLSearchParams({
      view: 'all-leads',
      status: 'all',
      sort: 'newest',
      owner: 'all',
      branch: 'all',
      source: 'all'
    }));
  };
  const setDateFilter = (val: { from: string; to: string } | ((prev: { from: string; to: string }) => { from: string; to: string })) => {
    const next = typeof val === 'function' ? val({ from: dateFrom, to: dateTo }) : val;
    updateSearchParams({ dateFrom: next.from || undefined, dateTo: next.to || undefined });
  };

  const backendDateFilter = useMemo(() => {
    // Use the IST calendar day (not the viewer's local day / UTC day) so "Today"/"Last 7 days"
    // etc. match the IST-aligned day boundaries the backend filters createdAt by.
    const todayStr = toISTDateString();

    if (currentView === 'today-leads' || currentView === 'today') {
      return { from: todayStr, to: todayStr };
    }
    if (currentView === 'yesterday-leads' || currentView === 'yesterday') {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const yesterdayStr = toISTDateString(d);
      return { from: yesterdayStr, to: yesterdayStr };
    }
    if (currentView === 'today-yesterday') {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const yesterdayStr = toISTDateString(d);
      return { from: yesterdayStr, to: todayStr };
    }
    if (currentView === 'last-7-days') {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      const startStr = toISTDateString(d);
      return { from: startStr, to: todayStr };
    }
    if (currentView === 'last-14-days') {
      const d = new Date();
      d.setDate(d.getDate() - 13);
      const startStr = toISTDateString(d);
      return { from: startStr, to: todayStr };
    }
    if (currentView === 'last-28-days') {
      const d = new Date();
      d.setDate(d.getDate() - 27);
      const startStr = toISTDateString(d);
      return { from: startStr, to: todayStr };
    }
    if (currentView === 'last-30-days') {
      const d = new Date();
      d.setDate(d.getDate() - 29);
      const startStr = toISTDateString(d);
      return { from: startStr, to: todayStr };
    }

    return dateFilter;
  }, [currentView, dateFilter]);

  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
  const isOrgAdmin = checkIsOrgAdmin(userInfo);
  const isAdminOrManager = isOrgAdmin || isManager(userInfo);

  const [isDeleting, setIsDeleting] = useState(false);

  // Manual refresh function
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['leads'] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };

  // --- Data Fetching ---
  // 1. Leads
  const { data: leadData, isLoading: leadsLoading, isFetching: leadsFetching } = useQuery({
    queryKey: ['leads', 'all', currentOwner, currentBranch, currentSource, currentCampaign, currentStatus, backendDateFilter, debouncedSearchTerm, debouncedNotesSearchTerm],
    queryFn: () => getLeads({
      pageSize: 1000,
      search: debouncedSearchTerm || undefined,
      notesSearch: debouncedNotesSearchTerm || undefined,
      assignedTo: currentOwner === 'all' ? undefined : currentOwner,
      branchId: currentBranch === 'all' ? undefined : currentBranch,
      source: currentSource === 'all' ? undefined : currentSource,
      campaignId: currentCampaign !== 'all' ? currentCampaign : undefined,
      status: currentStatus === 'all' ? undefined : currentStatus,
      startDate: backendDateFilter.from || undefined,
      endDate: backendDateFilter.to || undefined
    }),
    placeholderData: keepPreviousData,
  });

  // Not Meta-only anymore - covers any lead with a tagged campaign, including
  // bulk-imported ones (e.g. "Albania", "Virginia" study-abroad batches), so
  // this always fetches regardless of the Source filter.
  const { data: activeCampaigns = [] } = useQuery({
    queryKey: ['active-lead-campaigns'],
    queryFn: async () => {
      const { getActiveLeadCampaigns } = await import('@/services/adService');
      return getActiveLeadCampaigns();
    },
    staleTime: 5 * 60 * 1000,
  });

  const leadsTotalCount = useEntityTotalCount('leads', '/leads');

  const { data: sourceStats } = useQuery({
    queryKey: ['lead-sources'],
    queryFn: async () => {
      const { api } = await import('@/services/api');
      const res = await api.get('/analytics/lead-sources');
      return res.data as { source: string; count: number }[];
    }
  });

  // 2. Tasks (Follow Ups)
  const { data: taskData, isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', 'all'],
    queryFn: () => getFollowUps({ limit: 1000 }),
  });

  const handleBulkAction = async (action: string) => {
    const leadIds = Object.keys(rowSelection);
    console.log('[BulkAction] Action received:', action, 'LeadIds:', leadIds);
    if (leadIds.length === 0) {
      console.warn('[BulkAction] No leads selected, aborting');
      return;
    }

    switch (action) {
      case 'update-status':
        console.log('[BulkAction] Opening status dialog');
        setIsBulkStatusDialogOpen(true);
        break;
      case 'assign':
        console.log('[BulkAction] Opening assign dialog');
        setIsBulkAssignDialogOpen(true);
        break;
      case 'delete':
        console.log('[BulkAction] Opening delete dialog');
        setShowBulkDeleteDialog(true);
        break;
      case 'export':
        handleExcelDownload();
        break;
      case 'schedule-followup':
        console.log('[BulkAction] Opening follow-up dialog');
        setIsBulkFollowUpDialogOpen(true);
        break;
      case 'send-email':
        console.log('[BulkAction] Opening send email dialog');
        setIsBulkEmailDialogOpen(true);
        break;
      default:
        console.warn(`Action ${action} not implemented for leads`);
    }
  };

  const handleBulkDelete = async () => {
    const leadIds = Object.keys(rowSelection);
    if (leadIds.length === 0) return;

    setIsDeleting(true);
    try {
      await bulkLeadAction('delete', leadIds);
      toast.success(`${leadIds.length} leads deleted successfully`);
      setRowSelection({});
      handleRefresh();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete leads");
    } finally {
      setIsDeleting(false);
      setShowBulkDeleteDialog(false);
    }
  };
  // 3. Users for Owner Filter
  const { data: userData } = useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => getUsers(),
  });

  // 4. Branches for Branch Filter
  const { data: branchData } = useQuery({
    queryKey: ['branches', 'list'],
    queryFn: () => getBranches(),
  });

  const leads = (leadData?.leads || []).filter((l: Lead) => l && typeof l === 'object');
  const tasks = (taskData?.tasks || []).filter((t: Task) => t && typeof t === 'object');
  const users = (userData?.users || (Array.isArray(userData) ? userData : [])).filter((u: any) => u.isActive !== false);
  const branches = branchData || [];

  const activeFiltersList = useMemo(() => {
    const list = [];
    
    if (currentView !== 'all-leads') {
      let label = currentView;
      if (currentView === 'today-leads' || currentView === 'today') label = "Today";
      else if (currentView === 'yesterday-leads' || currentView === 'yesterday') label = "Yesterday";
      else if (currentView === 'today-yesterday') label = "Today and yesterday";
      else if (currentView === 'last-7-days') label = "Last 7 days";
      else if (currentView === 'last-14-days') label = "Last 14 days";
      else if (currentView === 'last-28-days') label = "Last 28 days";
      else if (currentView === 'last-30-days') label = "Last 30 days";
      else if (currentView === 'no-activity-leads') label = "No Activity";
      list.push({
        key: 'view',
        label,
        clear: () => updateSearchParams({ view: 'all-leads' })
      });
    }
    
    if (currentStatus !== 'all') {
      const found = statuses.find((s: any) => s.id === currentStatus);
      const label = found ? `Stage: ${found.label}` : `Stage: ${currentStatus}`;
      list.push({
        key: 'status',
        label,
        clear: () => updateSearchParams({ status: 'all' })
      });
    }
    
    if (currentOwner !== 'all' && currentOwner) {
      const ids = currentOwner.split(',').filter(Boolean);
      const names = ids.map((id) => {
        const found = users.find((u: any) => u.id === id);
        return found ? `${found.firstName} ${found.lastName || ''}`.trim() : id;
      });
      const label = names.length === 1
        ? `Assigned to: ${names[0]}`
        : `Assigned to: ${names[0]} +${names.length - 1} more`;
      list.push({
        key: 'owner',
        label,
        clear: () => updateSearchParams({ owner: undefined })
      });
    }
    
    if (currentBranch !== 'all') {
      const found = branches.find((b: any) => b.id === currentBranch);
      const label = found ? `Branch: ${found.name}` : `Branch: ${currentBranch}`;
      list.push({
        key: 'branch',
        label,
        clear: () => updateSearchParams({ branch: 'all' })
      });
    }
    
    if (currentSource !== 'all') {
      list.push({
        key: 'source',
        label: `Source: ${currentSource.charAt(0).toUpperCase() + currentSource.slice(1)}`,
        clear: () => updateSearchParams({ source: 'all', campaignId: undefined })
      });
    }

    if (currentCampaign !== 'all') {
      const found = activeCampaigns.find((c) => c.id === currentCampaign);
      list.push({
        key: 'campaign',
        label: `Campaign: ${found?.name || currentCampaign}`,
        clear: () => updateSearchParams({ campaignId: undefined })
      });
    }

    if (dateFrom || dateTo) {
      let label = '';
      if (dateFrom && dateTo) {
        label = `Date: ${dateFrom} to ${dateTo}`;
      } else if (dateFrom) {
        label = `Date: From ${dateFrom}`;
      } else if (dateTo) {
        label = `Date: To ${dateTo}`;
      }
      list.push({
        key: 'date',
        label,
        clear: () => updateSearchParams({ dateFrom: undefined, dateTo: undefined })
      });
    }
    
    return list;
  }, [currentView, currentStatus, currentOwner, currentBranch, currentSource, currentCampaign, activeCampaigns, dateFrom, dateTo, statuses, users, branches, updateSearchParams]);

  // Sort function
  const sortLeads = (leadsToSort: Lead[]) => {
    const sorted = [...leadsToSort];
    switch (currentSort) {
      case 'newest':
        return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'oldest':
        return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'last-updated':
        return sorted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      case 'last-enquiry':
        return sorted.sort((a, b) => {
          const dateA = a.lastEnquiryDate ? new Date(a.lastEnquiryDate).getTime() : 0;
          const dateB = b.lastEnquiryDate ? new Date(b.lastEnquiryDate).getTime() : 0;
          return dateB - dateA;
        });
      case 'name-asc':
        return sorted.sort((a, b) => (a.firstName || '').localeCompare(b.firstName || ''));
      case 'name-desc':
        return sorted.sort((a, b) => (b.firstName || '').localeCompare(a.firstName || ''));
      case 'owner-asc':
        return sorted.sort((a, b) => {
          const nameA = a.assignedTo ? `${a.assignedTo.firstName} ${a.assignedTo.lastName || ''}`.trim() : '';
          const nameB = b.assignedTo ? `${b.assignedTo.firstName} ${b.assignedTo.lastName || ''}`.trim() : '';
          return nameA.localeCompare(nameB);
        });
      case 'owner-desc':
        return sorted.sort((a, b) => {
          const nameA = a.assignedTo ? `${a.assignedTo.firstName} ${a.assignedTo.lastName || ''}`.trim() : '';
          const nameB = b.assignedTo ? `${b.assignedTo.firstName} ${b.assignedTo.lastName || ''}`.trim() : '';
          return nameB.localeCompare(a.firstName || '');
        });
      default:
        return sorted;
    }
  };


  // --- View Logic ---
  const getDisplayData = () => {
    let baseLeads = leads;
    
    // Apply date range filter if set. The backend already filters createdAt by IST day
    // boundaries — this client-side pass is meant to be redundant/defensive, so it must compare
    // using the same IST calendar day (not raw UTC-midnight Date math) or it silently re-excludes
    // leads the backend correctly included.
    if (dateFilter.from || dateFilter.to) {
      baseLeads = leads.filter((l: Lead) => {
        const leadDateIST = toISTDateString(l.createdAt);
        if (dateFilter.from && leadDateIST < dateFilter.from) return false;
        if (dateFilter.to && leadDateIST > dateFilter.to) return false;
        return true;
      });
    }

    switch (currentView) {
      // Leads Views
      case 'all-leads':
      case 'today-leads': // Backend now handles date, but we keep this case for consistency
      case 'yesterday-leads':
        return baseLeads;
      case 'no-activity-leads':
        // Placeholder: simple check if updated recently? Or just return all for now as specific API needed.
        // Let's filter by updated > 30 days ago for "No Activity" mock
        return baseLeads.filter((l: Lead) => isPast(new Date(l.updatedAt)) && new Date(l.updatedAt).getTime() < Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      // Dynamic Status Views
      default:
        if (currentView.startsWith('status-')) {
          // Backend now handles status filtering
          return baseLeads;
        }
        
        // Task Views
        if (currentView.includes('followup')) {
          const displayTasks = dateFilter.from || dateFilter.to
            ? tasks.filter((t: Task) => {
              if (!t.dueDate) return false;
              const taskDateIST = toISTDateString(t.dueDate);
              if (dateFilter.from && taskDateIST < dateFilter.from) return false;
              if (dateFilter.to && taskDateIST > dateFilter.to) return false;
              return true;
            })
            : tasks;

          switch (currentView) {
            case 'all-followups': return displayTasks;
            case 'overdue-followups': return displayTasks.filter((t: Task) => t.dueDate && isPast(new Date(t.dueDate)) && !isToday(new Date(t.dueDate)) && t.status !== 'completed');
            case 'today-followups': return displayTasks.filter((t: Task) => t.dueDate && isSameDay(new Date(t.dueDate), new Date()) && t.status !== 'completed');
            case 'upcoming-followups': return displayTasks.filter((t: Task) => t.dueDate && isFuture(new Date(t.dueDate)) && !isToday(new Date(t.dueDate)) && t.status !== 'completed');
          }
        }

        return baseLeads;
    }
  };

  const displayData = useMemo(() => getDisplayData(), [leads, tasks, currentView]);
  const isTaskView = currentView.includes('followup');
  const isChartView = ['leads-by-status', 'leads-by-source', 'leads-by-ownership'].includes(currentView);
  
  const sortedDisplayData = useMemo(() => {
    return isTaskView ? displayData : sortLeads(displayData as Lead[]);
  }, [displayData, isTaskView, currentSort]);

  // Pagination display logic
  const totalFilteredLeads = (sortedDisplayData as Lead[]).length;
  const currentRangeEnd = Math.min(pageSize, totalFilteredLeads);
  const paginationLabel = totalFilteredLeads > 0 
    ? <span className="text-sm font-medium whitespace-nowrap ml-2">
      <span className="font-bold">1 - {currentRangeEnd}</span> of <span className="font-bold">{totalFilteredLeads}</span>
     </span>
    : <span className="text-sm text-muted-foreground ml-2">0 leads</span>;

  // --- Chart Data Helpers ---
  const getChartData = () => {
    const counts: Record<string, number> = {};
    if (currentView === 'leads-by-status') {
      leads.forEach((l: Lead) => { 
        const label = getStatusDetails(l.status).label;
        counts[label] = (counts[label] || 0) + 1; 
      });
    } else if (currentView === 'leads-by-source') {
      leads.forEach((l: Lead) => { counts[l.source] = (counts[l.source] || 0) + 1; });
    } else if (currentView === 'leads-by-ownership') {
      leads.forEach((l: Lead) => {
        const name = l.assignedTo ? `${l.assignedTo.firstName} ${l.assignedTo.lastName}` : 'Unassigned';
        counts[name] = (counts[name] || 0) + 1;
      });
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }


  const handleViewChange = (view: string) => {
    updateSearchParams({ view });
  };

  const handleStatusChange = (status: string) => {
    updateSearchParams({ status: status === 'all' ? undefined : status });
  };

  const handleSortChange = (sort: string) => {
    updateSearchParams({ sort });
  };

  // Multi-select "Assigned To" filter - `currentOwner` stays a single raw
  // string (now possibly comma-separated, e.g. "id1,id2"), matching what
  // the backend's `assignedTo` query param already accepts (see
  // leadController.ts's getLeads - extended for the export-by-users dialog,
  // reused here since it's the same comma-separated-IDs shape).
  const selectedOwnerIds = useMemo(
    () => (currentOwner === 'all' || !currentOwner ? [] : currentOwner.split(',').filter(Boolean)),
    [currentOwner]
  );

  const toggleOwnerFilter = (userId: string) => {
    const next = selectedOwnerIds.includes(userId)
      ? selectedOwnerIds.filter((id) => id !== userId)
      : [...selectedOwnerIds, userId];
    updateSearchParams({ owner: next.length > 0 ? next.join(',') : undefined });
  };

  const clearOwnerFilter = () => {
    updateSearchParams({ owner: undefined });
  };

  const handleBranchChange = (branch: string) => {
    updateSearchParams({ branch });
  };

  const handleSourceChange = (source: string) => {
    // Always clear any previously selected campaign on a source change - a
    // campaign chosen for one source (or the prior meta_leadgen selection)
    // isn't meaningful for a different one.
    updateSearchParams({ source, campaignId: undefined });
  };

  const handleCampaignChange = (campaignId: string) => {
    updateSearchParams({ campaignId: campaignId === 'all' ? undefined : campaignId });
  };

// Campaign shown in the lead table: Meta campaign name, or the website address for website-form leads.
  const leadCampaign = (lead: Lead): string => {
    const sd: any = (lead as any).sourceDetails || {}
    return sd.campaignName || sd.metaCampaignName || sd.siteUrl || sd.formName || ''
  }

  // Excel download function - shared by every export path (the "All" scope
  // below, and both the Users/Campaign scoped exports further down).
  const exportLeadsToExcel = (dataToExport: Lead[], fileNameSuffix: string) => {
    const excelData = dataToExport.map((lead: Lead) => ({
      'First Name': lead.firstName || '',
      'Last Name': lead.lastName || '',
      'Email': lead.email || '',
      'Phone': lead.phone || '',
      'Company': lead.company || '',
      'Status': lead.status || '',
      'Source': lead.source || '',
      'Enquiry': (lead as any).enquiryAbout || '',
      'Campaign': leadCampaign(lead),
      'Lead Score': lead.leadScore || 0,
      'Assigned To': lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : '',
      'Created At': lead.createdAt ? formatIST(lead.createdAt, 'yyyy-MM-dd HH:mm:ss') : '',
      'Next Follow-up': lead.nextFollowUp ? formatIST(lead.nextFollowUp, 'yyyy-MM-dd HH:mm:ss') : '',
      'Country': lead.country || '',
      'Re-Enquiry': lead.isReEnquiry ? 'Yes' : 'No',
      'Latest Note': lead.interactions && lead.interactions.length > 0 ? lead.interactions[0].description : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');

    // Auto-size columns
    const maxWidth = 50;
    const colWidths = Object.keys(excelData[0] || {}).map(key => ({
      wch: Math.min(Math.max(key.length, 10), maxWidth)
    }));
    worksheet['!cols'] = colWidths;

    const fileName = `leads_${fileNameSuffix}_${toISTDateString()}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const handleExcelDownload = () => {
    exportLeadsToExcel(sortedDisplayData as Lead[], `${currentView}_${currentSort}`);
  };

  const openExportDialog = () => {
    setExportScope('all');
    setExportUserIds([]);
    setExportCampaignIds([]);
    setExportUserSearch('');
    setExportCampaignSearch('');
    setExportDialogOpen(true);
  };

  const toggleExportUser = (id: string) => {
    setExportUserIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleExportCampaign = (id: string) => {
    setExportCampaignIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const exportUserOptions = useMemo(() => {
    const term = exportUserSearch.trim().toLowerCase();
    if (!term) return users;
    return users.filter((u: any) => `${u.firstName} ${u.lastName || ''}`.toLowerCase().includes(term));
  }, [users, exportUserSearch]);

  const exportCampaignOptions = useMemo(() => {
    const term = exportCampaignSearch.trim().toLowerCase();
    if (!term) return activeCampaigns;
    return activeCampaigns.filter((c) => c.name.toLowerCase().includes(term));
  }, [activeCampaigns, exportCampaignSearch]);

  const ownerFilterUsers = useMemo(() => {
    const term = ownerSearch.trim().toLowerCase();
    return users
      .filter((user: any) => currentBranch === 'all' || user.branchId === currentBranch)
      .filter((user: any) => !term || `${user.firstName} ${user.lastName || ''}`.toLowerCase().includes(term));
  }, [users, currentBranch, ownerSearch]);

  // Users/Campaign scopes fetch their own fresh set of matching leads from
  // the server rather than reusing sortedDisplayData, since that's capped at
  // the first 1000 rows of whatever the page filters currently show - a
  // user/campaign chosen in this dialog could own far more leads than that.
  const handleExportConfirm = async () => {
    if (exportScope === 'all') {
      handleExcelDownload();
      setExportDialogOpen(false);
      return;
    }

    if (exportScope === 'users' && exportUserIds.length === 0) return;
    if (exportScope === 'campaign' && exportCampaignIds.length === 0) return;

    setIsExporting(true);
    try {
      const result = await getLeads({
        pageSize: 5000,
        assignedTo: exportScope === 'users' ? exportUserIds.join(',') : undefined,
        campaignId: exportScope === 'campaign' ? exportCampaignIds.join(',') : undefined,
      });
      const scopedLeads = ((result?.leads || []) as Lead[]).filter((l) => l && typeof l === 'object');

      if (scopedLeads.length === 0) {
        toast.error('No leads found for the selected scope.');
        return;
      }

      exportLeadsToExcel(scopedLeads, exportScope === 'users' ? 'by-users' : 'by-campaign');
      setExportDialogOpen(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to export leads');
    } finally {
      setIsExporting(false);
    }
  };

  const isLoading = leadsLoading || tasksLoading;

  const isAnalyticsView = currentView === 'leads-analytics';

  return (
    <div className="bg-white flex flex-col gap-6 h-full min-h-0 p-6">
      {/* Main Content */}
      <div className="flex-1 flex flex-col space-y-6 min-w-0">

        {/* Environment Warning - Optional on mobile */}
        {/* <div className="hidden sm:block">
          <EnvironmentWarning />
        </div> */}

        {/* Header Area */}
        <div data-tour="leads-header" className="space-y-4 sm:px-0">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-medium font-poppins text-black capitalize tracking-tight flex items-center gap-2.5">
                {currentView.replace(/-/g, ' ')}
                <span className="bg-muted text-muted-foreground px-2.5 rounded-full text-sm font-bold">
                  {(leadData?.total || 0).toLocaleString()}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--chart-5))] animate-pulse" />
                <span className="font-semibold text-[hsl(var(--chart-5))]">
                  {isTaskView ? 'Manage' : isAnalyticsView ? 'Performance' : 'Manage'}
                </span>
                {isTaskView ? ' your follow-ups in one place.' : isAnalyticsView ? ' insights, updated in real-time.' : ' and track all your leads in one place.'}
              </p>
            </div>

            <div className="flex w-full md:w-auto items-center gap-2 sm:gap-3 justify-between md:justify-start mt-2 md:mt-0">
              {!isTaskView && !isChartView && !isAnalyticsView && (
                <Link to="/leads/new" className="flex-1 md:flex-none">
                  <Button className="w-full md:w-auto h-11 px-6 bg-[hsl(var(--chart-5))] text-white shadow-lg shadow-[hsl(var(--chart-5))]/20 hover:bg-[hsl(var(--chart-5))]/90 transition-all font-semibold rounded-[10px]">
                    <Plus className="h-5 w-5 mr-1 md:mr-2" />
                    New Lead
                  </Button>
                </Link>
              )}
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={leadsFetching}
                className="h-11 w-11 shrink-0 p-0 rounded-[10px] bg-background/50 backdrop-blur-sm"
                title="Refresh Data"
              >
                <RefreshCw className={`h-5 w-5 ${leadsFetching ? 'animate-spin text-[hsl(var(--chart-5))]' : ''}`} />
              </Button>
              <Button
                variant="outline"
                onClick={handleClearAllFilters}
                className={`h-11 px-3 md:px-4 shrink-0 rounded-[10px] bg-background/50 backdrop-blur-sm gap-1 md:gap-2 font-semibold text-xs transition-all ${
                  hasActiveFilters
                    ? 'text-destructive border-destructive/50 hover:bg-destructive/10'
                    : 'text-muted-foreground/40 border-border/30 opacity-60 cursor-not-allowed'
                }`}
                disabled={!hasActiveFilters}
                title="Clear All Active Filters"
              >
                <X className="h-4 w-4" />
                <span className="hidden xs:inline">Clear Filters</span>
              </Button>
            </div>
          </div>

          <div className={cn(
            "gap-3",
            isTaskView
              ? "grid grid-cols-2"
              : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
          )}>
            {/* View Filter */}
            <div className={FILTER_CARD_CLASS}>
              <LayoutGrid className={FILTER_ICON_CLASS} />
              <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>View</label>
                <Select value={currentView} onValueChange={handleViewChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="Select View" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-2xl border-border/50">
                  <SelectGroup>
                    <SelectLabel className="text-[10px] uppercase tracking-widest font-black text-primary/50 py-3">Quick Views</SelectLabel>
                    <SelectItem value="all-leads" className="rounded-lg">All Leads</SelectItem>
                    <SelectItem value="today" className="rounded-lg">Today</SelectItem>
                    <SelectItem value="yesterday" className="rounded-lg">Yesterday</SelectItem>
                    <SelectItem value="today-yesterday" className="rounded-lg">Today and yesterday</SelectItem>
                    <SelectItem value="last-7-days" className="rounded-lg">Last 7 days</SelectItem>
                    <SelectItem value="last-14-days" className="rounded-lg">Last 14 days</SelectItem>
                    <SelectItem value="last-28-days" className="rounded-lg">Last 28 days</SelectItem>
                    <SelectItem value="last-30-days" className="rounded-lg">Last 30 days</SelectItem>
                    <SelectItem value="no-activity-leads" className="rounded-lg">No Activity</SelectItem>
                  </SelectGroup>
                </SelectContent>
                </Select>
              </div>
            </div>

            {/* Stage Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <Filter className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Pipeline Stage</label>
                <Select value={currentStatus} onValueChange={handleStatusChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="All Stages" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl border-border/50">
                    <SelectItem value="all" className="rounded-lg font-medium italic">All Stages</SelectItem>
                    <SelectGroup>
                      <SelectLabel className="text-[10px] uppercase tracking-widest font-black text-primary/50 py-3 border-t">Stages</SelectLabel>
                      {statuses.map(status => (
                        <SelectItem key={status.id} value={status.id} className="rounded-lg">
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                </div>
              </div>
            )}

            {/* Owner Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <Users className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Assigned To</label>
                <Popover
                  open={ownerFilterOpen}
                  onOpenChange={(open) => {
                    setOwnerFilterOpen(open);
                    if (!open) setOwnerSearch('');
                  }}
                >
                  <PopoverTrigger asChild>
                    <button type="button" className={cn(FILTER_TRIGGER_CLASS, "flex items-center")}>
                      <span className="truncate">
                        {selectedOwnerIds.length === 0
                          ? 'General Pool (All)'
                          : selectedOwnerIds.length === 1
                          ? (() => {
                              const owner = users.find((u: any) => u.id === selectedOwnerIds[0]);
                              return owner ? `${owner.firstName} ${owner.lastName || ''}` : 'All Owners';
                            })()
                          : `${selectedOwnerIds.length} users selected`}
                      </span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0 rounded-xl shadow-2xl border-border/50" align="start">
                    <div className="p-2 border-b border-border">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          autoFocus
                          value={ownerSearch}
                          onChange={(e) => setOwnerSearch(e.target.value)}
                          placeholder="Search users..."
                          className="pl-8 h-8 text-sm"
                        />
                      </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto p-1">
                      <button
                        type="button"
                        onClick={() => { clearOwnerFilter(); setOwnerFilterOpen(false); }}
                        className={cn(
                          "w-full flex items-center gap-2 rounded-lg px-2 py-2 text-sm italic font-medium hover:bg-muted/60 text-left",
                          selectedOwnerIds.length === 0 && "bg-muted"
                        )}
                      >
                        General Pool (All)
                      </button>
                      {ownerFilterUsers.length === 0 ? (
                        <p className="px-2 py-4 text-xs text-muted-foreground text-center">No users found.</p>
                      ) : (
                        ownerFilterUsers.map((user: any) => {
                          const checked = selectedOwnerIds.includes(user.id);
                          return (
                            <label
                              key={user.id}
                              htmlFor={`owner-filter-${user.id}`}
                              className={cn(
                                "w-full flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted/60 text-left cursor-pointer",
                                checked && "bg-muted"
                              )}
                            >
                              <Checkbox
                                id={`owner-filter-${user.id}`}
                                checked={checked}
                                onCheckedChange={() => toggleOwnerFilter(user.id)}
                              />
                              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                                {user.firstName[0]}{user.lastName?.[0] || ''}
                              </div>
                              <span className="truncate">{user.firstName} {user.lastName || ''}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                    {selectedOwnerIds.length > 0 && (
                      <div className="p-2 border-t border-border">
                        <Button
                          size="sm"
                          className="w-full h-8 rounded-lg"
                          onClick={() => setOwnerFilterOpen(false)}
                        >
                          Done ({selectedOwnerIds.length} selected)
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
                </div>
              </div>
            )}

            {/* Branch Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <Building className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Branch</label>
                <Select value={currentBranch} onValueChange={handleBranchChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="All Branches" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl border-border/50">
                    <SelectItem value="all" className="rounded-lg font-medium italic">All Locations</SelectItem>
                    <SelectGroup>
                      <SelectLabel className="text-[10px] uppercase tracking-widest font-black text-primary/50 py-3 border-t">Branches</SelectLabel>
                      {branches.map((branch: any) => (
                        <SelectItem key={branch.id} value={branch.id} className="rounded-lg">
                          <div className="flex items-center gap-2">
                            <Building className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="truncate font-medium">{branch.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                </div>
              </div>
            )}

            {/* Source Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <Globe className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Source</label>
                <Select value={currentSource} onValueChange={handleSourceChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="All Sources" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl border-border/50">
                    <SelectItem value="all" className="rounded-lg italic">All Sources</SelectItem>
                    <SelectGroup>
                      {sourceStats ? sourceStats.map((stat: any) => (
                        <SelectItem key={stat.source} value={stat.source} className="rounded-lg">
                          {formatSourceLabel(stat.source)} ({stat.count})
                        </SelectItem>
                      )) : (
                        <>
                          <SelectItem value="website" className="rounded-lg">Website</SelectItem>
                          <SelectItem value="referral" className="rounded-lg">Referral</SelectItem>
                          <SelectItem value="social" className="rounded-lg">Social</SelectItem>
                          <SelectItem value="paid_ad" className="rounded-lg">Paid Ad</SelectItem>
                          <SelectItem value="import" className="rounded-lg">Import</SelectItem>
                          <SelectItem value="api" className="rounded-lg">API</SelectItem>
                          <SelectItem value="manual" className="rounded-lg">Manual</SelectItem>
                          <SelectItem value="whatsapp" className="rounded-lg">WhatsApp</SelectItem>
                          <SelectItem value="meta_leadgen" className="rounded-lg">Meta Ads</SelectItem>
                          <SelectItem value="cold_call" className="rounded-lg">Cold Call</SelectItem>
                          <SelectItem value="email_campaign" className="rounded-lg">Email Campaign</SelectItem>
                          <SelectItem value="meta_ads" className="rounded-lg">Meta Ads (Custom)</SelectItem>
                          <SelectItem value="google_ads" className="rounded-lg">Google Ads</SelectItem>
                          <SelectItem value="other" className="rounded-lg">Other</SelectItem>
                        </>
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                </div>
              </div>
            )}

            {/* Campaign Filter - covers any lead tagged with a campaign, Meta
                Ads or bulk-imported, so it's shown regardless of Source. */}
            {!isTaskView && !isChartView && activeCampaigns.length > 0 && (
              <div className={FILTER_CARD_CLASS}>
                <Megaphone className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Campaign</label>
                <Select value={currentCampaign} onValueChange={handleCampaignChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="All Campaigns" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl border-border/50">
                    <SelectItem value="all" className="rounded-lg italic">All Campaigns</SelectItem>
                    <SelectGroup>
                      {activeCampaigns.length > 0 ? activeCampaigns.map((c) => (
                        <SelectItem key={c.id} value={c.id} className="rounded-lg">
                          {c.name}
                        </SelectItem>
                      )) : (
                        <div className="px-2 py-2 text-xs text-muted-foreground italic">No active campaigns with leads found</div>
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                </div>
              </div>
            )}

            {/* Date Filter */}
            <div className={FILTER_CARD_CLASS}>
              <Calendar className={FILTER_ICON_CLASS} />
              <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Date Range</label>
                <PremiumDateRangePicker
                  startDate={dateFilter.from}
                  endDate={dateFilter.to}
                  onUpdate={(start, end) => {
                    setDateFilter({ from: start, to: end });
                  }}
                />
              </div>
            </div>

            {/* Sort Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <ArrowUpDown className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                <label className={FILTER_LABEL_CLASS}>Sorting</label>
                <Select value={currentSort} onValueChange={handleSortChange}>
                  <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl border-border/50">
                    <SelectItem value="newest" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Newest First</div>
                    </SelectItem>
                    <SelectItem value="oldest" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Oldest First</div>
                    </SelectItem>
                    <SelectItem value="last-updated" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Last Updated</div>
                    </SelectItem>
                    <SelectItem value="last-enquiry" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Last Enquiry</div>
                    </SelectItem>
                    <SelectItem value="name-asc" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Name (A-Z)</div>
                    </SelectItem>
                    <SelectItem value="owner-asc" className="rounded-lg">
                      <div className="flex items-center gap-2"><ArrowUpDown className="h-3.5 w-3.5" />Owner (A-Z)</div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                </div>
              </div>
            )}

            {/* Page Size Filter */}
            {!isTaskView && !isChartView && (
              <div className={FILTER_CARD_CLASS}>
                <LayoutGrid className={FILTER_ICON_CLASS} />
                <div className="min-w-0 flex-1">
                  <label className={FILTER_LABEL_CLASS}>Show</label>
                  <Select
                    value={pageSize === totalFilteredLeads ? 'all' : pageSize.toString()}
                    onValueChange={(val) => setPageSize(val === 'all' ? totalFilteredLeads : parseInt(val))}
                  >
                    <SelectTrigger className={FILTER_TRIGGER_CLASS}>
                      <SelectValue placeholder="Size" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-2xl border-border/50">
                      <SelectItem value="20" className="rounded-lg">20 Per Page</SelectItem>
                      <SelectItem value="50" className="rounded-lg">50 Per Page</SelectItem>
                      <SelectItem value="100" className="rounded-lg">100 Per Page</SelectItem>
                      <SelectItem value="all" className="rounded-lg">Show All</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Reset */}
            {!isTaskView && !isChartView && (
              <div className="flex items-center justify-center md:justify-end">
                <Button
                  variant="ghost"
                  onClick={handleClearAllFilters}
                  disabled={!hasActiveFilters}
                  className={cn(
                    "h-9 px-3 text-xs font-bold gap-1.5 rounded-[10px]",
                    hasActiveFilters
                      ? "text-destructive hover:bg-destructive/10"
                      : "text-muted-foreground/40 cursor-not-allowed"
                  )}
                  title="Reset all filters"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
            )}
          </div>

          {/* Active Filters Row */}
          {activeFiltersList.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-background/40 backdrop-blur-sm rounded-xl border border-border/40 p-2.5 shadow-sm">
              <span className="text-xs font-bold text-muted-foreground/80 flex items-center gap-1.5 mr-1 pl-1">
                <Filter className="h-3.5 w-3.5 text-primary/60" />
                ACTIVE FILTERS:
              </span>
              {activeFiltersList.map((filter) => (
                <div 
                  key={filter.key}
                  className="flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold border border-primary/20 hover:bg-primary/15 transition-all shadow-sm"
                >
                  <span>{filter.label}</span>
                  <button 
                    onClick={filter.clear}
                    className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                    title={`Clear ${filter.key} filter`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAllFilters}
                className="h-8 px-3 text-xs text-destructive hover:bg-destructive/10 rounded-full font-bold gap-1 shrink-0 ml-auto border border-destructive/20 bg-destructive/5 hover:border-destructive/30 shadow-sm transition-all"
                title="Clear All Filters"
              >
                <X className="h-3.5 w-3.5" />
                Clear All Filters
              </Button>
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className={cn(
          "flex-1 min-h-0 flex flex-col",
          // The leads table (DataTable) already renders its own card/border/shadow around
          // the search bar + table + pagination, so this wrapper only adds one for the
          // chart/task views, which don't have their own.
          (isChartView || isTaskView) && "bg-transparent lg:bg-card lg:rounded-xl lg:border lg:shadow-sm"
        )}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full p-6">
              <LoadingCard text="Loading leads..." />
            </div>
          ) : (
            <div className="flex-1">
              {isChartView ? (
                <div className="p-2 sm:p-6">
                  <div className="rounded-[14px] border border-border/60 bg-card shadow-xs p-4 sm:p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-8 w-8 rounded-[10px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <PieChartIcon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-foreground capitalize">{currentView.replace(/-/g, ' ')}</h3>
                    </div>
                    {currentView === 'leads-by-status' && <StatusPieChart data={getChartData()} />}
                    {currentView !== 'leads-by-status' && <VerticalBarChart data={getChartData()} />}
                  </div>
                </div>
              ) : isTaskView ? (
                <div className="p-2 sm:p-4">
                  {/* Mobile: card list (same as /follow-ups page) */}
                  <div className="flex flex-col gap-3 lg:hidden">
                    {(displayData as Task[]).length === 0 ? (
                      <div className="text-center py-10 text-muted-foreground text-sm border rounded-xl bg-card">
                        No follow-ups found.
                      </div>
                    ) : (
                      (displayData as Task[]).map((task: Task) => (
                        <FollowUpMobileCard key={task.id} task={task as any} />
                      ))
                    )}
                  </div>
                  {/* Desktop: existing plain table */}
                  <div className="hidden lg:block">
                    <TaskTable tasks={displayData as Task[]} />
                  </div>
                </div>
              ) : (
                <div data-tour="leads-table" className="p-0">
                  <DataTable
                    columns={columns}
                    data={sortedDisplayData as Lead[]}
                    searchKeys={["firstName", "lastName", "email", "phone", "company"]}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder="Search by name, phone, email..."
                    resultsLabel="leads"
                    totalCount={leadsTotalCount}
                    toolbarExtra={
                      <div className="flex items-center gap-2">
                        <div className="relative w-56">
                          <Input
                            value={notesSearchTerm}
                            onChange={(e) => setNotesSearchTerm(e.target.value)}
                            placeholder="Search notes..."
                            className="h-11 rounded-[10px] border-border text-sm pr-8"
                          />
                          {notesSearchTerm && (
                            <button
                              type="button"
                              onClick={() => setNotesSearchTerm("")}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                              title="Clear notes search"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          onClick={openExportDialog}
                          disabled={totalFilteredLeads === 0}
                          className="h-11 px-4 gap-2 rounded-[10px] border-border shrink-0 font-semibold text-sm"
                          title="Export to Excel"
                        >
                          <Download className="h-4 w-4" />
                          Export
                        </Button>
                      </div>
                    }
                    mobileCardRender={(lead) => <LeadCard lead={lead} />}
                    initialPageSize={50}
                    pageSize={pageSize}
                    rowSelection={rowSelection}
                    onRowSelectionChangeState={setRowSelection}
                    isVirtual={true}
                    virtualItemHeight={53}
                    CustomRowComponent={LeadTableRow as any}
                    renderSubComponent={({ row }) => {
                      const leadTasks = tasks.filter((t: Task) => t.leadId === row.original.id);
                      return (
                        <div className="p-4 bg-muted/30 rounded-md border border-border/50 shadow-inner my-2 ml-10">
                          <h4 className="text-sm font-semibold mb-2 text-foreground/80 flex items-center gap-2">
                            <CalendarCheck className="h-4 w-4" /> Follow Ups
                          </h4>
                          <TaskTable tasks={leadTasks} />
                        </div>
                      );
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bulk Actions Floating Bar */}
      {isAdminOrManager && Object.keys(rowSelection).length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 w-full max-w-2xl px-4">
          <BulkActionsToolbar
            selectedItems={Object.keys(rowSelection)}
            entityType="leads"
            onClearSelection={() => setRowSelection({})}
            onBulkAction={handleBulkAction}
            className="shadow-2xl !mb-0 bg-primary text-primary-foreground border-primary/20"
          />
        </div>
      )}

      {isAdminOrManager && Object.keys(rowSelection).length > 0 && (
        <BulkAssignDialog
          open={isBulkAssignDialogOpen}
          onOpenChange={setIsBulkAssignDialogOpen}
          selectedLeads={Object.keys(rowSelection)}
          onSuccess={() => {
            setRowSelection({});
            handleRefresh();
          }}
        />
      )}

      <DeleteConfirmationDialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
        onConfirm={handleBulkDelete}
        title={`Delete ${Object.keys(rowSelection).length} Leads`}
        description="Are you sure you want to delete these leads? This action cannot be undone."
        isDeleting={isDeleting}
      />

      {(isOrgAdmin || isAdminOrManager) && Object.keys(rowSelection).length > 0 && (
        <BulkStatusDialog
          open={isBulkStatusDialogOpen}
          onOpenChange={setIsBulkStatusDialogOpen}
          selectedLeads={Object.keys(rowSelection)}
          onSuccess={() => {
            setRowSelection({});
            handleRefresh();
          }}
        />
      )}

      {isAdminOrManager && Object.keys(rowSelection).length > 0 && (
        <BulkScheduleFollowUpDialog
          open={isBulkFollowUpDialogOpen}
          onOpenChange={setIsBulkFollowUpDialogOpen}
          selectedLeads={Object.keys(rowSelection)}
          onSuccess={() => {
            setRowSelection({});
            handleRefresh();
          }}
        />
      )}

      {isAdminOrManager && Object.keys(rowSelection).length > 0 && (
        <BulkSendEmailDialog
          open={isBulkEmailDialogOpen}
          onOpenChange={setIsBulkEmailDialogOpen}
          selectedLeads={Object.keys(rowSelection)}
          onSuccess={() => {
            setRowSelection({});
          }}
        />
      )}

      {/* Export scope dialog */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="max-w-md rounded-[20px]">
          <DialogHeader>
            <DialogTitle className="font-poppins">Export Leads</DialogTitle>
            <DialogDescription>
              Export everything currently shown, or scope the export to specific users or campaigns.
            </DialogDescription>
          </DialogHeader>

          <RadioGroup value={exportScope} onValueChange={(v) => setExportScope(v as 'all' | 'users' | 'campaign')} className="gap-3">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="export-scope-all" />
              <Label htmlFor="export-scope-all" className="font-normal">All leads ({sortedDisplayData.length})</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="users" id="export-scope-users" />
              <Label htmlFor="export-scope-users" className="font-normal">By Users</Label>
            </div>
            {activeCampaigns.length > 0 && (
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="campaign" id="export-scope-campaign" />
                <Label htmlFor="export-scope-campaign" className="font-normal">By Campaign</Label>
              </div>
            )}
          </RadioGroup>

          {exportScope === 'users' && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={exportUserSearch}
                  onChange={(e) => setExportUserSearch(e.target.value)}
                  placeholder="Search users..."
                  className="pl-8 h-9 rounded-[10px]"
                />
              </div>
              <div className="border border-border rounded-[10px] max-h-64 overflow-y-auto divide-y divide-border">
                {exportUserOptions.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">No users found.</p>
                ) : (
                  exportUserOptions.map((u: any) => (
                    <label
                      key={u.id}
                      htmlFor={`export-user-${u.id}`}
                      className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-muted/50"
                    >
                      <Checkbox
                        id={`export-user-${u.id}`}
                        checked={exportUserIds.includes(u.id)}
                        onCheckedChange={() => toggleExportUser(u.id)}
                      />
                      <span className="text-sm font-medium">{u.firstName} {u.lastName || ''}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          {exportScope === 'campaign' && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={exportCampaignSearch}
                  onChange={(e) => setExportCampaignSearch(e.target.value)}
                  placeholder="Search campaigns..."
                  className="pl-8 h-9 rounded-[10px]"
                />
              </div>
              <div className="border border-border rounded-[10px] max-h-64 overflow-y-auto divide-y divide-border">
                {exportCampaignOptions.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">No campaigns found.</p>
                ) : (
                  exportCampaignOptions.map((c) => (
                    <label
                      key={c.id}
                      htmlFor={`export-campaign-${c.id}`}
                      className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-muted/50"
                    >
                      <Checkbox
                        id={`export-campaign-${c.id}`}
                        checked={exportCampaignIds.includes(c.id)}
                        onCheckedChange={() => toggleExportCampaign(c.id)}
                      />
                      <span className="text-sm font-medium">{c.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setExportDialogOpen(false)} className="rounded-[10px]">Cancel</Button>
            <Button
              onClick={handleExportConfirm}
              disabled={
                isExporting ||
                (exportScope === 'users' && exportUserIds.length === 0) ||
                (exportScope === 'campaign' && exportCampaignIds.length === 0)
              }
              className="rounded-[10px]"
            >
              <Download className="h-4 w-4 mr-2" />
              {isExporting ? 'Exporting...' : 'Export'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}

interface PremiumDateRangePickerProps {
    startDate: string;
    endDate: string;
    onUpdate: (start: string, end: string) => void;
}

function PremiumDateRangePicker({ startDate, endDate, onUpdate }: PremiumDateRangePickerProps) {
    const [open, setOpen] = useState(false);
    const [selectedStart, setSelectedStart] = useState<Date | null>(startDate ? new Date(startDate) : null);
    const [selectedEnd, setSelectedEnd] = useState<Date | null>(endDate ? new Date(endDate) : null);
    const [hoverDate, setHoverDate] = useState<Date | null>(null);
    
    // Default left calendar month view to startDate or current date
    const [leftMonth, setLeftMonth] = useState<Date>(() => {
        if (startDate) {
            return startOfMonth(new Date(startDate));
        }
        return startOfMonth(getISTNow());
    });
    
    const rightMonth = addMonths(leftMonth, 1);

    // Sync state when props change or popover opens
    useEffect(() => {
        if (open) {
            setSelectedStart(startDate ? new Date(startDate) : null);
            setSelectedEnd(endDate ? new Date(endDate) : null);
            if (startDate) {
                setLeftMonth(startOfMonth(new Date(startDate)));
            }
        }
    }, [open, startDate, endDate]);

    // Presets anchor on the IST calendar day (via getISTNow()), not the viewer's local day, so
    // "Today"/"Last 7 days"/etc. match the IST day boundaries the backend actually filters on.
    const presets = [
        { label: 'Today', getValue: () => { const t = getISTNow(); return { start: t, end: t }; } },
        { label: 'Yesterday', getValue: () => { const t = getISTNow(); const y = subDays(t, 1); return { start: y, end: y }; } },
        { label: 'Today and yesterday', getValue: () => { const t = getISTNow(); const y = subDays(t, 1); return { start: y, end: t }; } },
        { label: 'Last 7 days', getValue: () => { const t = getISTNow(); return { start: subDays(t, 6), end: t }; } },
        { label: 'Last 14 days', getValue: () => { const t = getISTNow(); return { start: subDays(t, 13), end: t }; } },
        { label: 'Last 28 days', getValue: () => { const t = getISTNow(); return { start: subDays(t, 27), end: t }; } },
        { label: 'Last 30 days', getValue: () => { const t = getISTNow(); return { start: subDays(t, 29), end: t }; } },
        { label: 'This week', getValue: () => { const t = getISTNow(); return { start: startOfWeek(t), end: t }; } },
        { label: 'Last week', getValue: () => { const t = getISTNow(); const prevWeek = subDays(t, 7); return { start: startOfWeek(prevWeek), end: endOfWeek(prevWeek) }; } },
        { label: 'This month', getValue: () => { const t = getISTNow(); return { start: startOfMonth(t), end: t }; } },
        { label: 'Last month', getValue: () => { const t = getISTNow(); const prevMonth = subMonths(t, 1); return { start: startOfMonth(prevMonth), end: endOfMonth(prevMonth) }; } },
        { label: 'Maximum', getValue: () => { const t = getISTNow(); return { start: new Date(2020, 0, 1), end: t }; } },
        { label: 'Custom', getValue: () => null }
    ];

    const [activePreset, setActivePreset] = useState<string>('Last 30 days');

    const handlePresetClick = (preset: typeof presets[0]) => {
        setActivePreset(preset.label);
        const val = preset.getValue();
        if (val) {
            setSelectedStart(val.start);
            setSelectedEnd(val.end);
            setLeftMonth(startOfMonth(val.start));
        } else {
            // Custom
            setSelectedStart(null);
            setSelectedEnd(null);
        }
    };

    const handleDayClick = (day: Date) => {
        setActivePreset('Custom');
        if (!selectedStart || (selectedStart && selectedEnd)) {
            setSelectedStart(day);
            setSelectedEnd(null);
        } else if (selectedStart && !selectedEnd) {
            if (isBefore(day, selectedStart)) {
                setSelectedStart(day);
                setSelectedEnd(null);
            } else {
                setSelectedEnd(day);
            }
        }
    };

    const handleUpdate = () => {
        if (selectedStart && selectedEnd) {
            onUpdate(
                format(selectedStart, 'yyyy-MM-dd'),
                format(selectedEnd, 'yyyy-MM-dd')
            );
            setOpen(false);
        } else if (selectedStart) {
            onUpdate(
                format(selectedStart, 'yyyy-MM-dd'),
                format(selectedStart, 'yyyy-MM-dd')
            );
            setOpen(false);
        } else {
            // Reset filters
            onUpdate('', '');
            setOpen(false);
        }
    };

    const renderCalendar = (monthDate: Date) => {
        const startDay = startOfWeek(startOfMonth(monthDate));
        const endDay = endOfWeek(endOfMonth(monthDate));
        const days = eachDayOfInterval({ start: startDay, end: endDay });
        
        const monthYearStr = format(monthDate, 'MMMM yyyy');
        const [monthName, yearStr] = monthYearStr.split(' ');

        return (
            <div className="flex-1 px-4">
                <div className="text-center font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center justify-center gap-1">
                    <span className="capitalize">{monthName}</span>
                    <span>{yearStr}</span>
                </div>
                <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                        <div key={d} className="font-semibold text-gray-400 py-1">{d}</div>
                    ))}
                    {days.map((day, idx) => {
                        const isCurrentMonth = day.getMonth() === monthDate.getMonth();
                        const isSelectedStart = selectedStart && isSameDay(day, selectedStart);
                        const isSelectedEnd = selectedEnd && isSameDay(day, selectedEnd);
                        
                        let isInRange = false;
                        if (selectedStart && selectedEnd) {
                            isInRange = isAfter(day, selectedStart) && isBefore(day, selectedEnd);
                        } else if (selectedStart && hoverDate) {
                            isInRange = isAfter(day, selectedStart) && isBefore(day, hoverDate);
                        }

                        return (
                            <button
                                key={idx}
                                type="button"
                                disabled={!isCurrentMonth}
                                onClick={() => handleDayClick(day)}
                                onMouseEnter={() => !selectedEnd && setHoverDate(day)}
                                className={`
                                    h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs font-medium transition-all relative
                                    ${!isCurrentMonth ? 'text-gray-300 dark:text-gray-700 cursor-default opacity-0' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}
                                    ${isSelectedStart ? '!bg-primary !text-white z-10 shadow-md font-boldScale' : ''}
                                    ${isSelectedEnd ? '!bg-primary !text-white z-10 shadow-md font-boldScale' : ''}
                                    ${isInRange && isCurrentMonth ? 'bg-primary/10 !text-primary rounded-none w-full' : ''}
                                `}
                            >
                                {day.getDate()}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    className={`w-full h-auto p-0 justify-start text-left font-bold text-sm bg-transparent hover:bg-transparent ${startDate || endDate ? 'text-[hsl(var(--chart-5))]' : 'text-foreground'}`}
                >
                    {startDate ? (
                      endDate ? (
                        <span className="truncate">
                          {formatIST(startDate, 'MMM d, yyyy')} - {formatIST(endDate, 'MMM d, yyyy')}
                        </span>
                      ) : (
                        <span className="truncate">From {formatIST(startDate, 'MMM d, yyyy')}</span>
                      )
                    ) : (
                      <span>Filter by Date</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-[94vw] max-w-[360px] md:w-[880px] md:max-w-none p-0 rounded-2xl shadow-2xl border border-border/40 bg-white dark:bg-gray-950 overflow-x-hidden overflow-y-auto"
                align="start"
                style={{ maxHeight: "min(85vh, var(--radix-popper-available-height, 85vh))" }}
            >
                <div className="flex flex-col md:flex-row md:min-h-130">
                    {/* Left presets panel */}
                    <div className="w-full md:w-[200px] border-b md:border-b-0 md:border-r border-border/40 bg-gray-50/50 dark:bg-gray-900/30 p-2 overflow-x-auto md:overflow-y-auto flex flex-row md:flex-col gap-1.5 shrink-0 whitespace-nowrap scrollbar-none">
                        {presets.map(p => (
                            <button
                                key={p.label}
                                type="button"
                                onClick={() => handlePresetClick(p)}
                                className={`
                                    text-left px-3 py-1.5 md:px-4 md:py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0
                                    ${activePreset === p.label 
                                        ? 'bg-primary/10 text-primary font-bold' 
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100/70 dark:hover:bg-gray-800/40'}
                                `}
                            >
                                <div className={`h-3.5 w-3.5 md:h-4 md:w-4 rounded-full border flex items-center justify-center ${activePreset === p.label ? 'border-primary bg-primary' : 'border-gray-300'}`}>
                                    {activePreset === p.label && <div className="h-1 w-1 md:h-1.5 md:w-1.5 rounded-full bg-white" />}
                                </div>
                                {p.label}
                            </button>
                        ))}
                    </div>

                    {/* Right Calendars container */}
                    <div className="flex-1 flex flex-col p-4 md:p-6 min-w-0">
                        {/* Calendars view header/nav */}
                        <div className="flex items-center justify-between mb-4 px-2 md:px-4 relative">
                            <button
                                type="button"
                                onClick={() => setLeftMonth(subMonths(leftMonth, 1))}
                                className="p-1.5 rounded-full border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all absolute left-0 z-10 bg-background"
                            >
                                <ChevronLeft className="h-4 w-4 text-gray-500" />
                            </button>
                            <div className="flex-1" />
                            <button
                                type="button"
                                onClick={() => setLeftMonth(addMonths(leftMonth, 1))}
                                className="p-1.5 rounded-full border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all absolute right-0 z-10 bg-background"
                            >
                                <ChevronRight className="h-4 w-4 text-gray-500" />
                            </button>
                        </div>

                        {/* Double calendars side by side (hide second calendar on mobile) */}
                        <div className="flex flex-1 gap-6 divide-x divide-border/40">
                            {renderCalendar(leftMonth)}
                            <div className="hidden md:block md:flex-1 md:pl-6">
                                {renderCalendar(rightMonth)}
                            </div>
                        </div>

                        {/* Compare and Inputs Row */}
                        <div className="mt-4 md:mt-6 pt-4 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4 md:gap-6">
                                <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-400 cursor-pointer">
                                    <input type="checkbox" className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4" />
                                    Compare
                                </label>
                                <div className="w-[130px] md:w-[140px]">
                                    <Select defaultValue="previous_period">
                                        <SelectTrigger className="h-8 text-xs bg-background">
                                            <SelectValue placeholder="Select an item" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="previous_period">Previous period</SelectItem>
                                            <SelectItem value="previous_year">Previous year</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 md:gap-2">
                                <div className="border border-border/40 rounded-xl px-2.5 py-1 bg-gray-50/50 dark:bg-gray-900/30 text-[10px] md:text-xs font-bold text-gray-700 dark:text-gray-300">
                                    {selectedStart ? format(selectedStart, 'd MMM yyyy') : '-'}
                                </div>
                                <span className="text-gray-400 text-xs">-</span>
                                <div className="border border-border/40 rounded-xl px-2.5 py-1 bg-gray-50/50 dark:bg-gray-900/30 text-[10px] md:text-xs font-bold text-gray-700 dark:text-gray-300">
                                    {selectedEnd ? format(selectedEnd, 'd MMM yyyy') : '-'}
                                </div>
                            </div>
                        </div>

                        {/* Footer Buttons */}
                        <div className="mt-4 pt-4 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="text-[10px] text-gray-400 text-center sm:text-left">
                                Dates are shown in India Standard Time
                            </div>
                            <div className="flex items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
                                <Button 
                                    type="button" 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => setOpen(false)}
                                    className="h-9 px-4 rounded-xl text-xs font-bold flex-1 sm:flex-none"
                                >
                                    Cancel
                                </Button>
                                <Button 
                                    type="button" 
                                    onClick={handleUpdate}
                                    className="h-9 px-5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-bold shadow-md shadow-primary/10 flex-1 sm:flex-none"
                                >
                                    Update
                                </Button>
                            </div>
                        </div>

                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
