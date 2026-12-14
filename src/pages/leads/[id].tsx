import { useWhatsAppEnabled, useFeatureEnabled } from '@/hooks/useWhatsAppEnabled'
import { useNavigate, useParams, Link } from "react-router-dom"
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query"
import { api } from "@/services/api"
import { useCurrency } from "@/contexts/CurrencyContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Phone, Ban, Contact as ContactIcon, ChevronRight, Mail, Calendar, User, Building, Pencil, MessageSquare, CheckSquare, GripVertical, CheckCircle2, Video, UserPlus, Clock, History, RefreshCw, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLeadStatuses } from "@/hooks/useLeadStatuses"
import { LogCallDialog } from "@/components/LogCallDialog"
import { BonvoiceCallButton } from "@/components/bonvoice/BonvoiceCallButton"
import { ConvertLeadDialog } from "@/components/ConvertLeadDialog"
import { EditLeadDialog } from "@/components/shared/EditLeadDialog"
import { CreateTaskDialog } from "@/components/CreateTaskDialog"
import { CreateFollowUpDialog } from "@/components/CreateFollowUpDialog"
import { LogNoteDialog } from "@/components/LogNoteDialog"
import { suggestNextStep, type AiNextStepSuggestion } from "@/services/followUpService"
import { motion } from "framer-motion"
import { ScheduleMeetingDialog } from "@/components/ScheduleMeetingDialog"
import { AssignLeadDialog } from "@/components/AssignLeadDialog"
import { useState } from "react"
import { toast } from "sonner"
import { formatWhatsAppNumber, formatPhoneForCall, isAdmin, isSuperAdmin, isBranchManager } from "@/lib/utils"
import { LeadTimeline } from "@/components/leads/LeadTimeline"
import TimelineFeed from "@/components/shared/TimelineFeed"
import { CollaborationBadge } from "@/components/shared/CollaborationBadge"
import { EmailComposeDialog } from "@/components/EmailComposeDialog"
import { AddProductToLeadDialog } from "@/components/leads/AddProductToLeadDialog"
import { formatIST } from "@/lib/dateUtils"
import { V2 } from "@/lib/uiV2"
import { CallRecordingPlayer } from "@/components/CallRecordingPlayer"
import { isMobileApp, initiateCall as initiateCallBridge } from "@/utils/mobileBridge"
import { getBestDurationSeconds, formatDuration } from "@/lib/callUtils"
import { 
  ProductShareDropdown, 
  QuickConvertWonDialog, 
  QuickConvertLostDialog 
} from "@/components/leads"



// Dashboard V2 design language (see .claude/skills/web-ui-v2.md and src/lib/uiV2.ts).
const CARD = V2.card
const ITEM_CARD = "overflow-hidden rounded-[10px] border border-border bg-card shadow-none transition-colors hover:bg-[hsl(var(--chart-5))]/5"
const EMPTY_STATE = V2.emptyState
const SECTION_TITLE = V2.cardTitle
const ICON_TILE = "flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[hsl(var(--chart-5))]/10 text-[hsl(var(--chart-5))]"
const ACTIVITY_TABS = [
  { value: 'timeline', label: 'Timeline' },
  { value: 'whatsapp', label: 'WhatsApp Messages' },
  { value: 'whatsapp-calls', label: 'WhatsApp Calls' },
  { value: 'calls', label: 'Call History' },
  { value: 'history', label: 'Ownership History' },
] as const

const DraggableActivity = ({ type, icon: Icon, label, onDragStart, onClick }: { type: string; icon: React.ElementType; label: string; onDragStart: (e: React.DragEvent, type: string) => void; onClick: (type: string) => void }) => (
  <div
    draggable
    onDragStart={(e) => onDragStart(e, type)}
    onClick={() => onClick(type)}
    className="flex items-center gap-2 p-2.5 bg-card border border-border rounded-[10px] cursor-grab active:cursor-grabbing hover:bg-[hsl(var(--chart-5))]/5 transition-colors"
  >
    <GripVertical className="h-4 w-4 text-muted-foreground" />
    <Icon className="h-4 w-4 text-[hsl(var(--chart-5))]" />
    <span className="text-sm font-medium font-poppins">{label}</span>
  </div>
)

// WhatsApp icon component
const WhatsAppIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
)


// sourceDetails is sometimes a JSON string, sometimes already an object, and occasionally
// malformed - an unguarded JSON.parse here throws during render and gets caught by the
// page-level ErrorBoundary ("Something went wrong") instead of just hiding the detail.
function safeSourceDetails(sourceDetails: unknown): Record<string, any> {
  if (!sourceDetails) return {}
  if (typeof sourceDetails === 'string') {
    try {
      return JSON.parse(sourceDetails) || {}
    } catch {
      return {}
    }
  }
  return sourceDetails as Record<string, any>
}

