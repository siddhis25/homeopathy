import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, CloudCheck, PanelLeft, Sparkles, Timer } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Kbd } from "@/components/ui/kbd";
import { EmptyState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { logActivity, useRecord } from "@/store/store";
import { InsightsPanel } from "./insights-panel";
import { PatientPanel } from "./patient-panel";
import { STEPS, STEP_COMPONENTS, type StepId } from "./steps";
import { useConsultationDraft } from "./use-consultation-draft";

function useElapsed(since: string, frozen: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (frozen) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [frozen]);
  const s = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  return { minutes: Math.max(1, Math.round(s / 60)), label: `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` };
}

/** Full-screen, three-panel clinical workspace: patient context · guided wizard · decision support. */
export default function ConsultationWorkspace() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { draft, update, flush, savedAt } = useConsultationDraft(id);
  const patient = useRecord("patients", draft?.patientId);
  const [step, setStep] = useState<StepId>("complaint");
  const [direction, setDirection] = useState(1);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const completed = draft?.status === "completed";
  const elapsed = useElapsed(draft?.createdAt ?? new Date().toISOString(), completed);

  const index = STEPS.findIndex((s) => s.id === step);
  const go = useCallback(
    (i: number) => {
      const next = STEPS[Math.max(0, Math.min(STEPS.length - 1, i))];
      if (!next) return;
      setDirection(i > index ? 1 : -1);
      setStep(next.id);
      document.getElementById("wizard-body")?.scrollTo({ top: 0 });
    },
    [index],
  );

  // Alt+→ / Alt+← move between steps.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  if (!draft) {
    return (
      <div className="p-8">
        <EmptyState title="Consultation not found" action={<Button onClick={() => navigate("/consultation")}>All consultations</Button>} />
      </div>
    );
  }

  const isDone = (s: StepId) => {
    switch (s) {
      case "complaint":
        return draft.chiefComplaint.trim().length > 0;
      case "body":
        return draft.bodyParts.length > 0;
      case "symptoms":
        return draft.symptoms.length > 0;
      case "sub":
        return draft.symptoms.some((x) => x.subSymptoms.length);
      case "pain":
        return draft.painCharacter.length > 0;
      case "modalities":
        return draft.modalitiesBetter.length + draft.modalitiesWorse.length > 0;
      case "associated":
        return draft.associated.length > 0;
      case "notes":
        return draft.notes.trim().length > 0 || draft.diagnosisIds.length > 0;
    }
  };

  const complete = () => {
    if (!draft.patientId) return toast.error("Select a patient first");
    if (!draft.chiefComplaint.trim()) {
      go(0);
      return toast.error("Add the chief complaint before completing");
    }
    update({ status: "completed", durationMin: elapsed.minutes });
    window.setTimeout(() => {
      flush();
      logActivity("consultation", `Consultation with ${patient?.name ?? "patient"}`, draft.chiefComplaint, { collection: "consultations", id: draft.id });
      toast.success("Consultation completed", { description: "Continue to the prescription." });
      navigate(`/prescriptions/new?consultation=${draft.id}`);
    }, 0);
  };

  const StepBody = STEP_COMPONENTS[step];
  const patientPanel = <PatientPanel patient={patient} consultation={draft} onPickPatient={(pid) => update({ patientId: pid })} />;
  const insights = <InsightsPanel draft={draft} patient={patient} onChoose={(rid) => update((c) => ({ chosenRemedyId: c.chosenRemedyId === rid ? undefined : rid }))} />;

  return (
    <div className="flex h-[calc(100vh-var(--header-height))] flex-col">
      {/* Workspace toolbar */}
      <div className="flex shrink-0 items-center gap-2 border-b bg-surface px-3 py-2.5 sm:px-4">
        <Button variant="ghost" size="icon-sm" asChild>
          <Link to="/consultation" aria-label="Back to consultations">
            <ArrowLeft />
          </Link>
        </Button>
        <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={() => setLeftOpen(true)} aria-label="Show patient panel">
          <PanelLeft />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{patient ? patient.name : "New consultation"}</p>
          <p className="flex items-center gap-2 truncate text-2xs text-subtle">
            <span className="flex items-center gap-1">
              <CloudCheck className="size-3" aria-hidden /> {savedAt ? "Saved on this device" : "Autosave on"}
            </span>
            <span className="hidden sm:inline">· Step {index + 1} of {STEPS.length}</span>
          </p>
        </div>
        <span className="tabular hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-muted-foreground sm:flex" aria-label={`Consultation time ${elapsed.label}`}>
          <Timer className="size-3.5" aria-hidden /> {completed ? `${draft.durationMin} min` : elapsed.label}
        </span>
        {completed ? <Badge tone="success" dot>Completed</Badge> : null}
        <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setRightOpen(true)}>
          <Sparkles /> <span className="hidden sm:inline">Suggestions</span>
        </Button>
        <Button size="sm" onClick={complete}>
          <CheckCircle2 /> <span className="hidden sm:inline">{completed ? "Prescribe" : "Complete & prescribe"}</span>
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="scrollbar-thin hidden w-[300px] shrink-0 overflow-y-auto border-r bg-surface-muted/40 lg:block" aria-label="Patient information">
          {patientPanel}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col" aria-label="Consultation wizard">
          <nav aria-label="Consultation steps" className="scrollbar-thin shrink-0 overflow-x-auto border-b bg-surface px-4">
            <ol className="flex min-w-max gap-1 py-2">
              {STEPS.map((s, i) => {
                const active = s.id === step;
                const done = isDone(s.id);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                        active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {active ? <motion.span layoutId="step-active" className="absolute inset-0 rounded-lg bg-muted" transition={{ type: "spring", stiffness: 500, damping: 40 }} aria-hidden /> : null}
                      <span
                        className={cn(
                          "tabular relative flex size-5 items-center justify-center rounded-full text-2xs font-semibold",
                          done ? "bg-primary text-primary-foreground" : active ? "bg-foreground text-background" : "border bg-surface",
                        )}
                        aria-hidden
                      >
                        {done ? <CheckCircle2 className="size-3" /> : i + 1}
                      </span>
                      <span className="relative">{s.label}</span>
                      {done ? <span className="sr-only">(completed)</span> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div id="wizard-body" className="scrollbar-thin flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={step}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -24 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                >
                  <StepBody draft={draft} update={update} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-surface px-4 py-3 sm:px-8">
            <Button variant="outline" onClick={() => go(index - 1)} disabled={index === 0}>
              <ArrowLeft /> Back
            </Button>
            <span className="hidden items-center gap-1 text-2xs text-subtle md:flex">
              <Kbd>Alt</Kbd> + <Kbd>←</Kbd>
              <Kbd>→</Kbd> to move between steps
            </span>
            {index < STEPS.length - 1 ? (
              <Button onClick={() => go(index + 1)}>
                Next: {STEPS[index + 1]?.label} <ArrowRight />
              </Button>
            ) : (
              <Button onClick={complete}>
                <CheckCircle2 /> Complete & prescribe
              </Button>
            )}
          </div>
        </section>

        <aside className="scrollbar-thin hidden w-[380px] shrink-0 overflow-y-auto border-l bg-surface xl:block" aria-label="Clinical decision support">
          {insights}
        </aside>
      </div>

      <Drawer open={leftOpen} onOpenChange={setLeftOpen} side="left" title="Patient" className="[&>div:last-child]:p-0">
        {patientPanel}
      </Drawer>
      <Drawer open={rightOpen} onOpenChange={setRightOpen} title="Clinical decision support" className="[&>div:last-child]:p-0">
        {insights}
      </Drawer>
    </div>
  );
}
