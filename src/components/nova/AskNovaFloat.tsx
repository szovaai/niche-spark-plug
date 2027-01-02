import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Sparkles, Mic, MicOff, Volume2, VolumeX, X, Loader2 } from "lucide-react";
import { AtlasConversation } from "@/components/nova/AtlasConversation";
import { useActiveProject } from "@/hooks/useActiveProject";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useFinancialSummary } from "@/hooks/useFinancialSummary";
import { atlasFinancialSummary } from "@/lib/financial";

export function AskNovaFloat({ embedded = false, projectId: selectedProject, projectName }: { embedded?: boolean; projectId?: string | null; projectName?: string }) {
  const { user, session } = useAuth();
  const active = useActiveProject();
  const location = useLocation();
  const routeProject = location.pathname.match(/^\/project\/([^/]+)/)?.[1];
  const projectId = selectedProject !== undefined ? selectedProject : routeProject ?? active.data?.id ?? null;
  const finances = useFinancialSummary(projectId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [voiceOut, setVoiceOut] = useState(!embedded);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [pendingInput, setPendingInput] = useState<string | undefined>();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readiness = useQuery({
    queryKey: ["execution-jobs", user?.id, projectId, "atlas-latest"], enabled: !!user && !!projectId,
    queryFn: async () => {
      const result = await supabase.from("execution_jobs").select("id,status,quality_status,output_json")
        .eq("user_id", user!.id).eq("project_id", projectId!).eq("status", "completed")
        .eq("quality_status", "verified").order("created_at", { ascending: false }).order("id").limit(1).maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    },
  });

  useEffect(() => {
    const show = (event: Event) => {
      setDraft((event as CustomEvent<{ draft?: string }>).detail?.draft);
      setOpen(true);
    };
    window.addEventListener("atlas:open", show);
    return () => window.removeEventListener("atlas:open", show);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.src.startsWith("blob:")) URL.revokeObjectURL(audioRef.current.src);
      audioRef.current.src = "";
      audioRef.current = null;
    }
  }, []);

  const speak = useCallback(
    async (text?: string) => {
      if (!voiceOut || !text || !text.trim()) return;
      try {
        stopSpeaking();
        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nova-speak`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) return;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        audioRef.current = audio;
        audio.play().catch(() => {});
      } catch (e) {
        console.warn("[speak]", e);
      }
    },
    [voiceOut, session, stopSpeaking],
  );

  const startRecording = useCallback(async () => {
    stopSpeaking();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice recording is not supported in this browser. You can still type to Atlas.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size < 1024) {
          toast.error("Didn't catch that — try again.");
          return;
        }
        setTranscribing(true);
        try {
          const form = new FormData();
          const ext = mime.includes("mp4") ? "mp4" : "webm";
          form.append("file", blob, `recording.${ext}`);
          const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nova-transcribe`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
            body: form,
          });
          const json = await res.json();
          if (!res.ok) {
            toast.error("Transcription failed.");
            console.error(json);
            return;
          }
          const text = (json.text ?? "").trim();
          if (!text) {
            toast.error("Didn't catch that — try again.");
            return;
          }
          setPendingInput(text);
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch (e) {
      console.error(e);
      toast.error("Mic access denied.");
    }
  }, [session, stopSpeaking]);

  const stopRecording = useCallback(() => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  }, []);

  useEffect(() => () => {
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      recorder.stream.getTracks().forEach((track) => track.stop());
    }
    stopSpeaking();
  }, [stopSpeaking]);

  const close = () => {
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      recorder.stream.getTracks().forEach((track) => track.stop());
      recorderRef.current = null;
    }
    setRecording(false);
    stopSpeaking();
    setOpen(false);
  };

  if (!user) return null;

  return (
    <>
      {/* Floating button */}
      {!open && !embedded && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-primary/30 backdrop-blur hover:scale-105 transition-transform"
          aria-label="Ask Atlas"
        >
          <Sparkles className="h-4 w-4" />
          <span className="text-sm font-medium">Ask Atlas</span>
        </button>
      )}

      {/* Panel */}
      {(open || embedded) && (
        <div className={cn("flex min-w-0 flex-col rounded-2xl border border-primary/30 bg-background/95 shadow-2xl backdrop-blur-xl", embedded ? "h-[540px] w-full" : "fixed bottom-4 right-4 z-50 h-[70vh] max-h-[640px] w-[min(420px,calc(100vw-2rem))]")} data-testid="atlas-panel">
          <div className="flex items-center justify-between border-b border-border/30 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <div>
                <div className="text-sm font-semibold">Atlas</div>
                <div className="text-xs text-muted-foreground">{projectName ?? (projectId === active.data?.id ? active.data?.project_name : null) ?? (projectId ? "Business conversation" : "Your AI business partner")}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => {
                  setVoiceOut((v) => {
                    if (v) stopSpeaking();
                    return !v;
                  });
                }}
                aria-label={voiceOut ? "Mute Atlas's voice" : "Unmute Atlas's voice"}
                title={voiceOut ? "Voice reply: on" : "Voice reply: off"}
              >
                {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
              </Button>
              {!embedded && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={close} aria-label="Close Atlas">
                <X className="h-4 w-4" />
              </Button>}
            </div>
          </div>

          {embedded && <div className="border-b border-border/30 px-4 py-2 text-xs"><p>{finances.data ? atlasFinancialSummary(finances.data) : finances.isError ? "Financial summary unavailable. No balance estimated." : "Checking credit records…"}</p><Link className="inline-flex min-h-8 items-center text-primary underline" to={`/credits${projectId ? `?business=${projectId}` : ""}`}>Review credits and spending</Link></div>}
          {projectId && <div className="border-b border-border/30 px-4 py-2 text-xs space-y-1">
            {readiness.data && <p className="text-primary">Saved readiness report · {((readiness.data.output_json as { missing_information?: string[] })?.missing_information ?? []).length} missing decisions · 0 credits</p>}
            <Link className="inline-flex min-h-8 items-center text-primary underline" to={`/hq?business=${projectId}${readiness.data ? `&assignment=${readiness.data.id}` : ""}#production`}>
              {readiness.data ? "Review saved readiness report" : "Review my business · zero-credit assignment"}
            </Link>
            {readiness.isError && <p className="text-muted-foreground">Could not check your latest report. Open assignments to retry.</p>}
          </div>}
          <div className="flex-1 min-h-0 overflow-hidden">
              <AtlasConversation
                key={projectId ?? "general"}
                projectId={projectId}
                draftInput={draft}
                onDraftConsumed={() => setDraft(undefined)}
                onAssistantFinish={(text) => void speak(text)}
                externalInput={pendingInput}
                onExternalInputConsumed={() => setPendingInput(undefined)}
                composerExtra={
                  <Button
                    type="button"
                    variant={recording ? "destructive" : "outline"}
                    size="icon"
                    onClick={recording ? stopRecording : startRecording}
                    disabled={transcribing}
                    aria-label={recording ? "Stop recording" : "Record voice"}
                    title={recording ? "Stop recording" : "Hold to speak"}
                    className={cn(recording && "animate-pulse")}
                  >
                    {transcribing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : recording ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </Button>
                }
              />
          </div>
        </div>
      )}
    </>
  );
}
