import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneOutgoing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/apiError";
import { getBonvoiceStatus, startBonvoiceCall } from "@/services/bonvoiceService";

/**
 * "Call via Bonvoice": Bonvoice rings the user's own phone first, then connects the customer.
 * Renders nothing unless the organisation has a working Bonvoice connection.
 */
export function BonvoiceCallButton({ leadId, contactId, phone }: { leadId?: string; contactId?: string; phone?: string | null }) {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ["bonvoice-status"], queryFn: getBonvoiceStatus, staleTime: 5 * 60 * 1000, retry: false });
  const call = useMutation({
    mutationFn: () => startBonvoiceCall({ leadId, contactId, phone: phone || undefined }),
    onSuccess: (r) => {
      toast.success(r.message);
      const refresh = () => {
        qc.invalidateQueries({ queryKey: ["interactions", leadId] });
        qc.invalidateQueries({ queryKey: ["lead-timeline", leadId] });
      };
      refresh();
      setTimeout(refresh, 60_000);
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not start the Bonvoice call")),
  });

  if (!status.data?.enabled || !phone) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-6 w-6 p-0 rounded-full text-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/10"
      onClick={() => call.mutate()}
      disabled={call.isPending}
      title="Call via Bonvoice"
    >
      <PhoneOutgoing className="h-3 w-3" />
    </Button>
  );
}
