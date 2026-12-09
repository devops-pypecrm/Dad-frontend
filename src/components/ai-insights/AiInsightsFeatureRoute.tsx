import { Link, Outlet } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeatureEnabled } from "@/hooks/useWhatsAppEnabled";
import { getUserInfo, isAdmin } from "@/lib/utils";

/** Wraps every /ai-insights/* route: only admins of organisations with the feature switched on get in. */
export function AiInsightsFeatureRoute() {
  const enabled = useFeatureEnabled("ai_insights");
  const admin = isAdmin(getUserInfo());
  if (enabled && admin) return <Outlet />;
  return (
    <div className="mx-auto mt-10 max-w-lg rounded-[10px] border bg-white p-10 text-center font-poppins">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-muted"><Lock className="h-7 w-7" /></div>
      <h1 className="text-xl font-medium">{enabled ? "Admins only" : "AI Insights is not enabled"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {enabled ? "AI Insights is available to organisation admins." : "AI Insights is switched on per organisation. Ask Pype CRM support to enable it for your account."}
      </p>
      <Button asChild variant="outline" className="mt-6 rounded-[10px]"><Link to="/dashboard">Back to dashboard</Link></Button>
    </div>
  );
}
