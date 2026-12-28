import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { NovaChat } from "./NovaChat";

// Shared by Business HQ and the floating assistant. Conversations stay in Cloud,
// scoped to the authenticated owner and selected business, never browser storage.
export function AtlasConversation({ projectId, draftInput, onDraftConsumed, composerExtra, onAssistantFinish, externalInput, onExternalInputConsumed }: {
  projectId?: string | null;
  draftInput?: string;
  onDraftConsumed?: () => void;
  composerExtra?: React.ReactNode;
  onAssistantFinish?: (text?: string) => void;
  externalInput?: string;
  onExternalInputConsumed?: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["atlas-conversation", user?.id, projectId ?? null];
  const conversation = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      let query = supabase.from("nova_conversations").select("id")
        .eq("user_id", user!.id).eq("kind", "coach");
      query = projectId ? query.eq("project_id", projectId) : query.is("project_id", null);
      const { data, error } = await query.order("created_at", { ascending: false }).order("id").limit(1).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const messages = await supabase.from("nova_messages").select("message_id, role, parts, metadata, sequence_no")
        .eq("conversation_id", data.id).eq("user_id", user!.id).is("summarized_at", null)
        .order("sequence_no", { ascending: false }).order("message_id").limit(200);
      if (messages.error) throw messages.error;
      return { id: data.id, messages: messages.data.reverse().map((m) => ({
        id: m.message_id, role: m.role as UIMessage["role"],
        parts: (Array.isArray(m.parts) ? m.parts : []) as UIMessage["parts"],
        metadata: (m.metadata ?? {}) as UIMessage["metadata"],
      })) };
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("nova_conversations").insert({
        user_id: user!.id, project_id: projectId ?? null, kind: "coach", title: "Ask Atlas",
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  if (conversation.isError) return <div className="p-6 space-y-3 text-sm"><p>Could not load your conversation.</p><Button variant="outline" onClick={() => conversation.refetch()}>Retry conversation</Button></div>;
  if (conversation.isPending) return <div className="p-6 text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Loading Atlas…</div>;
  if (!conversation.data) return <div className="p-6 space-y-4 text-sm">
    <p className="font-medium">Your vision. One conversation. A clear next step.</p>
    <p className="text-muted-foreground">Atlas can discuss your goals, read your saved business context and help plan your next move. Generation, publishing and payments still use their separate controls.</p>
    {draftInput && <p className="rounded-lg border p-3">{draftInput}</p>}
    <Button onClick={() => create.mutate()} disabled={create.isPending}>{create.isPending ? "Starting…" : "Start conversation"}</Button>
    {create.isError && <p className="text-destructive">Could not start the conversation. Try again.</p>}
  </div>;
  return <NovaChat key={conversation.data.id} conversationId={conversation.data.id} projectId={projectId}
    initialMessages={conversation.data.messages} draftInput={draftInput} onDraftConsumed={onDraftConsumed}
    composerExtra={composerExtra} onAssistantFinish={onAssistantFinish}
    externalInput={externalInput} onExternalInputConsumed={onExternalInputConsumed} />;
}