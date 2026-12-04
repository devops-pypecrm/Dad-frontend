import type { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatIST } from "@/lib/dateUtils"
import { getAssetUrl } from "@/lib/utils"
import { OpportunityActions } from "./OpportunityActions"
import type { Opportunity } from "@/services/opportunityService"

export const createOpportunityColumns = (formatCurrency: (amount: number) => string): ColumnDef<Opportunity>[] => [
  {
    accessorKey: "name",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const id = row.original.id
      return (
        <div onClick={() => window.location.href = `/opportunities/${id}`} className="font-medium cursor-pointer hover:underline text-blue-600">
          {row.getValue("name")}
        </div>
      )
    }
  },
  {
    accessorKey: "amount",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Value
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return <div className="font-medium">{formatCurrency(amount)}</div>
    }
  },
  {
    accessorKey: "stage",
    header: "Stage",
    cell: ({ row }) => {
      const stage = row.getValue("stage") as string
      const opportunity = row.original
      let variant: "default" | "secondary" | "destructive" | "outline" = "secondary"
      const isExpected = ['prospecting', 'qualification', 'proposal', 'negotiation'].includes(stage)

      switch (stage) {
        case 'closed_won': variant = "default"; break;
        case 'closed_lost': variant = "destructive"; break;
        default: 
          if (isExpected) variant = "outline";
          else variant = "secondary";
      }

      let label = isExpected ? 'Expected' : stage.replace('_', ' ')
      
      if (stage === 'closed_won') {
        if (opportunity.paymentStatus === 'paid') {
          label += ' (Paid)'
        } else if (opportunity.paymentStatus === 'partial') {
          label += opportunity.emiSchedule ? ' (EMI)' : ' (Partial)'
        }
      }

      if (stage === 'closed_lost' && (opportunity as any).lostApprovalStatus === 'pending') {
        label = 'Pending to close as lost'
        variant = "secondary"
      }

      return (
        <div className="flex items-center gap-1.5">
          <Badge variant={variant} className={`capitalize ${(opportunity as any).lostApprovalStatus === 'pending' ? 'bg-amber-100 text-amber-800 border-amber-300' : ''}`}>{label}</Badge>
          {stage === 'closed_lost' && opportunity.lostReason && (
            <span title={opportunity.lostReason}>
              <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" aria-label="Lost reason" />
            </span>
          )}
        </div>
      )
    }
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => {
      const type = row.original.type
      if (!type) return <span className="text-muted-foreground">-</span>
      return (
        <Badge variant="outline" className="text-xs">
          {type === 'UPSALE' ? 'Upsale' : 'New Business'}
        </Badge>
      )
    }
  },
  {
    accessorKey: "probability",
    header: "Prob.",
    cell: ({ row }) => {
      const prob = row.getValue("probability") as number
      return <div>{prob}%</div>
    }
  },
  {
    accessorKey: "account",
    header: "Account",
    cell: ({ row }) => {
      const account = row.original.account
      return account ? <span className="font-medium">{account.name}</span> : <span className="text-muted-foreground">-</span>
    }
  },
  {
    accessorKey: "owner",
    header: "Owner",
    cell: ({ row }) => {
      const owner = row.original.owner
      if (!owner) return <span className="text-muted-foreground">-</span>
      return (
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage
              src={getAssetUrl(owner.profileImage)}
              onError={(e) => { e.currentTarget.style.display = "none" }}
            />
            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
              {owner.firstName?.[0]}{owner.lastName?.[0] || ""}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm">{owner.firstName} {owner.lastName}</span>
        </div>
      )
    }
  },
  {
    accessorKey: "branch.name",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Branch
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const branch = row.original.branch
      return branch ? <span className="font-medium">{branch.name}</span> : <span className="text-muted-foreground">-</span>
    }
  },
  {
    accessorKey: "leadSource",
    header: "Source",
    cell: ({ row }) => {
      const source = row.original.leadSource
      return source ? (
        <Badge variant="outline" className="capitalize bg-primary/10 text-primary border-primary/20">
          {source.replace(/_/g, ' ')}
        </Badge>
      ) : <span className="text-muted-foreground">-</span>
    }
  },
  {
    accessorKey: "closeDate",
    header: "Close Date",
    cell: ({ row }) => {
      const date = row.getValue("closeDate")
      return date ? <div>{formatIST(date as string, "MMM d, yyyy")}</div> : <div>-</div>
    }
  },
  {
    accessorKey: "leadStatus",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-transparent p-0"
        >
          Lead Status
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const opp = row.original
      const statusValue = opp.leadStatus || opp.lead?.status
      return statusValue ? (
        <Badge variant="outline" className="capitalize bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-medium">
          {statusValue.replace(/_/g, ' ')}
        </Badge>
      ) : <span className="text-muted-foreground">-</span>
    }
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const opportunity = row.original
      return <OpportunityActions opportunity={opportunity} />
    },
  },
]
