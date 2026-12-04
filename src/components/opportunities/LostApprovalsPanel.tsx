import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, X, AlertCircle } from "lucide-react"
import { api } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

export function LostApprovalsPanel() {
  const queryClient = useQueryClient()
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")

  const { data } = useQuery({
    queryKey: ["lost-approvals"],
    queryFn: async () => {
      const res = await api.get("/opportunities/lost-approvals")
      return (res.data?.opportunities || []) as any[]
    },
    refetchInterval: 60000,
  })

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/opportunities/${id}/approve-lost`),
    onSuccess: () => {
      toast.success("Closed Lost approved")
      queryClient.invalidateQueries({ queryKey: ["lost-approvals"] })
      queryClient.invalidateQueries({ queryKey: ["opportunities"] })
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to approve"),
  })

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      api.post(`/opportunities/${id}/reject-lost`, { reason }),
    onSuccess: () => {
      toast.success("Closed Lost rejected — moved back to previous stage")
      setRejectId(null)
      setRejectReason("")
      queryClient.invalidateQueries({ queryKey: ["lost-approvals"] })
      queryClient.invalidateQueries({ queryKey: ["opportunities"] })
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to reject"),
  })

  if (!data || data.length === 0) return null

  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          Pending Closed Lost Approvals ({data.length})
        </div>
      </div>
      <div className="space-y-2">
        {data.map((opp: any) => (
          <div key={opp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white border border-amber-100 p-3 text-sm">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-900">{opp.name}</span>
                <Badge variant="outline" className="text-[11px] bg-amber-50 text-amber-800 border-amber-200">
                  Pending Approval
                </Badge>
                {opp.account?.name && <span className="text-xs text-slate-500">· {opp.account.name}</span>}
              </div>
              <div className="text-xs text-slate-600">
                Requested by{" "}
                <b>
                  {opp.lostRequestedBy
                    ? `${opp.lostRequestedBy.firstName || ""} ${opp.lostRequestedBy.lastName || ""}`.trim()
                    : "Team member"}
                </b>
                {opp.lostReason ? ` — "${opp.lostReason}"` : ""}
              </div>
            </div>
            {rejectId === opp.id ? (
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Rejection reason (optional)"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="h-8 w-52 text-xs"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-8 text-xs"
                  disabled={rejectMutation.isPending}
                  onClick={() => rejectMutation.mutate({ id: opp.id, reason: rejectReason })}
                >
                  Confirm Reject
                </Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setRejectId(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                  disabled={approveMutation.isPending}
                  onClick={() => approveMutation.mutate(opp.id)}
                >
                  <Check className="h-3.5 w-3.5 mr-1" />Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-red-600 border-red-200 hover:bg-red-50 text-xs"
                  onClick={() => { setRejectId(opp.id); setRejectReason(""); }}
                >
                  <X className="h-3.5 w-3.5 mr-1" />Reject
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
