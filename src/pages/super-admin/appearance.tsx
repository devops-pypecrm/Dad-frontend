import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, PartyPopper, Snowflake } from "lucide-react";
import { api } from "@/services/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { SidebarScene } from "@/components/christmas/ChristmasArt";

/** Super admin: platform-wide seasonal theme switch. Applies to every organisation and the login page. */
export default function AppearanceSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["theme-flags"],
    queryFn: async () => (await api.get("/theme")).data as { christmas: boolean },
  });

  const mutation = useMutation({
    mutationFn: async (christmas: boolean) => (await api.put("/super-admin/theme", { christmas })).data as { christmas: boolean },
    onSuccess: (res) => {
      queryClient.setQueryData(["theme-flags"], res);
      toast.success(res.christmas ? "Christmas theme is live for everyone" : "Christmas theme turned off");
    },
    onError: () => toast.error("Could not update the theme"),
  });

  if (isLoading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  const on = data?.christmas === true;

  return (
    <div className="p-4 sm:p-8 space-y-8 bg-background min-h-screen text-foreground">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Appearance</h1>
        <p className="text-muted-foreground mt-1">Seasonal themes for the whole platform.</p>
      </div>

      <Card className="max-w-3xl bg-card border-border overflow-hidden">
        <CardHeader>
          <div className="flex items-start justify-between gap-6">
            <div>
              <CardTitle className="flex items-center gap-2"><PartyPopper className="h-5 w-5 text-red-500" /> Christmas theme</CardTitle>
              <CardDescription className="mt-1.5">
                Switches every organisation to a festive look: a floating forest-green sidebar with a winter scene, a Santa hat on the logo,
                twinkling lights, light snowfall and green and red accents in both light and dark mode. Turn it off any time to go back to normal.
              </CardDescription>
            </div>
            <Switch checked={on} disabled={mutation.isPending} onCheckedChange={(v) => mutation.mutate(v)} aria-label="Enable Christmas theme" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl overflow-hidden border border-border" style={{ background: "linear-gradient(180deg, #0a2f23, #06190f)" }}>
            <div className="flex items-center gap-2 px-4 pt-4 text-xs text-emerald-300/80"><Snowflake className="h-3.5 w-3.5" /> Sidebar preview</div>
            <SidebarScene className="block w-full h-28" />
          </div>
          <p className="text-xs text-muted-foreground mt-3">Status: <b>{on ? "Enabled for all users" : "Disabled"}</b>. Users see the change within a few minutes, or on their next page load.</p>
        </CardContent>
      </Card>
    </div>
  );
}
