// Streaming Atlas coach chat.
// - Loads founder profile + active project + latest summary + last 8 unsummarized turns
// - Streams via AI SDK
// - Persists user + assistant UI messages in onFinish with parts + metadata
// - Chat itself is free (no credit debit); costly agent tasks live in separate functions
import { createClient } from "npm:@supabase/supabase-js@2";
import { convertToModelMessages, streamText, type UIMessage } from "npm:ai";
import { createNovaGateway, getLovableAiGatewayRunId } from "../_shared/novaGateway.ts";
import { NOVA_MODELS } from "../_shared/novaModels.ts";
import { NOVA_SYSTEM_PROMPT } from "../_shared/novaPrompts.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID",
};

interface ReqBody {
  messages: UIMessage[];
  conversationId: string;
  projectId?: string | null;
  agent_type?: string;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) return json(401, { error: "unauthenticated" });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userRes, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userRes.user) return json(401, { error: "unauthenticated" });
    const userId = userRes.user.id;

    const body = (await req.json()) as ReqBody;
    if (!body?.conversationId || !Array.isArray(body?.messages)) {
      return json(400, { error: "invalid_body" });
    }
    const agentType = body.agent_type ?? "nova_manager";

    // Verify conversation ownership (RLS also enforces, but we want a clean 403)
    const { data: conv, error: convErr } = await supabase
      .from("nova_conversations")
      .select("id,user_id,project_id")
      .eq("id", body.conversationId)
      .maybeSingle();
    if (convErr || !conv || conv.user_id !== userId) {
      return json(403, { error: "conversation_forbidden" });
    }

    // Resolve the conversation business before loading memory. Explicit business
    // conversations never fall back to another workspace.
    let projectId = conv.project_id as string | null;
    if (!projectId) {
      const { data: latest, error } = await supabase.from("business_projects").select("id")
        .eq("user_id", userId).order("updated_at", { ascending: false }).limit(1);
      if (error) return json(500, { error: "business_context_unavailable" });
      projectId = latest?.[0]?.id ?? null;
    }
    if (projectId) {
      const { data: owned, error } = await supabase.from("business_projects").select("id")
        .eq("id", projectId).eq("user_id", userId).maybeSingle();
      if (error || !owned) return json(403, { error: "business_forbidden" });
    }
    const summaryQuery = supabase.from("nova_memories").select("content, created_at")
      .eq("user_id", userId).eq("memory_type", "summary");
    const notesQuery = supabase.from("nova_memories").select("memory_type, content, importance")
      .eq("user_id", userId).in("memory_type", ["decision", "preference", "open_question", "coach_note"]);
    // Null is queried with IS NULL, never equality.
    const scopedSummary = conv.project_id ? summaryQuery.eq("project_id", conv.project_id) : summaryQuery.is("project_id", null);
    const scopedNotes = projectId ? notesQuery.eq("project_id", projectId) : notesQuery.is("project_id", null);
    // Load context: founder profile + scoped summary and notes
    const [profileRes, summaryRes, memoriesRes] = await Promise.all([
      supabase.from("founder_profiles").select("*").eq("user_id", userId).maybeSingle(),
      scopedSummary.order("created_at", { ascending: false }).limit(1),
      scopedNotes.order("importance", { ascending: false }).limit(8),
    ]);

    const profile = profileRes.data;
    const summary = summaryRes.data?.[0]?.content;
    const memories = memoriesRes.data ?? [];

    const profileBlock = profile
      ? `# Founder profile\nName: ${profile.preferred_name ?? "unknown"}\nInterests: ${(profile.interests ?? []).join(", ") || "unknown"}\nExperience: ${profile.experience ?? "unknown"}\nAudience: ${profile.audience ?? "unknown"}\nGoals: ${profile.goals ?? "unknown"}\nWeekly hours: ${profile.weekly_hours ?? "unknown"}\nBudget: ${profile.budget_band ?? "unknown"}\nOn camera: ${profile.camera_comfort ?? "unknown"}\nExisting audience: ${profile.has_audience ?? "unknown"}`
      : "# Founder profile\n(not completed yet)";

    const memoryBlock = memories.length
      ? `# Notes to remember\n${memories.map((m) => `- [${m.memory_type}] ${m.content}`).join("\n")}`
      : "";

    const summaryBlock = summary ? `# Earlier conversation summary\n${summary}` : "";

    // Business workspace context (Phase 8: mentor knows the active business)
    let businessBlock = "# Active business\n(none yet — help the user pick an opportunity first)";
    if (projectId) {
      const [projRes, bpRes, apprRes, taskRes] = await Promise.all([
        supabase.from("business_projects").select("project_name, current_mission_id, overall_progress_pct").eq("id", projectId).eq("user_id", userId).maybeSingle(),
        supabase.from("business_blueprints").select("business_name, niche, target_audience, customer_problem, desired_outcome, product_concept, offer_summary, price, order_bump, upsell, downsell, brand_voice, launch_date, sales_profile").eq("project_id", projectId).maybeSingle(),
        supabase.from("approval_requests").select("title").eq("user_id", userId).eq("project_id", projectId).eq("status", "pending").limit(5),
        supabase.from("nova_tasks").select("task_name, status").eq("user_id", userId).eq("project_id", projectId).order("created_at", { ascending: false }).limit(6),
      ]);
      const p = projRes.data; const bp = bpRes.data ?? {};
      const filled = Object.entries(bp).filter(([, v]) => v !== null && v !== "" && !(typeof v === "object" && Object.keys(v as object).length === 0))
        .map(([k, v]) => `- ${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join("\n");
      businessBlock = [
        `# Active business: ${p?.project_name ?? "unnamed"}`,
        `Current mission: ${p?.current_mission_id ?? "not started"} · Progress: ${p?.overall_progress_pct ?? 0}%`,
        filled ? `## Blueprint (locked decisions)\n${filled}` : "## Blueprint\n(empty)",
        apprRes.data?.length ? `## Waiting for user approval\n${apprRes.data.map((a) => `- ${a.title}`).join("\n")}` : "",
        taskRes.data?.length ? `## Recent AI tasks (backend-verified status)\n${taskRes.data.map((t) => `- ${t.task_name}: ${t.status}`).join("\n")}` : "",
        "Rules: always end with one clear next step. Only say a task is done if its status above is 'completed'.",
      ].filter(Boolean).join("\n");
    }

    const system = [NOVA_SYSTEM_PROMPT, profileBlock, businessBlock, summaryBlock, memoryBlock]
      .filter(Boolean)
      .join("\n\n");

    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) return json(500, { error: "missing_lovable_api_key" });

    const gateway = createNovaGateway(lovableKey, getLovableAiGatewayRunId(req));
    const model = gateway(NOVA_MODELS.coach);

    const result = streamText({
      model,
      system,
      messages: convertToModelMessages(
        body.messages.filter((m) => m && (m.role === "user" || m.role === "assistant")),
      ),
    });

    return result.toUIMessageStreamResponse({
      originalMessages: body.messages,
      headers: corsHeaders,
      onFinish: async ({ messages, isAborted }) => {
        try {
          const rows = messages
            .map((m, idx) => {
              const text = (m.parts as { type: string; text?: string }[])
                .filter((p) => p.type === "text")
                .map((p) => p.text ?? "")
                .join("\n");
              // Skip aborted empty assistant messages (Amendment 3)
              if (isAborted && m.role === "assistant" && !text.trim()) return null;
              return {
                conversation_id: body.conversationId,
                user_id: userId,
                message_id: m.id,
                role: m.role,
                content_text: text,
                parts: m.parts,
                metadata: (m as { metadata?: unknown }).metadata ?? {},
                agent_type: agentType,
                sequence_no: idx,
              };
            })
            .filter((r): r is NonNullable<typeof r> => r !== null);

          if (rows.length) {
            // Upsert on (conversation_id, message_id) so replays/retries don't dupe
            await supabase
              .from("nova_messages")
              .upsert(rows, { onConflict: "conversation_id,message_id" });
            await supabase
              .from("nova_conversations")
              .update({ updated_at: new Date().toISOString() })
              .eq("id", body.conversationId);
          }
        } catch (e) {
          console.error("[chat-with-nova] persist error", e);
        }
      },
    });
  } catch (e) {
    console.error("[chat-with-nova] error", e);
    return json(500, { error: String((e as Error)?.message ?? e) });
  }
});
