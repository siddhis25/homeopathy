import { AnimatePresence, motion } from "framer-motion";
import { BookMarked, Check, ChevronDown, FlaskConical, Network, ShieldAlert, Sparkles, Thermometer } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KnowledgeGraph, type GraphNode } from "@/components/knowledge-graph";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/states";
import { Tooltip } from "@/components/ui/tooltip";
import { repertorize, suggestConditions, suggestPotency } from "@/domain/repertory";
import type { Consultation, Patient, SelectedSymptom } from "@/domain/types";
import { ageFrom } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCollection, useLookup } from "@/store/store";

function Section({ icon: Icon, title, children, aside }: { icon: typeof Sparkles; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-b px-5 py-5 last:border-b-0" aria-label={title}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-subtle" aria-hidden /> {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function InsightsPanel({ draft, patient, onChoose }: { draft: Consultation; patient?: Patient; onChoose: (remedyId: string) => void }) {
  const navigate = useNavigate();
  const symptoms = useLookup("symptoms");
  const remedies = useLookup("remedies");
  const diseasesList = useCollection("diseases");
  const knowledge = useCollection("knowledge");
  const [expanded, setExpanded] = useState<string | null>(null);

  const selected: SelectedSymptom[] = useMemo(
    () => [...draft.symptoms, ...draft.associated.map((id) => ({ symptomId: id, intensity: 1 as const, subSymptoms: [] }))],
    [draft.symptoms, draft.associated],
  );
  const ranked = useMemo(
    () => repertorize(selected, symptoms, remedies, { better: draft.modalitiesBetter, worse: draft.modalitiesWorse }).slice(0, 8),
    [selected, symptoms, remedies, draft.modalitiesBetter, draft.modalitiesWorse],
  );
  const conditions = useMemo(() => suggestConditions(selected, diseasesList).slice(0, 4), [selected, diseasesList]);

  const focus = ranked.find((r) => r.remedy.id === draft.chosenRemedyId) ?? ranked[0];
  const potency = useMemo(() => {
    if (!focus) return [];
    const mental = draft.symptoms.filter((s) => symptoms.get(s.symptomId)?.category === "mental").length;
    return suggestPotency(focus.remedy, { caseType: draft.caseType, confidence: focus.confidence, mentalRubrics: mental, patient, ageYears: patient ? ageFrom(patient.dob) : undefined });
  }, [focus, draft.caseType, draft.symptoms, symptoms, patient]);

  const references = useMemo(() => (focus ? knowledge.filter((k) => k.links.some((l) => l.kind === "remedy" && l.id === focus.remedy.id)) : []), [focus, knowledge]);

  const graph = useMemo(() => {
    if (!focus) return null;
    const nodes: GraphNode[] = [
      ...focus.rubricHits.slice(0, 5).map((h) => ({ id: h.symptomId, label: symptoms.get(h.symptomId)?.name ?? h.symptomId, kind: "symptom" as const })),
      ...diseasesList.filter((d) => d.remedyIds.includes(focus.remedy.id)).slice(0, 3).map((d) => ({ id: d.id, label: d.name, kind: "disease" as const })),
      ...focus.remedy.complementary.slice(0, 3).map((id) => ({ id, label: remedies.get(id)?.name ?? id, kind: "related" as const })),
    ];
    return { center: { id: focus.remedy.id, label: focus.remedy.name, kind: "remedy" as const }, nodes };
  }, [focus, symptoms, diseasesList, remedies]);

  const totalRubrics = selected.length;

  if (!totalRubrics) {
    return (
      <div className="p-5">
        <EmptyState compact icon={Sparkles} title="Suggestions appear here" description="Add symptoms in the wizard. Conditions and ranked remedies update as you go." />
      </div>
    );
  }

  return (
    <div>
      <Section icon={Thermometer} title="Suggested conditions">
        {conditions.length === 0 ? <p className="text-xs text-muted-foreground">No condition patterns matched yet.</p> : null}
        <ul className="space-y-2.5">
          {conditions.map((c) => (
            <li key={c.disease.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <Link to={`/diseases?id=${c.disease.id}`} className="font-medium hover:text-primary">
                  {c.disease.name}
                </Link>
                <span className="tabular text-xs text-subtle">
                  {c.matched}/{c.disease.keySymptomIds.length} signs
                </span>
              </div>
              <Progress value={c.ratio * 100} indicatorClassName="bg-chart-3" label={`${c.disease.name} match`} />
              {c.disease.redFlags.length && c.ratio >= 0.4 ? (
                <p className="flex items-start gap-1.5 text-2xs text-destructive-text">
                  <ShieldAlert className="mt-px size-3 shrink-0" aria-hidden /> Refer if: {c.disease.redFlags.slice(0, 2).join("; ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      <Section icon={Sparkles} title="Ranked remedies" aside={<Badge tone="outline">{totalRubrics} rubrics</Badge>}>
        <ol className="space-y-1.5">
          {ranked.map((r, i) => {
            const chosen = draft.chosenRemedyId === r.remedy.id;
            const open = expanded === r.remedy.id;
            return (
              <motion.li key={r.remedy.id} layout className={cn("rounded-xl border transition-colors", chosen ? "border-primary/50 bg-primary-soft/40" : "bg-surface")}>
                <div className="flex items-center gap-3 p-2.5">
                  <span className={cn("tabular flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold", i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setExpanded(open ? null : r.remedy.id)} aria-expanded={open} aria-controls={`rem-${r.remedy.id}`}>
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium">{r.remedy.name}</span>
                      <ChevronDown className={cn("size-3.5 shrink-0 text-subtle transition-transform", open && "rotate-180")} aria-hidden />
                    </span>
                    <span className="tabular mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap text-2xs text-subtle">
                      <Tooltip content="Rubrics covered">
                        <span>
                          {r.coverage}/{totalRubrics} covered
                        </span>
                      </Tooltip>
                      <span>· score {r.score.toFixed(1)}</span>
                      {r.modalityMatch ? <Badge tone="success">+{r.modalityMatch} modality</Badge> : null}
                    </span>
                    <Progress className="mt-1.5 h-1" value={r.confidence} label={`${r.remedy.name} confidence ${r.confidence}%`} />
                  </button>
                  <Button size="xs" variant={chosen ? "primary" : "outline"} onClick={() => onChoose(r.remedy.id)} aria-pressed={chosen} aria-label={chosen ? `${r.remedy.name} selected` : `Select ${r.remedy.name}`}>
                    {chosen ? <Check /> : null}
                    {chosen ? "Selected" : "Select"}
                  </Button>
                </div>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div id={`rem-${r.remedy.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="space-y-2 border-t px-3 py-2.5 text-xs text-muted-foreground">
                        <ul className="list-disc space-y-1 pl-4">
                          {r.remedy.keynotes.slice(0, 3).map((k) => (
                            <li key={k}>{k}</li>
                          ))}
                        </ul>
                        <p>
                          <span className="font-medium text-foreground">Better:</span> {r.remedy.better.join(", ")} · <span className="font-medium text-foreground">Worse:</span> {r.remedy.worse.join(", ")}
                        </p>
                        <p className="flex flex-wrap gap-1">
                          {r.rubricHits.map((h) => (
                            <Badge key={h.symptomId} tone={h.grade === 3 ? "primary" : "neutral"} className={h.grade === 3 ? "font-semibold" : undefined}>
                              {symptoms.get(h.symptomId)?.name} ({h.grade})
                            </Badge>
                          ))}
                        </p>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ol>
      </Section>

      {focus ? (
        <Section icon={FlaskConical} title="Potency suggestions" aside={<span className="truncate text-xs text-subtle">{focus.remedy.abbreviation}</span>}>
          <ul className="space-y-2">
            {potency.map((p, i) => (
              <li key={p.potency} className={cn("rounded-xl border p-3", i === 0 && "border-secondary/40 bg-secondary-soft/40")}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{p.potency}</span>
                  {i === 0 ? <Badge tone="secondary">Recommended</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-foreground">{p.repetition}</p>
                <p className="mt-0.5 text-2xs text-subtle">{p.rationale}</p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {focus ? (
        <Section icon={BookMarked} title="Clinical references">
          <ul className="space-y-1.5 text-xs">
            {focus.remedy.references.map((r) => (
              <li key={r} className="text-muted-foreground">
                {r}
              </li>
            ))}
            {references.map((k) => (
              <li key={k.id}>
                <Link to={`/knowledge/${k.id}`} className="font-medium text-secondary hover:underline">
                  {k.title} →
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {graph ? (
        <Section icon={Network} title="Knowledge graph">
          <KnowledgeGraph
            center={graph.center}
            nodes={graph.nodes}
            height={240}
            onSelect={(n) => navigate(n.kind === "disease" ? `/diseases?id=${n.id}` : n.kind === "symptom" ? `/symptoms?id=${n.id}` : `/medicines?id=${n.id}`)}
          />
        </Section>
      ) : null}
      <p className="px-5 pb-5 text-2xs leading-relaxed text-subtle">Decision support only. Confirm the prescription against the full materia medica and your clinical judgement.</p>
    </div>
  );
}
