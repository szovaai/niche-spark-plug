import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Check, Copy, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AGENT_CLIENTS, AGENT_TOOLS, isAccessActive } from "@/lib/agentAccess";

const ENDPOINT = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/mcp`;
const EXPIRY_DAYS: Record<string, number | null> = { "7": 7, "30": 30, never: null };

export default function AgentConnect() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [expiry, setExpiry] = useState<Record<string, string>>({});

  const businesses = useQuery({
    queryKey: ["agent-businesses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_projects")
        .select("id, project_name")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const access = useQuery({
    queryKey: ["agent-access", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agent_business_access")
        .select("project_id, access_level, credit_limit, expires_at")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });

  const activity = useQuery({
    queryKey: ["agent-activity", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("id, project_id, details, created_at")
        .eq("user_id", user!.id)
        .eq("action", "agent.tool_call")
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["agent-access", user?.id] });

  const allow = useMutation({
    mutationFn: async (projectId: string) => {
      const days = EXPIRY_DAYS[expiry[projectId] ?? "30"];
      const expires_at = days ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
      const { error } = await supabase
        .from("agent_business_access")
        .upsert({ project_id: projectId, user_id: user!.id, access_level: "read", credit_limit: 0, expires_at });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Agents can now read this business."); refresh(); },
    onError: () => toast.error("Could not turn on agent access. Try again."),
  });

  const revoke = useMutation({
    mutationFn: async (projectId: string) => {
      const { error } = await supabase.from("agent_business_access").delete().eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Agent access revoked."); refresh(); },
    onError: () => toast.error("Could not revoke access. Try again."),
  });

  const copyEndpoint = async () => {
    await navigator.clipboard.writeText(ENDPOINT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const now = new Date();
  const lastCall = activity.data?.[0];
  const nameOf = (id: string | null) => businesses.data?.find((b) => b.id === id)?.project_name ?? null;

  return (
    <DashboardLayout title="AI Agents">
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8">
        <header>
          <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold">Manage</p>
          <h1 className="text-3xl font-bold mt-1">Connect your AI agent</h1>
          <p className="text-muted-foreground mt-2">
            Bring your own AI agent and let it read the businesses you choose. Agents are read-only for now: they cannot
            create, change, publish or spend anything.
          </p>
        </header>

        <section className="space-y-3" aria-labelledby="connect-heading">
          <h2 id="connect-heading" className="text-lg font-semibold">1. Connect</h2>
          <Card>
            <CardContent className="p-5 space-y-4">
              <div>
                <p className="text-sm font-medium">Agent connection address (MCP)</p>
                <div className="mt-2 flex flex-col sm:flex-row gap-2">
                  <code className="flex-1 rounded-md border bg-muted px-3 py-2 text-xs break-all" data-testid="mcp-endpoint">{ENDPOINT}</code>
                  <Button variant="outline" size="sm" onClick={copyEndpoint} className="shrink-0">
                    {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                    {copied ? "Copied" : "Copy address"}
                  </Button>
                </div>
              </div>
              <ol className="text-sm text-muted-foreground list-decimal pl-5 space-y-1">
                <li>In your agent, add a custom connector or remote MCP server and paste the address above.</li>
                <li>Choose OAuth sign-in if asked. No API key or password is needed, and none should be pasted.</li>
                <li>Sign in to PDF Empire AI in the window that opens and approve the connection.</li>
                <li>Ask the agent to run <span className="font-mono text-xs">whoami</span>. The test appears under Agent activity below.</li>
              </ol>
              <div className="flex items-center gap-2 text-sm" data-testid="connection-status">
                <span className={`h-2 w-2 rounded-full ${lastCall ? "bg-primary" : "bg-muted-foreground/40"}`} />
                {activity.isError
                  ? "Could not load connection status."
                  : !activity.data
                    ? "Checking for agent activity…"
                    : lastCall
                    ? `Last agent call: ${new Date(lastCall.created_at).toLocaleString()}`
                    : "No agent has connected yet."}
              </div>
            </CardContent>
          </Card>
          <div className="grid sm:grid-cols-2 gap-2">
            {AGENT_CLIENTS.map((c) => (
              <Card key={c.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium flex items-center gap-2"><Bot className="h-4 w-4 text-primary" />{c.name}</span>
                    <Badge variant={c.compatibility === "verified" ? "default" : "outline"} className="shrink-0">
                      {c.compatibility === "verified" ? "Verified" : c.compatibility === "unavailable" ? "Not available" : "Not verified yet"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{c.note}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="permissions-heading">
          <h2 id="permissions-heading" className="text-lg font-semibold">2. Choose what agents can see</h2>
          <p className="text-sm text-muted-foreground">
            A business stays hidden from every agent until you turn access on here. Revoking takes effect on the agent's next request.
          </p>
          {businesses.isError || access.isError ? (
            <p className="text-sm text-destructive">Could not load your businesses. Refresh to try again.</p>
          ) : !businesses.data || !access.data ? (
            <p className="text-sm text-muted-foreground">Loading your businesses…</p>
          ) : businesses.data!.length === 0 ? (
            <Card><CardContent className="p-5 text-sm text-muted-foreground">You have no businesses yet. Start one from Business HQ, then come back to share it with an agent.</CardContent></Card>
          ) : (
            <div className="space-y-2">
              {businesses.data!.map((b) => {
                const row = access.data!.find((a) => a.project_id === b.id);
                const active = isAccessActive(row, now);
                return (
                  <Card key={b.id} data-testid={`business-${b.id}`}>
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{b.project_name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {active
                            ? `Read-only · ${row!.expires_at ? `expires ${new Date(row!.expires_at).toLocaleDateString()}` : "no expiry"} · agent credit limit 0`
                            : row ? "Access expired" : "Hidden from agents"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {active ? (
                          <>
                            <Badge>Read-only</Badge>
                            <Button variant="outline" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate(b.id)}>Revoke access</Button>
                          </>
                        ) : (
                          <>
                            <Select value={expiry[b.id] ?? "30"} onValueChange={(v) => setExpiry((e) => ({ ...e, [b.id]: v }))}>
                              <SelectTrigger className="w-32 h-9" aria-label="Access length"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="7">7 days</SelectItem>
                                <SelectItem value="30">30 days</SelectItem>
                                <SelectItem value="never">No expiry</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button size="sm" disabled={allow.isPending} onClick={() => allow.mutate(b.id)}>Allow read access</Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-3" aria-labelledby="tools-heading">
          <h2 id="tools-heading" className="text-lg font-semibold">Agent tools</h2>
          <Card>
            <CardContent className="p-0 divide-y">
              {AGENT_TOOLS.map((t) => (
                <div key={t.name} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground font-mono truncate">{t.name}{t.scope === "account" ? " · whole account" : ""}</p>
                  </div>
                  {t.status === "available" ? (
                    <Badge variant="outline" className="shrink-0"><ShieldCheck className="h-3 w-3 mr-1" />Read-only</Badge>
                  ) : (
                    <Badge variant="secondary" className="shrink-0"><Lock className="h-3 w-3 mr-1" />Locked</Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">
            Locked tools create drafts and use credits. They stay off until their permission and credit-protection tests pass.
            Legacy tools marked “whole account” read your toolkits and launch projects regardless of the business switches above.
          </p>
        </section>

        <section className="space-y-3" aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="text-lg font-semibold">Agent activity</h2>
          {activity.isError ? (
            <p className="text-sm text-destructive">Could not load agent activity.</p>
          ) : !activity.data ? (
            <p className="text-sm text-muted-foreground">Loading activity…</p>
          ) : activity.data.length === 0 ? (
            <Card><CardContent className="p-5 text-sm text-muted-foreground">Nothing yet. Agent requests will be listed here.</CardContent></Card>
          ) : (
            <Card>
              <CardContent className="p-0 divide-y">
                {activity.data!.map((a) => {
                  const d = (a.details ?? {}) as { tool?: string; ok?: boolean; client_id?: string | null };
                  return (
                    <div key={a.id} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-mono text-xs truncate">{d.tool ?? "unknown"}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {new Date(a.created_at).toLocaleString()}{nameOf(a.project_id) ? ` · ${nameOf(a.project_id)}` : ""}
                        </p>
                      </div>
                      <Badge variant={d.ok ? "outline" : "destructive"} className="shrink-0">{d.ok ? "Allowed" : "Refused"}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
