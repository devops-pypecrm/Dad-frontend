import { Link, Outlet } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeatureEnabled } from "@/hooks/useWhatsAppEnabled";

/** Wraps every /bonvoice/* route: organisations without the feature see an explanation instead. */
export function BonvoiceFeatureRoute() {
  const enabled = useFeatureEnabled("bonvoice");
  if (enabled) return <Outlet />;
  return (
    <div className="mx-auto mt-10 max-w-lg rounded-[10px] border bg-white p-10 text-center font-poppins">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-muted"><Lock className="h-7 w-7" /></div>
      <h1 className="text-xl font-medium">Bonvoice is not enabled</h1>
      <p className="mt-2 text-sm text-muted-foreground">The Bonvoice module is switched on per organisation. Ask Pype CRM support to enable it for your account.</p>
      <Button asChild variant="outline" className="mt-6 rounded-[10px]"><Link to="/dashboard">Back to dashboard</Link></Button>
    </div>
  );
}