export default function LeadDetailPage() {
  const { formatCurrency } = useCurrency()
  const { id } = useParams()
  const navigate = useNavigate()
  const [isLogCallOpen, setIsLogCallOpen] = useState(false)
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false)
  const [isLogNoteOpen, setIsLogNoteOpen] = useState(false)
  const [noteInitialContent, setNoteInitialContent] = useState('')
  const [isScheduleMeetingOpen, setIsScheduleMeetingOpen] = useState(false)
  const [isConvertOpen, setIsConvertOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState<AiNextStepSuggestion | null>(null)
  const [isAiThinking, setIsAiThinking] = useState(false)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [isQuickWonOpen, setIsQuickWonOpen] = useState(false)
  const [isQuickLostOpen, setIsQuickLostOpen] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [activityTab, setActivityTab] = useState('timeline')
  const { statuses, selectableStatuses, getStatusDetails } = useLeadStatuses()
  const queryClient = useQueryClient()

  const { data: lead, isLoading: leadLoading, isError: leadIsError, error: leadError } = useQuery({
    queryKey: ['lead', id],
    queryFn: async () => (await api.get(`/leads/${id}`)).data,
    enabled: id !== 'new',
    retry: (failureCount, err: any) => {
      const status = err?.response?.status
      // 403 (no longer visible) and 404 (deleted/wrong id) are permanent - retrying wastes time
      // and delays showing the right message. Anything else (timeout, 5xx, network blip) is
      // worth a couple of retries before giving up.
      if (status === 403 || status === 404) return false
      return failureCount < 2
    }
  })

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      // CRITICAL: Prevent qualification without products
      if (['qualified', 'converted'].includes(newStatus)) {
        if (!lead.products || lead.products.length === 0) {
          throw new Error("Please add at least one product before qualifying or converting this lead.")
        }
      }
      await api.put(`/leads/${id}`, { status: newStatus })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success("Lead status updated")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update lead status")
    }
  })

  const { data: calls } = useQuery({
    queryKey: ['calls', id],
    queryFn: async () => (await api.get(`/calls/lead/${id}`)).data,
    enabled: id !== 'new'
  })

  const { data: linkedContacts } = useQuery<{ contacts: { id: string; firstName: string; lastName: string; isBlocked: boolean }[] }>({
    queryKey: ['lead-contacts', id],
    queryFn: async () => (await api.get(`/contacts/by-lead/${id}`)).data,
    enabled: id !== 'new',
    retry: false
  })

  const whatsAppEnabled = useWhatsAppEnabled()
  const happileeEnabled = useFeatureEnabled('happilee')
  const { data: whatsappMessages, isLoading: wsLoading } = useQuery({
    queryKey: ['whatsapp-messages', id],
    queryFn: async () => (await api.get(`/whatsapp/lead/${id}`)).data,
    enabled: id !== 'new' && whatsAppEnabled,
    retry: false
  })

  if (leadLoading) return <div className={V2.page}><Skeleton className="h-16 w-full rounded-[10px]" /><div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-96 rounded-[10px]" /><Skeleton className="h-96 md:col-span-2 rounded-[10px]" /></div></div>

  if (leadIsError) {
    const status = (leadError as any)?.response?.status
    if (status === 403) {
      return (
        <div className="p-8 text-center space-y-3">
          <p className="text-lg font-semibold">You no longer have access to this lead</p>
          <p className="text-sm text-muted-foreground">It may have been reassigned to someone outside your team. Contact your manager if this looks wrong.</p>
          <Button onClick={() => navigate('/leads')}>Back to Leads</Button>
        </div>
      )
    }
    if (status === 404) {
      return (
        <div className="p-8 text-center space-y-3">
          <p className="text-lg font-semibold">Lead not found</p>
          <p className="text-sm text-muted-foreground">It may have been deleted, or the link is incorrect.</p>
          <Button onClick={() => navigate('/leads')}>Back to Leads</Button>
        </div>
      )
    }
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-lg font-semibold">Couldn't load this lead</p>
        <p className="text-sm text-muted-foreground">There was a problem reaching the server. Check your connection and try again.</p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['lead', id] })}>Retry</Button>
      </div>
    )
  }

  if (!lead) return <div className="p-8">Lead not found</div>

  const isWhatsAppCall = (msg: any) => {
    const desc = (msg.description || msg.content || '').toLowerCase();
    const subj = (msg.subject || '').toLowerCase();
    return (
      subj.includes('call') ||
      desc.includes('voice call') ||
      desc.includes('video call') ||
      desc.includes('call not connected') ||
      desc.includes('initiated whatsapp call')
    );
  };

  const whatsappMessagesOnly = whatsappMessages ? whatsappMessages.filter((msg: any) => !isWhatsAppCall(msg)) : [];
  const whatsappCallsOnly = whatsappMessages ? whatsappMessages.filter((msg: any) => isWhatsAppCall(msg)) : [];

  const totalWaCalls = whatsappCallsOnly.length;
  const totalWaDuration = whatsappCallsOnly.reduce((acc: number, call: any) => acc + getBestDurationSeconds(call), 0);
  const lastWaCallDate = whatsappCallsOnly.length > 0
    ? new Date(Math.max(...whatsappCallsOnly.map((c: any) => new Date(c.date).getTime())))
    : null;

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('activityType', type)
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = () => {
    setDragOver(false)
  }

  const handleActivityAction = (type: string) => {
    if (type === 'call') setIsLogCallOpen(true)
    else if (type === 'task') setIsCreateTaskOpen(true)
    else if (type === 'note') {
      setNoteInitialContent('')
      setIsLogNoteOpen(true)
    }
    else if (type === 'meeting') setIsScheduleMeetingOpen(true)
    else if (type === 'whatsapp') {
      const phone = formatWhatsAppNumber(lead?.phone, lead?.phoneCountryCode)
      if (phone) {
        const callSessionId = crypto.randomUUID()
        // Background log
        const logWhatsApp = async () => {
          try {
            const userInfo = localStorage.getItem('userInfo')
            const token = userInfo ? JSON.parse(userInfo).token : null
            await fetch(`/api/interactions/leads/${lead.id}/quick-log`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
              },
              body: JSON.stringify({ type: 'whatsapp', phoneNumber: phone, callSessionId })
            })
          } catch (err) {
            console.warn('Failed to log WhatsApp interaction:', err)
          }
        }
        logWhatsApp()

        // Intent redirection
        window.location.href = `https://wa.me/${phone}`
      }
      else toast.error('No phone number available')
    }
    else if (type === 'whatsapp-call') {
      if (lead?.phone) {
        handleWhatsAppCall(lead.phone)
      } else {
        toast.error('No phone number available')
      }
    }
    else if (type === 'email') {
      if (lead?.email) {
        window.open(`mailto:${lead.email}`, '_blank')
        // Smart Log
        setNoteInitialContent(`Sent email to ${lead.email}. Subject: `)
        setIsLogNoteOpen(true)
      }
      else toast.error('No email available')
    }
    else toast.info(`Create ${type} dialog coming soon!`)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const type = e.dataTransfer.getData('activityType')
    handleActivityAction(type)
  }

  // Unified Activity List
  // We normalize data to a common structure: { _id, type, date, subject, description, ...meta }


  const initiateCall = async (phone: string) => {
    if (!phone) return toast.error("No phone number available")
    const cleanPhone = phone.replace(/[^0-9+]/g, '') // Keep + for international

    const callSessionId = crypto.randomUUID()

    // If in mobile app, try native bridge first
    if (isMobileApp()) {
      initiateCallBridge(cleanPhone, callSessionId);
      // We only log it to the backend so we have an initiated record for reconciliation. 
      // DO NOT call /telephony/outbound here as that triggers Twilio, resulting in double dialing.
      try {
        await api.post('/calls/initiate', {
          phoneNumber: cleanPhone,
          leadId: lead.id,
          callSessionId,
          direction: 'outbound'
        })
      } catch (err) {
        console.error('Failed to log outbound call initiation:', err)
      }
      return
    }

    toast.promise(
      api.post('/telephony/outbound', {
        to: cleanPhone,
        leadId: lead.id,
        callSessionId
      }),
      {
        loading: 'Initiating call...',
        success: 'Call initiated! Your phone will ring shortly.',
        error: (err: any) => err.response?.data?.message || 'Failed to initiate call'
      }
    )
  }

  const handleSuggestNextStep = async () => {
    if (!id || id === 'new') return
    setIsAiThinking(true)
    try {
      const suggestion = await suggestNextStep(id)
      setAiSuggestion(suggestion)
      setFollowUpDialogOpen(true)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not get an AI suggestion right now')
    } finally {
      setIsAiThinking(false)
    }
  }

  const handleWhatsAppCall = async (phone: string) => {
    const cleanPhone = formatWhatsAppNumber(phone, lead?.phoneCountryCode)
    if (cleanPhone) {
      const callSessionId = crypto.randomUUID()
      try {
        const userInfo = localStorage.getItem('userInfo')
        const token = userInfo ? JSON.parse(userInfo).token : null
        await fetch(`/api/interactions/leads/${lead.id}/quick-log`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ type: 'whatsapp-call', phoneNumber: cleanPhone, callSessionId })
        })
      } catch (err) {
        console.warn('Failed to log WhatsApp Call interaction:', err)
      }
      queryClient.invalidateQueries({ queryKey: ['lead', id] })
      window.location.href = `https://wa.me/${cleanPhone}`
    } else {
      toast.error('No phone number available')
    }
  }

  // Defensive fallback: Radix's Select can't display a value that isn't among its items
  // (renders blank instead) — if a lead's status somehow isn't in the org's configured
  // list at all (e.g. a stale/removed custom status), add it back in as a disabled item
  // purely so the trigger has something to render.
  const statusDropdownOptions = selectableStatuses.some((s) => s.id === lead.status)
    ? selectableStatuses
    : [...selectableStatuses, { ...getStatusDetails(lead.status), disabled: true }]

  return (
    <div data-tour="lead-detail-main" className={`${V2.page} pb-20 sm:pb-6`}>
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-9 w-9 shrink-0 rounded-[10px]">
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className={`hidden sm:flex ${V2.headerIcon} text-xl font-medium font-poppins`}>
            {(lead.firstName?.[0] || '?').toUpperCase()}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-1">
              <h1 className={`${V2.h1} truncate`}>
                {lead.firstName} {lead.lastName || ''}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                {id && <CollaborationBadge resourceId={`leads/${id}`} />}
                <Badge 
                  variant="outline" 
                  className="text-[10px] sm:text-xs font-semibold uppercase tracking-tight h-6 rounded-full px-3"
                  style={{
                    backgroundColor: `${getStatusDetails(lead.status).color}15`,
                    color: getStatusDetails(lead.status).color,
                    borderColor: `${getStatusDetails(lead.status).color}30`
                  }}
                >
                  {getStatusDetails(lead.status).label}
                </Badge>
                {lead.closedOpportunityStatus === "Won" && lead.wonTeamName && (
                  <Badge
                    variant="outline"
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-tight h-6 rounded-full px-3"
                    title={lead.wonTeamName}
                  >
                    Won by {lead.wonTeamName}
                  </Badge>
                )}
                {lead.reEnquiryCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] sm:text-xs font-semibold uppercase tracking-tight h-6 rounded-full px-3 bg-orange-100 text-orange-700 hover:bg-orange-100">
                    Re-Enquiry ({lead.reEnquiryCount})
                  </Badge>
                )}
                {lead.originalLeadId && (
                  <Link to={`/leads/${lead.originalLeadId}`}>
                    <Badge variant="secondary" className="text-[10px] sm:text-xs font-semibold h-6 rounded-full px-3 bg-orange-100 text-orange-700 hover:bg-orange-200">
                      Re-enquiry of earlier lead
                    </Badge>
                  </Link>
                )}
                {linkedContacts?.contacts?.map((c) => (
                  <Link key={c.id} to={`/contacts/${c.id}`}>
                    <Badge variant="outline" className="text-[10px] sm:text-xs font-semibold h-6 rounded-full px-3 gap-1 border-[hsl(var(--chart-5))]/20 bg-[hsl(var(--chart-5))]/5 text-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/10">
                      <ContactIcon className="h-3 w-3" /> Contact: {c.firstName} {c.lastName}
                    </Badge>
                  </Link>
                ))}
              </div>
            </div>
            {lead.company?.trim() && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                <Building className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="truncate">{lead.company}</span>
              </div>
            )}
          </div>

          <div className="hidden sm:flex flex-col items-end shrink-0">
            {lead.potentialValue > 0 && (
              <span className="text-lg font-medium font-poppins text-success mb-1">
                {formatCurrency(lead.potentialValue, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
            )}
          </div>
        </div>

        {/* Mobile Dashboard Actions / Desktop Full Actions */}
        <div className="flex flex-wrap items-start gap-2 px-2 sm:px-0">
          <div className="flex-1 min-w-[140px] sm:hidden">
            <Select value={lead.status || "new"} onValueChange={(val) => updateStatusMutation.mutate(val)}>
              <SelectTrigger className="w-full h-9 text-xs rounded-[10px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
                  <SelectContent>
                    {statusDropdownOptions.map((status) => (
                      <SelectItem key={status.id} value={status.id} disabled={(status as { disabled?: boolean }).disabled}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                          {status.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
            </Select>
          </div>

          <div className="hidden sm:block">
            <Select value={lead.status || "new"} onValueChange={(val) => updateStatusMutation.mutate(val)}>
              <SelectTrigger className="w-[160px] h-9 text-xs rounded-[10px]">
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                {statusDropdownOptions.map((status) => (
                  <SelectItem key={status.id} value={status.id} disabled={(status as { disabled?: boolean }).disabled}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />
                      {status.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-start gap-1.5 ml-auto sm:ml-0 overflow-x-auto pb-1 no-scrollbar">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSuggestNextStep}
              disabled={isAiThinking}
              className="h-9 px-2 sm:px-3 text-xs rounded-[10px] border-purple-500/30 bg-purple-500/5 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 hover:text-purple-600"
            >
              <motion.span
                animate={isAiThinking ? { rotate: 360 } : { rotate: 0 }}
                transition={isAiThinking ? { repeat: Infinity, duration: 1.1, ease: 'linear' } : {}}
                className="sm:mr-2 inline-flex"
              >
                <Sparkles className="h-4 w-4" />
              </motion.span>
              <span className="hidden sm:inline">{isAiThinking ? 'AI is thinking…' : 'AI: Next Step'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setAiSuggestion(null); setFollowUpDialogOpen(true) }}
              className="h-9 px-2 sm:px-3 text-xs rounded-[10px]"
            >
              <Calendar className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Follow-up</span>
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsEditOpen(true)} className="h-9 px-2 sm:px-3 text-xs rounded-[10px]">
              <Pencil className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAssignDialogOpen(true)} className="h-9 px-2 sm:px-3 text-xs rounded-[10px]">
              <UserPlus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Assign</span>
            </Button>
            {happileeEnabled && (
              <Button variant="outline" size="sm" onClick={() => navigate(`/happilee/send?leadId=${lead.id}`)} className="h-9 px-2 sm:px-3 text-xs rounded-[10px]">
                <MessageSquare className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Happilee</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setEmailDialogOpen(true)} className="h-9 px-2 sm:px-3 text-xs rounded-[10px]">
              <Mail className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Email</span>
            </Button>
            <div className="flex flex-col gap-2">
              <Button
                variant="default"
                size="sm"
                className="h-9 px-3 sm:px-4 text-xs rounded-[10px] font-semibold bg-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/90 text-white shadow-lg shadow-[hsl(var(--chart-5))]/20"
                onClick={() => {
                  if (!lead.products || lead.products.length === 0) {
                    toast.error("Please add at least one product before moving this lead to the pipeline.")
                    setProductDialogOpen(true)
                    return
                  }
                  setIsConvertOpen(true)
                }}
                disabled={lead.isConverted}
              >
                <CheckCircle2 className="h-4 w-4 sm:mr-2" />
                <span>{lead.isConverted ? 'Converted' : 'Move to Pipeline'}</span>
              </Button>

              {!lead.isConverted && lead.products && lead.products.length > 0 && (
                <div className="flex items-center gap-2 animate-in slide-in-from-top-2 duration-300">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-[10px] rounded-[10px] bg-green-50 text-green-700 border-green-200 hover:bg-green-100 dark:bg-transparent dark:text-green-400 dark:border-green-500/60 dark:hover:bg-green-500/10"
                    onClick={() => setIsQuickWonOpen(true)}
                  >
                    Closed Won
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-[10px] rounded-[10px] bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-transparent dark:text-red-400 dark:border-red-500/60 dark:hover:bg-red-500/10"
                    onClick={() => setIsQuickLostOpen(true)}
                  >
                    Closed Lost
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Sidebar */}
        <div className="md:col-span-1 space-y-6">
          <Card className={CARD}>
            <CardHeader><CardTitle className={SECTION_TITLE}><span className={ICON_TILE}><User className="h-4 w-4" /></span>Contact Info</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-muted-foreground" /> <span>{lead.email}</span></div>
              {lead.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="flex items-center gap-2">
                    <a href={`tel:${formatPhoneForCall(lead.phone, lead.phoneCountryCode)}`} className="hover:underline">{lead.phone}</a>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 rounded-full text-green-600 hover:text-green-700 hover:bg-green-50"
                      onClick={() => initiateCall(lead.phone)}
                      title="Call via CRM"
                    >
                      <Phone className="h-3 w-3" />
                    </Button>
                    <BonvoiceCallButton leadId={lead.id} phone={lead.phone} />
                  </span>
                </div>
              )}

              {lead.secondaryPhone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="flex items-center gap-2">
                    <a href={`tel:${formatPhoneForCall(lead.secondaryPhone, lead.phoneCountryCode)}`} className="hover:underline text-muted-foreground">{lead.secondaryPhone}</a>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 rounded-full text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => initiateCall(lead.secondaryPhone)}
                      title="Call Alt via CRM"
                    >
                      <Phone className="h-3 w-3" />
                    </Button>
                    <BonvoiceCallButton leadId={lead.id} phone={lead.secondaryPhone} />
                  </span>
                </div>
              )}
              <div className="flex items-center gap-3"><Calendar className="h-4 w-4 text-muted-foreground" /> <span>Created: {formatIST(lead.createdAt, "MMM d, yyyy")}</span></div>
              
              {(() => {
                const details = safeSourceDetails(lead.sourceDetails);
                if (!details?.metaCreatedTime) return null;
                return (
                  <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
                    <Clock className="h-4 w-4" /> 
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase tracking-tight">Meta Captured</span>
                      <span className="text-sm font-semibold">{formatIST(details.metaCreatedTime, "MMM d, yyyy, h:mm a")}</span>
                    </div>
                  </div>
                );
              })()}
              
              {/* Source Display */}
              <div className="flex items-center gap-3">
                <Building className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-tight">Source [LIVE]</span>
                  <span className="text-sm font-semibold capitalize">
                    {(lead.source === 'api' && lead.sourceDetails?.originalSource) 
                      ? lead.sourceDetails.originalSource 
                      : lead.source}
                  </span>
                </div>
              </div>

              {/* Campaign Display */}
              {(() => {
                const details = safeSourceDetails(lead.sourceDetails);
                const campaign = details?.campaignName || details?.metaCampaignName;
                if (!campaign) return null;
                
                return (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-4 w-4">
                      <svg className="h-3.5 w-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-tight">Campaign</span>
                      <span className="text-sm font-semibold text-primary">
                        {campaign}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {lead.enquiryAbout && (
                <div className="pt-2 border-t mt-2">
                  <div className="flex items-start gap-3 mt-2">
                    <MessageSquare className="h-4 w-4 mt-1 text-muted-foreground" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">Enquiry</span>
                      <p className="text-sm text-muted-foreground whitespace-normal break-words break-all lg:break-normal max-w-[calc(100vw-6rem)] md:max-w-full">
                        {lead.enquiryAbout}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {lead.assignedTo ? (
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">Lead Owner</span>
                    <span className="text-xs text-muted-foreground">
                      {lead.assignedTo.firstName} {lead.assignedTo.lastName || ''} ({lead.assignedTo.email})
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 opacity-60">
                  <User className="h-4 w-4 text-muted-foreground font-italic" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">Lead Owner</span>
                    <span className="text-xs text-muted-foreground italic">Unassigned</span>
                  </div>
                </div>
              )}

              {lead.lastEnquiryDate && lead.reEnquiryCount > 0 && (
                <div className="flex items-center gap-3 text-orange-600 font-medium">
                  <History className="h-4 w-4" />
                  <span>Last Re-enquiry: {formatIST(lead.lastEnquiryDate, "MMM d, yyyy")}</span>
                </div>
              )}
              {lead.nextFollowUp ? (() => {
                const fu = lead.nextFollowUpDetail
                const overdue = new Date(lead.nextFollowUp).getTime() < Date.now()
                const owner = fu?.assignedTo ? `${fu.assignedTo.firstName || ''} ${fu.assignedTo.lastName || ''}`.trim() : ''
                return (
                  <div className={`rounded-xl border p-3 space-y-1.5 ${overdue ? 'border-red-300 bg-red-50 dark:bg-red-500/10' : 'border-indigo-200 bg-indigo-50 dark:bg-indigo-500/10'}`}>
                    <div className={`flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide ${overdue ? 'text-red-600' : 'text-indigo-600 dark:text-indigo-400'}`}>
                      <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Next follow-up{overdue ? ' · Overdue' : ''}</span>
                      {fu?.priority && <span className="rounded-full border px-2 py-0.5 text-[10px] normal-case">{String(fu.priority)}</span>}
                    </div>
                    <p className={`text-sm font-semibold ${overdue ? 'text-red-700 dark:text-red-400' : 'text-indigo-700 dark:text-indigo-300'}`}>{formatIST(lead.nextFollowUp, "MMM d, yyyy, h:mm a")}</p>
                    {fu?.subject && <p className="text-sm font-medium text-foreground break-words">{fu.subject}</p>}
                    {fu?.description && <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{fu.description}</p>}
                    {owner && <p className="text-xs text-muted-foreground">With {owner}</p>}
                    <Button variant="outline" size="sm" className="h-7 w-full text-xs rounded-lg" onClick={() => setFollowUpDialogOpen(true)}>Reschedule / add follow-up</Button>
                  </div>
                )
              })() : (
                <Button variant="outline" size="sm" className="h-8 w-full text-xs rounded-lg" onClick={() => setFollowUpDialogOpen(true)}>
                  <Clock className="mr-1.5 h-3.5 w-3.5" />Schedule a follow-up
                </Button>
              )}

              <div className="pt-2 border-t">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold text-sm">Products Interested</span>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setProductDialogOpen(true)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                </div>
                {lead.products && lead.products.length > 0 ? (
                  <div className="space-y-3">
                    {lead.products.map((kp: { productId: string; product?: { name: string }; quantity: number; price: number; customName?: string }) => (
                      <div key={kp.productId} className="text-sm border-b last:border-0 border-dashed pb-3 last:pb-0">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium">
                            {kp.customName || kp.product?.name} 
                            <span className="text-muted-foreground text-[10px] ml-1 bg-muted px-1 rounded font-normal">x{kp.quantity}</span>
                          </span>
                          <span className="font-bold text-primary">
                            {formatCurrency(kp.price * kp.quantity, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                          </span>
                        </div>
                        <div className="flex justify-start">
                          <ProductShareDropdown 
                            productId={kp.productId} 
                            productName={kp.product?.name || 'Product'} 
                            leadId={lead.id}
                            leadPhone={lead.phone}
                            leadEmail={lead.email}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">No products selected</span>
                )}
              </div>
            </CardContent>
          </Card>

          {linkedContacts?.contacts && linkedContacts.contacts.length > 0 && (
            <Card className={CARD}>
              <CardHeader><CardTitle className={SECTION_TITLE}><span className={ICON_TILE}><ContactIcon className="h-4 w-4" /></span>Linked Contact</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-muted-foreground font-poppins">This lead's number is saved as a contact.</p>
                {linkedContacts.contacts.map((c) => (
                  <Link
                    key={c.id}
                    to={`/contacts/${c.id}`}
                    className={V2.row}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="truncate text-sm font-medium font-poppins">{c.firstName} {c.lastName}</span>
                      {c.isBlocked && <Badge variant="destructive" className="h-5 gap-1 rounded-full text-[10px]"><Ban className="h-3 w-3" />Blocked</Badge>}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <Card className={CARD}>
            <CardHeader><CardTitle className={SECTION_TITLE}><span className={ICON_TILE}><GripVertical className="h-4 w-4" /></span>Quick Actions</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              <DraggableActivity type="call" icon={Phone} label="Log Call" onDragStart={handleDragStart} onClick={handleActivityAction} />
              <DraggableActivity type="whatsapp" icon={WhatsAppIcon} label="WhatsApp" onDragStart={handleDragStart} onClick={handleActivityAction} />
              <DraggableActivity type="email" icon={Mail} label="Email" onDragStart={handleDragStart} onClick={handleActivityAction} />
              <DraggableActivity type="meeting" icon={Video} label="Meeting" onDragStart={handleDragStart} onClick={handleActivityAction} />
              <DraggableActivity type="task" icon={CheckSquare} label="Task" onDragStart={handleDragStart} onClick={handleActivityAction} />
              <DraggableActivity type="note" icon={MessageSquare} label="Note" onDragStart={handleDragStart} onClick={handleActivityAction} />
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="md:col-span-2">
          <Tabs value={activityTab} onValueChange={setActivityTab}>
            <TabsList className="mb-4 grid h-auto w-full grid-cols-5 gap-0 rounded-[10px] border border-border bg-card p-1">
              {ACTIVITY_TABS.map(tab => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="relative isolate min-w-0 rounded-[8px] bg-transparent px-3 text-xs font-medium font-poppins shadow-none transition-colors data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none sm:text-sm"
                >
                  {activityTab === tab.value && (
                    <motion.span
                      layoutId="lead-activity-tab"
                      className="absolute inset-0 -z-10 rounded-[8px] bg-[hsl(var(--chart-5))]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="truncate">{tab.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="timeline" className="space-y-4">
              {/* Drag & Drop Zone - Integrated */}
              <div
                className={`transition-all border-2 border-dashed rounded-[10px] p-4 ${dragOver ? 'border-primary ring-2 ring-primary/20 bg-primary/5 h-24' : 'border-transparent h-0 overflow-hidden py-0'}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="text-center animate-pulse">
                  <p className="text-sm font-semibold text-primary">Drop here to log activity</p>
                </div>
              </div>

              <div className="space-y-4">
                {id && <TimelineFeed type="lead" id={id} />}
              </div>
            </TabsContent>

            <TabsContent value="whatsapp" className="space-y-4">
              {wsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : whatsappMessagesOnly.length > 0 ? (
                whatsappMessagesOnly.map((msg: any) => (
                  <Card key={msg.id} className={ITEM_CARD}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-full ${msg.direction === 'inbound' ? 'bg-orange-100 text-orange-600' : 'bg-teal-100 text-teal-600'}`}>
                          <MessageSquare className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{msg.direction === 'inbound' ? 'From Lead' : 'To Lead'}</span>
                            <span className="text-xs text-muted-foreground">{formatIST(msg.date, "MMM d, h:mm a")}</span>
                          </div>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                          {msg.actor && <span className="text-[10px] text-muted-foreground mt-2 block">Logged by {msg.actor}</span>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className={EMPTY_STATE}>
                  <MessageSquare className="mx-auto h-8 w-8 mb-2 opacity-20" />
                  <p>No WhatsApp messages recorded.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="whatsapp-calls" className="space-y-4">
              {/* WhatsApp Call Analytics Summary Banner */}
              <div className="grid grid-cols-3 gap-2 sm:gap-4 p-4 sm:p-6 rounded-[10px] border border-border bg-card">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Total Calls</p>
                  <p className="text-lg sm:text-2xl font-medium font-poppins text-emerald-600 dark:text-emerald-400">{totalWaCalls}</p>
                </div>
                <div className="text-center border-x border-emerald-100 dark:border-emerald-900/30">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Total Talk-Time</p>
                  <p className="text-lg sm:text-2xl font-medium font-poppins text-[hsl(var(--chart-4))]">{formatDuration(totalWaDuration)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Last Contacted</p>
                  <p className="text-sm font-semibold mt-1">
                    {lastWaCallDate ? formatIST(lastWaCallDate, "MMM d, yyyy") : 'Never'}
                  </p>
                </div>
              </div>

              {wsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : whatsappCallsOnly.length > 0 ? (
                whatsappCallsOnly.map((call: any) => (
                  <Card key={call.id} className={ITEM_CARD}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-full ${call.direction === 'inbound' ? 'bg-orange-100 text-orange-600 dark:bg-orange-950/30' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30'}`}>
                          <Phone className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                {call.direction === 'inbound' ? 'Incoming WhatsApp' : 'Outgoing WhatsApp'}
                              </span>
                              <span className="font-semibold text-sm">{call.subject || 'WhatsApp Call'}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">{formatIST(call.date, "MMM d, h:mm a")}</span>
                          </div>
                          
                          {call.content && <p className="text-sm text-muted-foreground mb-3">{call.content}</p>}
                          
                          <div className="flex flex-wrap items-center gap-4 text-xs">
                            {getBestDurationSeconds(call) > 0 && (
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {formatDuration(getBestDurationSeconds(call))}
                              </span>
                            )}
                            {call.callStatus && (
                              <Badge variant="outline" className="text-[10px] h-5 px-2 bg-emerald-50/50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400">
                                {call.callStatus}
                              </Badge>
                            )}
                            {call.actor && <span className="text-[10px] text-muted-foreground">Logged by {call.actor}</span>}
                          </div>

                          {call.recordingUrl && (
                            <div className="mt-3 p-2 bg-muted/30 rounded-lg">
                              <CallRecordingPlayer 
                                recordingUrl={call.recordingUrl} 
                                duration={getBestDurationSeconds(call)}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className={EMPTY_STATE}>
                  <Phone className="mx-auto h-8 w-8 mb-2 opacity-20" />
                  <p>No WhatsApp call history recorded.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="calls" className="space-y-4">
              {calls && calls.length > 0 ? calls.map((call: any) => (
                <Card key={call.id} className={ITEM_CARD}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-2 rounded-full ${call.direction === 'inbound' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                        <Phone className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                              {call.direction === 'inbound' ? 'Incoming' : 'Outgoing'}
                            </span>
                            <span className="font-semibold text-sm">{call.subject}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{formatIST(call.date, "MMM d, h:mm a")}</span>
                        </div>
                        
                        {call.description && <p className="text-sm text-muted-foreground mb-3">{call.description}</p>}
                        
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          {getBestDurationSeconds(call) > 0 && (
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {formatDuration(getBestDurationSeconds(call))}
                            </span>
                          )}
                          {call.callStatus && (
                            <Badge variant="outline" className="text-[10px] h-5 px-2 bg-muted/50">
                              {call.callStatus}
                            </Badge>
                          )}
                        </div>

                        {call.recordingUrl && (
                          <div className="mt-3 p-2 bg-muted/30 rounded-lg">
                            <CallRecordingPlayer 
                              recordingUrl={call.recordingUrl} 
                              duration={getBestDurationSeconds(call)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <div className={EMPTY_STATE}>
                  <Phone className="mx-auto h-8 w-8 mb-2 opacity-20" />
                  <p>No call history recorded.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              {id && <LeadTimeline leadId={id} />}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {
        lead && (
          <>
            <CreateFollowUpDialog
              open={followUpDialogOpen}
              onOpenChange={(open) => {
                setFollowUpDialogOpen(open)
                if (!open) setAiSuggestion(null)
              }}
              leadId={lead.id}
              aiSuggestion={aiSuggestion}
              onRegenerateAi={handleSuggestNextStep}
              isRegeneratingAi={isAiThinking}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ['lead', id] })
                queryClient.invalidateQueries({ queryKey: ['follow-ups'] })
                queryClient.invalidateQueries({ queryKey: ['tasks'] })
              }}
            />
            <ConvertLeadDialog
              open={isConvertOpen}
              onOpenChange={setIsConvertOpen}
              lead={lead}
            />
            <LogCallDialog
              open={isLogCallOpen}
              onOpenChange={setIsLogCallOpen}
              leadId={lead.id}
              leadName={`${lead.firstName} ${lead.lastName || ''}`}
              leadPhone={lead.phone}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ['calls', id] })
                queryClient.invalidateQueries({ queryKey: ['lead', id] })
              }}
            />
            <CreateTaskDialog
              open={isCreateTaskOpen}
              onOpenChange={setIsCreateTaskOpen}
              leadId={lead.id}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ['tasks', id] })
              }}
            />
            <LogNoteDialog
              open={isLogNoteOpen}
              onOpenChange={setIsLogNoteOpen}
              leadId={lead.id}
              initialContent={noteInitialContent}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ['interactions', id] })
              }}
            />
            <ScheduleMeetingDialog
              open={isScheduleMeetingOpen}
              onOpenChange={setIsScheduleMeetingOpen}
              leadId={lead.id}
              leadName={`${lead.firstName} ${lead.lastName || ''}`}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ['lead', id] })
                toast.success('Meeting added to calendar!')
              }}
            />
          </>
        )
      }

      {lead && <EditLeadDialog open={isEditOpen} onOpenChange={setIsEditOpen} lead={lead} />}
      {lead && <ConvertLeadDialog open={isConvertOpen} onOpenChange={setIsConvertOpen} lead={lead} />}
      {lead && <AssignLeadDialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen} lead={lead} />}
      <EmailComposeDialog
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
        leadId={lead.id}
        leadEmail={lead.email}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['lead-timeline', lead.id] })
        }}
      />
      {
        lead && (
          <>
            <QuickConvertWonDialog
              open={isQuickWonOpen}
              onOpenChange={setIsQuickWonOpen}
              lead={lead}
            />
            <QuickConvertLostDialog
              open={isQuickLostOpen}
              onOpenChange={setIsQuickLostOpen}
              lead={lead}
            />
            <AddProductToLeadDialog
              open={productDialogOpen}
              onOpenChange={setProductDialogOpen}
              leadId={lead.id}
              currentProducts={lead.products}
              onSuccess={() => queryClient.invalidateQueries({ queryKey: ['lead', id] })}
            />
          </>
        )
      }

    </div >
  )
}
