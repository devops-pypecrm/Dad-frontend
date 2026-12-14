
import { useState, useEffect, useMemo } from "react"
import { cn, isAdmin, getUserInfo } from "@/lib/utils"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm, useFieldArray, type Control, type UseFormWatch } from "react-hook-form"
import { Loader2, Plus, Trash2, Search, ChevronDown, Check } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createAssignmentRule, updateAssignmentRule, type CreateAssignmentRuleData, type AssignmentRule } from "@/services/assignmentRuleService"
import { useQuery } from "@tanstack/react-query"
import { getUsers, getBranches } from "@/services/settingsService"
import { getLeadForms } from "@/services/adService"
import { CampaignFormPicker } from "./CampaignFormPicker"

type RuleUser = { id: string; firstName: string; lastName: string; branchId?: string; isActive?: boolean; dailyLeadQuota?: number }

function userInitials(u: RuleUser) {
  return `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase()
}

interface AssignmentRuleDialogProps {
  children?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  rule?: AssignmentRule
  /** Pre-fill a NEW rule (e.g. "leads from this form") */
  preset?: { name?: string; priority?: number; criteria?: { field: string; operator: string; value: string }[] }
}

export function AssignmentRuleDialog({ children, open, onOpenChange, rule, preset }: AssignmentRuleDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = open !== undefined

  const finalOpen = isControlled ? open : internalOpen
  const finalOnOpenChange = isControlled ? onOpenChange : setInternalOpen

  const queryClient = useQueryClient()

  const user = getUserInfo();
  const userRole = user?.role?.name || user?.role; // Handle object or string
  const userBranchId = user?.branchId;
  const isAdminUser = isAdmin(user);

  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers
  })

  const { data: branchesData } = useQuery({
    queryKey: ['branches-for-rules'],
    queryFn: async () => {
      if (isAdminUser) {
        return getBranches();
      }
      // Branch managers: fetch managed branches
      const res = await (await import('@/services/api')).api.get('/users/my-team');
      return { branches: res.data?.managedBranches || [] };
    }
  })

  const branches = Array.isArray(branchesData) ? branchesData : branchesData?.branches || [];
  const showBranchSelector = branches.length > 0;

  const form = useForm<CreateAssignmentRuleData>({
    defaultValues: {
      name: "",
      description: "",
      entity: "Lead",
      distributionType: "specific_user",
      criteria: [],
      assignTo: { type: 'user', value: '', users: [] },
      priority: 1,
      isActive: true,
      enableRotation: false,
      timeLimitMinutes: 60,
      rotationType: 'random',
      rotationPool: [],
      branchId: userBranchId || ""
    }
  })

  const selectedBranchId = form.watch('branchId');
  
  const users = (usersData?.users || []).filter((u: { id: string; firstName: string; lastName: string; branchId?: string; isActive?: boolean }) => {
    if (!u || typeof u !== 'object') return false;
    if (u.isActive === false) return false;
    if (selectedBranchId && selectedBranchId !== 'all_branches_placeholder' && selectedBranchId !== '') {
      return u.branchId === selectedBranchId;
    }
    return true;
  });

  useEffect(() => {
    if (rule) {
      form.reset({
        name: rule.name,
        description: rule.description,
        entity: rule.entity,
        distributionType: rule.distributionType,
        criteria: Array.isArray(rule.criteria) ? rule.criteria : [],
        assignTo: rule.assignTo,
        priority: rule.priority,
        isActive: rule.isActive,
        enableRotation: rule.enableRotation || false,
        timeLimitMinutes: rule.timeLimitMinutes || 60,
        rotationType: rule.rotationType || 'random',
        rotationPool: rule.rotationPool || [],
        branchId: rule.branchId || userBranchId || ""
      })
    } else {
      form.reset({
        name: preset?.name || "",
        description: "",
        entity: "Lead",
        distributionType: "specific_user",
        criteria: (preset?.criteria || []) as CreateAssignmentRuleData['criteria'],
        assignTo: { type: 'user', value: '', users: [] },
        priority: preset?.priority ?? 1,
        isActive: true,
        enableRotation: false,
        timeLimitMinutes: 60,
        rotationType: 'random',
        rotationPool: [],
        branchId: userBranchId || ""
      })
    }
  }, [rule, finalOpen, form, userBranchId, preset])

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "criteria"
  })

  // The campaign/form picker adds or removes one condition. Forms and campaign names are separate fields
  // (which would have to match together), so choosing one kind clears the other.
  const togglePick = (field: 'sourceDetails.metaFormId' | 'sourceDetails.campaignName', value: string) => {
    const cur = form.getValues('criteria') || []
    const has = cur.some((c) => c.field === field && String(c.value) === value)
    const other = field === 'sourceDetails.metaFormId' ? 'sourceDetails.campaignName' : 'sourceDetails.metaFormId'
    const next = has
      ? cur.filter((c) => !(c.field === field && String(c.value) === value))
      : [...cur.filter((c) => c.field !== other), { field, operator: 'equals', value }]
    form.setValue('criteria', next as CreateAssignmentRuleData['criteria'], { shouldDirty: true })
  }

  const mutation = useMutation({
    mutationFn: (values: CreateAssignmentRuleData) => {
      // If branchId is empty string or placeholder, make it null for a global rule
      const payload = { ...values };
      if (payload.branchId === "" || payload.branchId === "all_branches_placeholder") {
        payload.branchId = null as any;
      }

      if (rule) {
        return updateAssignmentRule(rule.id, payload)
      }
      return createAssignmentRule(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignment-rules"] })
      toast.success(rule ? "Rule updated successfully" : "Rule created successfully")
      finalOnOpenChange?.(false)
      form.reset()
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || `Failed to ${rule ? 'update' : 'create'} rule`)
    },
  })

  function onSubmit(values: CreateAssignmentRuleData) {
    // Strip empty condition rows so leaving a condition value blank treats
    // the rule as unconditional ("match all leads") instead of `field === ""`.
    const cleanedCriteria = (values.criteria || []).filter(
      (c) => c && c.field && c.value !== undefined && c.value !== null && String(c.value).trim() !== ""
    )

    // A rule with no conditions matches EVERY lead and, if it ranks first, silently takes
    // leads meant for other campaigns/branches. Make that a deliberate choice.
    if (cleanedCriteria.length === 0 && values.entity === 'Lead') {
      const ok = window.confirm(
        "This rule has no conditions, so it will take EVERY new lead (from all campaigns, forms and branches) and can override your other rules.\n\nPress Cancel to go back and pick a campaign or form. Press OK only if you really want a catch-all rule."
      )
      if (!ok) return
    }

    if (values.distributionType === 'campaign_users' && (!values.assignTo?.users || values.assignTo.users.length === 0)) {
      toast.error("Please select at least one user for round-robin distribution")
      return
    }

    // Auto-rotation is temporarily disabled platform-wide (caused a
    // notification-spam incident) - force it off on every save regardless
    // of whatever the form's internal state holds, since the checkbox
    // above is now non-interactive but a rule loaded from an existing
    // record could still carry a stale `true`.
    mutation.mutate({ ...values, criteria: cleanedCriteria, enableRotation: false })
  }

  return (
    <Dialog open={finalOpen} onOpenChange={finalOnOpenChange}>
      {children && (
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{rule ? 'Edit Assignment Rule' : 'Create Assignment Rule'}</DialogTitle>
          <DialogDescription>
            Define criteria to automatically assign leads.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <FormField
              control={form.control}
              name="name"
              rules={{ required: "Name is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rule Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. US Leads" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <FormLabel>Criteria</FormLabel>
                <div className="flex items-center gap-2">
                  <CampaignFormPicker
                    selectedFormIds={(form.watch('criteria') || []).filter((c) => c.field === 'sourceDetails.metaFormId').map((c) => String(c.value))}
                    selectedNames={(form.watch('criteria') || []).filter((c) => c.field === 'sourceDetails.campaignName').map((c) => String(c.value))}
                    onToggleForm={(id) => togglePick('sourceDetails.metaFormId', id)}
                    onToggleName={(n) => togglePick('sourceDetails.campaignName', n)}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ field: "source", operator: "equals", value: "" })}>
                    <Plus className="h-3 w-3 mr-1" /> Add Condition
                  </Button>
                </div>
              </div>
              <div className="space-y-2 max-h-[200px] overflow-y-auto p-1">
                {fields.length === 0 ? (
                  <p className="text-xs text-muted-foreground rounded-md border border-dashed px-3 py-2">
                    No conditions added — all incoming leads will be routed to the selected user(s).
                  </p>
                ) : (
                  fields.map((field, index) => (
                    <CriteriaRow
                      key={field.id}
                      index={index}
                      control={form.control}
                      remove={remove}
                      watch={form.watch}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {showBranchSelector && (
                <FormField
                  control={form.control}
                  name="branchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Branch (Filter Users)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="All Branches" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all_branches_placeholder">All Branches</SelectItem>
                          {branches.map((b: { id: string, name: string }) => (
                            <SelectItem key={b.id} value={b.id}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={form.control}
                name="distributionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Distribution Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="specific_user">Specific User</SelectItem>
                        <SelectItem value="campaign_users">Round Robin (Select Users)</SelectItem>
                        <SelectItem value="round_robin_role">Round Robin by Role</SelectItem>
                        <SelectItem value="top_performer">Top Performer</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {form.watch('distributionType') === 'specific_user' && (
                <FormField
                  control={form.control}
                  name="assignTo.value"
                  rules={{ required: "User is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select User</FormLabel>
                      <FormControl>
                        <SingleUserCombobox users={users} value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="space-y-4 border-t pt-4 mt-4">
              <h3 className="font-medium">Lead Rotation Policy (SLA)</h3>
              <FormField
                control={form.control}
                name="enableRotation"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={false}
                        disabled
                        className="mt-1 cursor-not-allowed opacity-60"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-muted-foreground">Enable Auto-Rotation (temporarily disabled)</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Automatically re-assign leads if not acted upon within a time limit.
                        This is temporarily turned off platform-wide while a notification-spam
                        issue is fixed — it cannot be re-enabled here for now.
                      </p>
                    </div>
                  </FormItem>
                )}
              />

              {form.watch('enableRotation') && (
                <div className="grid grid-cols-2 gap-4 pl-6">
                  <FormField
                    control={form.control}
                    name="timeLimitMinutes"
                    rules={{ required: "Time limit is required if rotation is enabled" }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time Limit (Minutes)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rotationType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rotation Logic</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select logic" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="random">Random User</SelectItem>
                            <SelectItem value="manager">Previous Owner's Manager</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>

            {form.watch('distributionType') === 'campaign_users' && (
              <div className="space-y-2">
                <FormLabel>Select Users for Round Robin Distribution</FormLabel>
                <MultiUserSelect
                  users={users}
                  value={form.watch('assignTo.users') || []}
                  onChange={(ids) => form.setValue('assignTo.users', ids)}
                />
                <p className="text-xs text-muted-foreground">Leads will be distributed round-robin among selected users</p>
              </div>
            )}

            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {rule ? 'Update Rule' : 'Create Rule'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog >
  )
}

function CriteriaRow({ index, control, remove, watch }: { index: number; control: Control<CreateAssignmentRuleData>; remove: (index: number) => void; watch: UseFormWatch<CreateAssignmentRuleData> }) {
  const fieldType = watch(`criteria.${index}.field`);
  const { data: leadForms = [] } = useQuery({ queryKey: ['lead-forms'], queryFn: getLeadForms, enabled: fieldType === 'sourceDetails.metaFormId', staleTime: 60000 });

  return (
    <div className="flex gap-2 items-start">
      <FormField
        control={control}
        name={`criteria.${index}.field`}
        render={({ field }) => (
          <FormItem className="flex-1">
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Field" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="source">Source</SelectItem>
                <SelectItem value="sourceDetails.campaignName">Campaign Name</SelectItem>
                <SelectItem value="sourceDetails.metaFormId">Lead Form</SelectItem>
                <SelectItem value="address.country">Country</SelectItem>
                <SelectItem value="address.state">State</SelectItem>
                <SelectItem value="industry">Industry</SelectItem>
                <SelectItem value="leadScore">Lead Score</SelectItem>
              </SelectContent>
            </Select>
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`criteria.${index}.operator`}
        render={({ field }) => (
          <FormItem className="w-[120px]">
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Operator" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="equals">Equals</SelectItem>
                <SelectItem value="contains">Contains</SelectItem>
                <SelectItem value="gt">Greater Than</SelectItem>
                <SelectItem value="lt">Less Than</SelectItem>
              </SelectContent>
            </Select>
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`criteria.${index}.value`}
        render={({ field }) => (
          <FormItem className="flex-1">
            {fieldType === 'sourceDetails.metaFormId' ? (
              <Select onValueChange={field.onChange} value={String(field.value || '')}>
                <FormControl>
                  <SelectTrigger><SelectValue placeholder="Choose a lead form" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  {field.value && !leadForms.some((f) => f.id === String(field.value)) && <SelectItem value={String(field.value)}>Form {String(field.value)}</SelectItem>}
                  {leadForms.map((f) => <SelectItem key={f.id} value={f.id}>{f.name} ({f.leadCount} leads)</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <FormControl>
                <Input
                  placeholder={fieldType === 'sourceDetails.campaignName' ? "e.g. Summer Sale 2024" : "Value"}
                  {...field}
                />
              </FormControl>
            )}
          </FormItem>
        )}
      />
      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

function SingleUserCombobox({ users, value, onChange }: { users: RuleUser[]; value?: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  const selectedUser = users.find((u) => u.id === value)
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => `${u.firstName} ${u.lastName || ''}`.toLowerCase().includes(q))
  }, [users, search])

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSearch("") }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs hover:bg-muted/40 transition-colors"
        >
          {selectedUser ? (
            <span className="flex items-center gap-2 truncate">
              <span className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                {userInitials(selectedUser)}
              </span>
              <span className="truncate">{selectedUser.firstName} {selectedUser.lastName}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">Select user</span>
          )}
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 rounded-xl shadow-2xl border-border/50" align="start">
        <div className="p-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="pl-8 h-8 text-sm"
            />
          </div>
        </div>
        <div className="max-h-60 overflow-y-auto p-1">
          {filteredUsers.length === 0 ? (
            <p className="px-2 py-4 text-xs text-muted-foreground text-center">No users found.</p>
          ) : (
            filteredUsers.map((user) => {
              const checked = user.id === value
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => { onChange(user.id); setOpen(false) }}
                  className={cn(
                    "w-full flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted/60 text-left",
                    checked && "bg-muted"
                  )}
                >
                  <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                    {userInitials(user)}
                  </span>
                  <span className="truncate flex-1">{user.firstName} {user.lastName || ''}</span>
                  {checked && <Check className="h-4 w-4 text-primary shrink-0" />}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function MultiUserSelect({ users, value, onChange }: { users: RuleUser[]; value: string[]; onChange: (ids: string[]) => void }) {
  const [search, setSearch] = useState("")

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => `${u.firstName} ${u.lastName || ''}`.toLowerCase().includes(q))
  }, [users, search])

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
      <div className="p-2 border-b border-border/60 bg-muted/30">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users..."
            className="pl-8 h-8 text-sm bg-background"
          />
        </div>
      </div>
      <div className="max-h-[180px] overflow-y-auto p-1.5 space-y-0.5">
        {filteredUsers.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground text-center">No users found.</p>
        ) : (
          filteredUsers.map((user) => {
            const checked = value.includes(user.id)
            return (
              <label
                key={user.id}
                className={cn(
                  "flex items-center gap-2 cursor-pointer hover:bg-muted/60 p-1.5 rounded-lg transition-colors",
                  checked && "bg-primary/5"
                )}
              >
                <Checkbox checked={checked} onCheckedChange={() => toggle(user.id)} />
                <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                  {userInitials(user)}
                </span>
                <span className="text-sm truncate flex-1">{user.firstName} {user.lastName || ''}</span>
                {user.dailyLeadQuota && (
                  <span className="text-xs text-muted-foreground shrink-0">({user.dailyLeadQuota}/day)</span>
                )}
              </label>
            )
          })
        )}
      </div>
      {value.length > 0 && (
        <div className="px-3 py-1.5 border-t border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
          {value.length} user{value.length === 1 ? '' : 's'} selected
        </div>
      )}
    </div>
  )
}
