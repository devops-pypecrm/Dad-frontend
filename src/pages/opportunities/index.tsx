import { useQuery } from "@tanstack/react-query"
import * as XLSX from "xlsx"
import { DataTable } from "@/components/ui/data-table"
import { cn } from "@/lib/utils"
import { createOpportunityColumns } from "./columns"
import { getOpportunities, type Opportunity } from "@/services/opportunityService"
import { useLeadStatuses } from "@/hooks/useLeadStatuses"
import { useEntityTotalCount } from "@/hooks/useEntityTotalCount"
import { Button } from "@/components/ui/button"
import { KanbanBoard } from "./KanbanBoard"
import { LostApprovalsPanel } from "@/components/opportunities/LostApprovalsPanel"
import { OpportunityMobileCard } from "./OpportunityMobileCard"
import { useCurrency } from "@/contexts/CurrencyContext"
import { formatIST, toISTDateString } from "@/lib/dateUtils"
import { toast } from "sonner"

import {
  Target,
  Filter,
  Download,
  LayoutList,
  LayoutGrid,
  Users,
  User,
  X,
  Plus
} from "lucide-react"

import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { CreateOpportunityDialog } from "@/components/CreateOpportunityDialog"
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { getUsers, getBranches } from "@/services/settingsService"
import { isManager } from "@/lib/utils"
import { DateRangeDropdown, type DateRangeValue } from "@/components/dashboard-v2/DateRangeDropdown"

export default function OpportunitiesPage() {
  const { formatCurrency } = useCurrency()
  const columns = createOpportunityColumns(formatCurrency)
  const [searchParams] = useSearchParams()

  const initialStage = searchParams.get('stage') as any
  const initialView = searchParams.get('view') as 'list' | 'board'
  // Carried over from the main Dashboard's branch/date filters (see dashboard-v2/dashboardLinks.ts)
  // so opening this page from a dashboard tile shows the same slice of data, not the page's own defaults.
  const initialBranchId = searchParams.get('branchId') || 'all'
  const initialStartDate = searchParams.get('startDate') || ''
  const initialEndDate = searchParams.get('endDate') || ''
  // A dashboard tile always deep-links with one of these params (e.g. ?stage=closed_won) to
  // show a specific filtered slice — that flow should keep landing on the list view exactly
  // as before. A bare sidebar click (no params at all) is the only case that should default
  // to the board/Kanban view instead.
  const cameFromDashboardTile = !!(searchParams.get('stage') || searchParams.get('branchId') || searchParams.get('startDate') || searchParams.get('endDate'))

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'board'>(initialView || (cameFromDashboardTile ? 'list' : 'board'))
  const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all')
  const [queryParams, setQueryParams] = useState({
    ownerId: '',
    stage: initialStage || 'all',
    type: 'all',
    branchId: initialBranchId,
    leadSource: 'all',
    search: '',
    startDate: initialStartDate,
    endDate: initialEndDate
  })
  // Defaults to "All Time" unless a dashboard tile passed a specific range along.
  const [dateRange, setDateRange] = useState<DateRangeValue>(
    initialStartDate && initialEndDate
      ? { period: 'custom', startDate: initialStartDate, endDate: initialEndDate }
      : { period: 'allTime' }
  )

  const handleDateRangeChange = (value: DateRangeValue) => {
    setDateRange(value)
    setQueryParams(prev => ({
      ...prev,
      startDate: value.period === 'allTime' ? '' : (value.startDate || ''),
      endDate: value.period === 'allTime' ? '' : (value.endDate || '')
    }))
  }

  const userInfo = localStorage.getItem('userInfo')
  const currentUser = userInfo ? JSON.parse(userInfo) : null

  const { data: userData } = useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => getUsers(),
  })
  const users = userData?.users || []

  // The "Team" tab only makes sense for someone who actually has people reporting to
  // them (or an admin/manager role) — a plain rep with no reports sees identical data
  // in "Team" and "Mine" anyway, so showing the toggle is just confusing.
  const currentUserId = currentUser?.id || currentUser?._id
  const hasDirectReports = users.some((u: any) => u.reportsTo?.id === currentUserId)
  const showTeamTab = isManager(currentUser) || hasDirectReports

  const { data: branchData } = useQuery({
    queryKey: ['branches', 'list'],
    queryFn: () => getBranches(),
  })
  const branches = branchData || []

  const { data, isLoading, isError } = useQuery({
    queryKey: ['opportunities', queryParams, filterMode],
    queryFn: () => {
      const params: any = { ...queryParams }
      if (filterMode === 'mine' && currentUser) {
        params.ownerId = currentUser.id || currentUser._id
      }
      if (params.stage === 'all') delete params.stage
      if (params.type === 'all') delete params.type
      if (params.branchId === 'all') delete params.branchId
      if (params.leadSource === 'all') delete params.leadSource
      if (params.ownerId === '') delete params.ownerId
      if (!params.startDate) delete params.startDate
      if (!params.endDate) delete params.endDate
      return getOpportunities(params)
    },
    refetchInterval: 5000,
  })

  const { getStatusDetails: getLeadStatusDetails } = useLeadStatuses()
  const allOpportunities = data?.opportunities || []
  const filteredOpportunities = allOpportunities

  const opportunitiesTotalCount = useEntityTotalCount('opportunities', '/opportunities')

  const handleFilterChange = (key: string, value: string) => {
    setQueryParams(prev => ({ ...prev, [key]: value }))
  }

  // Same rule as the Source column on the Leads table: API leads show the original
  // source label the integration supplied, not the generic "api".
  const formatLeadSource = (lead?: Opportunity['lead']) => {
    if (!lead?.source) return ""
    const src = lead.source === 'api' && lead.sourceDetails?.originalSource ? lead.sourceDetails.originalSource : lead.source
    if (src === 'meta_leadgen') return 'Meta Ads'
    if (src === 'meta_ads') return 'Meta Ads (Custom)'
    if (src === 'google_ads') return 'Google Ads'
    if (src === 'facebook_payload') return 'Facebook Lead'
    if (src === 'lead_squared') return 'LeadSquared'
    return src.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  }

  const handleExport = () => {
    if (filteredOpportunities.length === 0) {
      toast.error("No opportunities to export")
      return
    }

    const excelData = filteredOpportunities.map((opp: Opportunity) => ({
      "Name": opp.name || "",
      "Account": opp.account?.name || "",
      "Stage": opp.stage?.replace(/_/g, " ") || "",
      "Lead Status Before Opportunity": opp.leadStatusAtConversion ? getLeadStatusDetails(opp.leadStatusAtConversion).label : "",
      "Lead Current Status": opp.lead?.status ? getLeadStatusDetails(opp.lead.status).label : "",
      "Lead Source": formatLeadSource(opp.lead) || opp.leadSource || "",
      "Amount": opp.amount || 0,
      "Payment Status": opp.paymentStatus || "",
      "Type": opp.type || "",
      "Owner": opp.owner ? `${opp.owner.firstName} ${opp.owner.lastName}`.trim() : "",
      "Branch": opp.branch?.name || "",
      "Close Date": opp.closeDate ? formatIST(opp.closeDate, "yyyy-MM-dd") : "",
      "Created At": opp.createdAt ? formatIST(opp.createdAt, "yyyy-MM-dd HH:mm:ss") : "",
    }))

    const worksheet = XLSX.utils.json_to_sheet(excelData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Opportunities")

    const maxWidth = 50
    const colWidths = Object.keys(excelData[0] || {}).map((key) => ({
      wch: Math.min(Math.max(key.length, 10), maxWidth)
    }))
    worksheet["!cols"] = colWidths

    XLSX.writeFile(workbook, `opportunities_${toISTDateString()}.xlsx`)
  }

  const resetFilters = () => {
    setQueryParams({
      ownerId: '',
      stage: 'all',
      type: 'all',
      branchId: 'all',
      leadSource: 'all',
      search: '',
      startDate: '',
      endDate: ''
    })
    setFilterMode('all')
    setDateRange({ period: 'allTime' })
  }

  const hasActiveFilters =
    queryParams.ownerId !== '' ||
    queryParams.stage !== 'all' ||
    queryParams.type !== 'all' ||
    queryParams.branchId !== 'all' ||
    queryParams.leadSource !== 'all' ||
    filterMode === 'mine'

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center flex-1">
        <div className="text-red-500 mb-4">Error loading opportunities. Please try again.</div>
        <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-background text-foreground">

      {/* ── Header ── */}
      <div className="flex-none px-4 sm:px-6 pt-4 sm:pt-6 pb-2 space-y-3">

        {/* Title row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-[10px] bg-[hsl(var(--chart-5))]/10 flex items-center justify-center text-[hsl(var(--chart-5))] shrink-0">
              <Target className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-bold font-poppins text-foreground tracking-tight flex items-center gap-2.5">
                Opportunities
                <span className="bg-muted text-muted-foreground px-2.5 py-0.5 rounded-full text-sm font-bold hidden sm:inline">
                  {opportunitiesTotalCount ?? allOpportunities.length}
                </span>
              </h1>
              <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm hidden sm:block">
                Track your deals and sales pipeline.
              </p>
            </div>
          </div>
          {/* Create button — always visible */}
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="h-9 sm:h-10 px-3 sm:px-4 bg-[hsl(var(--chart-5))] text-white hover:bg-[hsl(var(--chart-5))]/90 shadow-lg shadow-[hsl(var(--chart-5))]/20 rounded-xl gap-1.5 text-xs sm:text-sm font-semibold shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden xs:inline">Create</span>
            <span className="hidden sm:inline"> Opportunity</span>
          </Button>
        </div>

        {/* Controls row — scrollable on mobile */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">

          {/* Team / Mine toggle — only shown to users who actually have a team to view */}
          {showTeamTab && (
            <div className="flex bg-muted/60 p-1 rounded-[10px] shrink-0">
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => { setFilterMode('all'); handleFilterChange('ownerId', '') }}
                className={`rounded-[8px] h-8 px-2.5 text-xs font-semibold transition-all gap-1.5 ${filterMode === 'all' && !queryParams.ownerId ? 'bg-card text-[hsl(var(--chart-5))] shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Users className="h-3.5 w-3.5" />
                Team
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setFilterMode('mine')}
                className={`rounded-[8px] h-8 px-2.5 text-xs font-semibold transition-all gap-1.5 ${filterMode === 'mine' ? 'bg-card text-[hsl(var(--chart-5))] shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <User className="h-3.5 w-3.5" />
                Mine
              </Button>
            </div>
          )}

          {/* List / Board view toggle */}
          <div className="flex bg-muted/60 p-1 rounded-[10px] shrink-0">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                "rounded-[8px] h-8 px-2.5 transition-all",
                viewMode === 'list' ? 'bg-card text-[hsl(var(--chart-5))] shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
              title="List view"
            >
              <LayoutList className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => setViewMode('board')}
              className={cn(
                "rounded-[8px] h-8 px-2.5 transition-all",
                viewMode === 'board' ? 'bg-card text-[hsl(var(--chart-5))] shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
              title="Board view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>

          {/* Date range */}
          <DateRangeDropdown
            value={dateRange}
            onChange={handleDateRangeChange}
            presets={['allTime', 'thisMonth', 'lastMonth', 'custom']}
          />

          {/* Filter popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "rounded-[10px] transition-all h-9 gap-1.5 shrink-0 border-border",
                  hasActiveFilters
                    ? "border-[hsl(var(--chart-5))]/30 text-[hsl(var(--chart-5))] bg-[hsl(var(--chart-5))]/5"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Filter className="h-4 w-4" />
                <span className="text-xs font-semibold">Filter</span>
                {hasActiveFilters && (
                  <Badge className="h-4 w-4 p-0 flex items-center justify-center bg-[hsl(var(--chart-5))] text-white text-[10px] rounded-full ml-0.5">
                    !
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-80 max-h-[80dvh] overflow-y-auto p-4 rounded-2xl shadow-2xl border-border/50"
              align="end"
              side="bottom"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm">Filters</h4>
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="h-7 px-2 text-xs text-[hsl(var(--chart-5))] hover:text-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/5">
                    Reset
                  </Button>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sales Owner</label>
                  <Select value={queryParams.ownerId || 'all'} onValueChange={(v) => handleFilterChange('ownerId', v === 'all' ? '' : v)}>
                    <SelectTrigger className="h-9 rounded-lg bg-muted/50 border-0"><SelectValue placeholder="All Owners" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">All Owners</SelectItem>
                      {users.map((u: any) => (
                        <SelectItem key={u.id} value={u.id}>{u.firstName} {u.lastName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Deal Stage</label>
                  <Select value={queryParams.stage} onValueChange={(v) => handleFilterChange('stage', v)}>
                    <SelectTrigger className="h-9 rounded-lg bg-muted/50 border-0"><SelectValue placeholder="All Stages" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">All Stages</SelectItem>
                      <SelectItem value="expected">Expected</SelectItem>
                      <SelectItem value="closed_won">Closed Won</SelectItem>
                      <SelectItem value="closed_lost">Closed Lost</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Deal Type</label>
                  <Select value={queryParams.type} onValueChange={(v) => handleFilterChange('type', v)}>
                    <SelectTrigger className="h-9 rounded-lg bg-muted/50 border-0"><SelectValue placeholder="All Types" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="NEW_BUSINESS">New Business</SelectItem>
                      <SelectItem value="UPSALE">Upsale</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Branch</label>
                  <Select value={queryParams.branchId} onValueChange={(v) => handleFilterChange('branchId', v)}>
                    <SelectTrigger className="h-9 rounded-lg bg-muted/50 border-0"><SelectValue placeholder="All Branches" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">All Branches</SelectItem>
                      {branches.map((b: any) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Source</label>
                  <Select value={queryParams.leadSource} onValueChange={(v) => handleFilterChange('leadSource', v)}>
                    <SelectTrigger className="h-9 rounded-lg bg-muted/50 border-0"><SelectValue placeholder="All Sources" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">All Sources</SelectItem>
                      <SelectItem value="website">Website</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="social">Social</SelectItem>
                      <SelectItem value="paid_ad">Paid Ad</SelectItem>
                      <SelectItem value="import">Import</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="meta_leadgen">Meta Ads</SelectItem>
                      <SelectItem value="cold_call">Cold Call</SelectItem>
                      <SelectItem value="email_campaign">Email Campaign</SelectItem>
                      <SelectItem value="google_ads">Google Ads</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

              </div>
            </PopoverContent>
          </Popover>

          {/* Export */}
          <Button variant="outline" size="sm" onClick={handleExport} className="rounded-xl h-9 gap-1.5 shrink-0">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Export</span>
          </Button>

          {/* Clear filters — only when active */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="rounded-xl h-9 gap-1 shrink-0 text-destructive border-destructive/40 hover:bg-destructive/10 text-xs font-semibold"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center p-12">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-4 border-[hsl(var(--chart-5))] border-t-transparent animate-spin" />
            <p className="text-sm text-muted-foreground">Loading opportunities...</p>
          </div>
        </div>
      ) : (
        <div data-tour="opportunities-board" className={`flex-1 min-h-0 px-4 sm:px-6 pt-2 pb-20 sm:pb-6 ${viewMode === 'list' ? 'overflow-auto' : 'overflow-hidden'}`}>
          <LostApprovalsPanel />
          {viewMode === 'list' ? (
            <>
              {/* Mobile card list (below lg) */}
              <div className="flex flex-col gap-3 lg:hidden">
                {filteredOpportunities.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground text-sm border rounded-xl bg-card">
                    No opportunities found.
                  </div>
                ) : (
                  filteredOpportunities.map((opp: Opportunity) => (
                    <OpportunityMobileCard key={opp.id} opportunity={opp} />
                  ))
                )}
              </div>
              {/* Desktop table (lg and above) */}
              <div className="hidden lg:block rounded-xl border border-border bg-card text-card-foreground shadow-sm overflow-hidden">
                <DataTable columns={columns} data={filteredOpportunities} searchKeys={["name", "stage", "description"]} resultsLabel="opportunities" totalCount={opportunitiesTotalCount} />
              </div>
            </>
          ) : (
            <div className="h-full">
              <KanbanBoard opportunities={filteredOpportunities} />
            </div>
          )}
        </div>
      )}

      <CreateOpportunityDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  )
}
