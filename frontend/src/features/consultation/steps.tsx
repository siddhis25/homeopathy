import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Autocomplete } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";
import { BODY_PARTS, MODALITIES, PAIN_CHARACTERS, bodyPartLabel, type BodyPart, type Consultation, type SelectedSymptom, type Symptom } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useCollection, useLookup } from "@/store/store";

export interface StepProps {
  draft: Consultation;
  update: (patch: Partial<Consultation> | ((c: Consultation) => Partial<Consultation>)) => void;
}

export const STEPS = [
  { id: "complaint", label: "Chief complaint" },
  { id: "body", label: "Body parts" },
  { id: "symptoms", label: "Symptoms" },
  { id: "sub", label: "Sub-symptoms" },
  { id: "pain", label: "Pain" },
  { id: "modalities", label: "Modalities" },
  { id: "associated", label: "Associated" },
  { id: "notes", label: "Notes & review" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

export function StepIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6 space-y-1">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

/** Toggle chip used for multi-select clinical attributes (aria-pressed for screen readers). */
export function Chip({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
        selected ? "border-primary/40 bg-primary-soft text-primary" : "bg-surface text-muted-foreground hover:border-input hover:text-foreground",
        className,
      )}
    >
      {selected ? <Check className="size-3.5" aria-hidden /> : null}
      {children}
    </motion.button>
  );
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function ComplaintStep({ draft, update }: StepProps) {
  return (
    <div className="space-y-6">
      <StepIntro title="What brings the patient in today?" description="Record the complaint in the patient's own words." />
      <Field label="Chief complaint" htmlFor="cc" required>
        <Textarea id="cc" rows={3} autoFocus value={draft.chiefComplaint} onChange={(e) => update({ chiefComplaint: e.target.value })} placeholder="e.g. Throbbing headache on the right side since 3 days, worse from light" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Duration" htmlFor="cc-duration" hint="How long has this been going on?">
          <Input id="cc-duration" value={draft.complaintDuration ?? ""} onChange={(e) => update({ complaintDuration: e.target.value })} placeholder="e.g. 3 days, 6 months" />
        </Field>
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">Case type</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Case type">
            {(["acute", "chronic"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={draft.caseType === t}
                onClick={() => update({ caseType: t })}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left transition-colors",
                  draft.caseType === t ? "border-primary/50 bg-primary-soft/60 ring-1 ring-primary/30" : "hover:border-input",
                )}
              >
                <span className="block text-sm font-semibold capitalize">{t}</span>
                <span className="block text-xs text-muted-foreground">{t === "acute" ? "Recent, self-limiting" : "Long-standing, constitutional"}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BodyStep({ draft, update }: StepProps) {
  const symptoms = useCollection("symptoms");
  const counts = useMemo(() => {
    const m = new Map<BodyPart, number>();
    for (const s of symptoms) m.set(s.bodyPart, (m.get(s.bodyPart) ?? 0) + 1);
    return m;
  }, [symptoms]);
  return (
    <div>
      <StepIntro title="Which areas are affected?" description="Select every region involved. This narrows the symptom list in the next step." />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {BODY_PARTS.map((b) => {
          const selected = draft.bodyParts.includes(b.id);
          return (
            <button
              key={b.id}
              type="button"
              aria-pressed={selected}
              onClick={() => update((c) => ({ bodyParts: toggle(c.bodyParts, b.id) }))}
              className={cn(
                "flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors",
                selected ? "border-primary/50 bg-primary-soft/60 text-primary ring-1 ring-primary/30" : "bg-surface hover:border-input",
              )}
            >
              {b.label}
              <span className={cn("tabular text-xs", selected ? "text-primary" : "text-subtle")}>{counts.get(b.id) ?? 0}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function IntensityControl({ value, onChange, label }: { value: 1 | 2 | 3; onChange: (v: 1 | 2 | 3) => void; label: string }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`Intensity for ${label}`}>
      <Button variant="ghost" size="icon-sm" aria-label="Decrease intensity" onClick={() => onChange(Math.max(1, value - 1) as 1 | 2 | 3)} disabled={value === 1}>
        <Minus />
      </Button>
      <span className="flex gap-0.5" aria-label={`Intensity ${value} of 3`}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-3 w-1.5 rounded-full", n <= value ? "bg-primary" : "bg-muted")} />
        ))}
      </span>
      <Button variant="ghost" size="icon-sm" aria-label="Increase intensity" onClick={() => onChange(Math.min(3, value + 1) as 1 | 2 | 3)} disabled={value === 3}>
        <Plus />
      </Button>
    </div>
  );
}

export function SymptomsStep({ draft, update }: StepProps) {
  const symptoms = useCollection("symptoms");
  const lookup = useLookup("symptoms");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(draft.bodyParts.length === 0);
  const selectedIds = new Set(draft.symptoms.map((s) => s.symptomId));

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return symptoms
      .filter((s) => (showAll || q ? true : draft.bodyParts.includes(s.bodyPart)))
      .filter((s) => !q || `${s.name} ${s.subSymptoms.join(" ")} ${s.bodyPart}`.toLowerCase().includes(q))
      .slice(0, 40);
  }, [symptoms, query, showAll, draft.bodyParts]);

  const add = (s: Symptom) => update((c) => ({ symptoms: [...c.symptoms, { symptomId: s.id, intensity: 2, subSymptoms: [] }] }));
  const removeSym = (id: string) => update((c) => ({ symptoms: c.symptoms.filter((x) => x.symptomId !== id) }));
  const setIntensity = (id: string, intensity: SelectedSymptom["intensity"]) => update((c) => ({ symptoms: c.symptoms.map((x) => (x.symptomId === id ? { ...x, intensity } : x)) }));

  return (
    <div className="space-y-6">
      <StepIntro title="Select the presenting symptoms" description="Choose rubrics and grade their intensity. Mental and general symptoms carry more weight." />
      {draft.symptoms.length ? (
        <section aria-label="Selected symptoms" className="space-y-2">
          <p className="label-caps">Selected ({draft.symptoms.length})</p>
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {draft.symptoms.map((sel) => {
                const s = lookup.get(sel.symptomId);
                if (!s) return null;
                return (
                  <motion.li key={sel.symptomId} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 12 }} className="flex items-center gap-3 rounded-xl border bg-surface px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-subtle">
                        {bodyPartLabel(s.bodyPart)} · {s.category}
                      </p>
                    </div>
                    <IntensityControl value={sel.intensity} onChange={(v) => setIntensity(sel.symptomId, v)} label={s.name} />
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${s.name}`} onClick={() => removeSym(sel.symptomId)}>
                      <X />
                    </Button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </section>
      ) : null}

      <section aria-label="Find symptoms" className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search rubrics, e.g. 'worse motion', 'thirst'" className="flex-1" aria-label="Search symptoms" />
          {draft.bodyParts.length ? (
            <Button variant="outline" size="md" onClick={() => setShowAll((v) => !v)} aria-pressed={showAll}>
              {showAll ? "Show selected regions" : "Show all regions"}
            </Button>
          ) : null}
        </div>
        {!showAll && !query && draft.bodyParts.length ? (
          <div className="flex flex-wrap gap-1.5">
            {draft.bodyParts.map((b) => (
              <Badge key={b} tone="primary">
                {bodyPartLabel(b)}
              </Badge>
            ))}
          </div>
        ) : null}
        {results.length === 0 ? <EmptyState compact title="No matching symptoms" description="Try another term, or add the rubric from the Symptoms module." /> : null}
        <ul className="grid gap-2 sm:grid-cols-2">
          {results.map((s) => {
            const added = selectedIds.has(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={added}
                  onClick={() => add(s)}
                  className="group flex w-full items-start gap-3 rounded-xl border bg-surface p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/30 disabled:opacity-50"
                >
                  <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border", added ? "border-primary bg-primary text-primary-foreground" : "group-hover:border-primary")}>
                    {added ? <Check className="size-3" aria-hidden /> : <Plus className="size-3 text-subtle group-hover:text-primary" aria-hidden />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{s.name}</span>
                    <span className="block text-xs text-subtle">
                      {bodyPartLabel(s.bodyPart)} · {s.remedies.length} remedies
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function SubSymptomsStep({ draft, update }: StepProps) {
  const lookup = useLookup("symptoms");
  const withSubs = draft.symptoms.filter((s) => (lookup.get(s.symptomId)?.subSymptoms.length ?? 0) > 0);
  return (
    <div className="space-y-5">
      <StepIntro title="Refine with sub-symptoms" description="Qualify each symptom with time, side or concomitants that apply." />
      {withSubs.length === 0 ? <EmptyState compact title="Nothing to refine" description="Selected symptoms have no sub-rubrics. Continue to the next step." /> : null}
      {withSubs.map((sel) => {
        const s = lookup.get(sel.symptomId)!;
        return (
          <section key={sel.symptomId} className="rounded-xl border bg-surface p-4">
            <h3 className="text-sm font-semibold">{s.name}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.subSymptoms.map((sub) => (
                <Chip
                  key={sub}
                  selected={sel.subSymptoms.includes(sub)}
                  onClick={() => update((c) => ({ symptoms: c.symptoms.map((x) => (x.symptomId === sel.symptomId ? { ...x, subSymptoms: toggle(x.subSymptoms, sub) } : x)) }))}
                >
                  {sub}
                </Chip>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function PainStep({ draft, update }: StepProps) {
  return (
    <div>
      <StepIntro title="Character of pain" description="How does the patient describe the sensation?" />
      <div className="flex flex-wrap gap-2">
        {PAIN_CHARACTERS.map((p) => (
          <Chip key={p} selected={draft.painCharacter.includes(p)} onClick={() => update((c) => ({ painCharacter: toggle(c.painCharacter, p) }))}>
            {p}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function ModalitiesStep({ draft, update }: StepProps) {
  return (
    <div className="space-y-6">
      <StepIntro title="Modalities" description="What makes the complaint better or worse? Matching modalities boost remedy scores." />
      {(
        [
          ["Better from", "modalitiesBetter", "success"],
          ["Worse from", "modalitiesWorse", "destructive"],
        ] as const
      ).map(([label, key, tone]) => (
        <section key={key} aria-label={label}>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-sm font-semibold">{label}</h3>
            <Badge tone={tone}>{draft[key].length}</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {MODALITIES.map((m) => (
              <Chip key={m} selected={draft[key].includes(m)} onClick={() => update((c) => ({ [key]: toggle(c[key], m) }))}>
                {m}
              </Chip>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function AssociatedStep({ draft, update }: StepProps) {
  const symptoms = useCollection("symptoms");
  const primary = new Set(draft.symptoms.map((s) => s.symptomId));
  const options = symptoms.filter((s) => !primary.has(s.id)).map((s) => ({ value: s.id, label: s.name, group: bodyPartLabel(s.bodyPart) }));
  return (
    <div>
      <StepIntro title="Associated symptoms" description="Concomitants that accompany the main complaint. They are added to the analysis at low weight." />
      <Autocomplete values={draft.associated} onValuesChange={(v) => update({ associated: v })} options={options} placeholder="Add associated symptoms…" aria-label="Associated symptoms" />
    </div>
  );
}

export function NotesStep({ draft, update }: StepProps) {
  const lookup = useLookup("symptoms");
  const diseases = useCollection("diseases");
  const remedies = useLookup("remedies");
  return (
    <div className="space-y-6">
      <StepIntro title="Clinical notes & review" description="Add observations and confirm the working diagnosis before prescribing." />
      <Field label="Clinical notes" htmlFor="notes" hint="Observations, examination findings, vitals, plan">
        <Textarea id="notes" rows={6} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="e.g. BP 124/80. Tongue coated white. Patient anxious about prognosis…" />
      </Field>
      <Field label="Working diagnosis" htmlFor="dx">
        <Autocomplete id="dx" values={draft.diagnosisIds} onValuesChange={(v) => update({ diagnosisIds: v })} options={diseases.map((d) => ({ value: d.id, label: d.name, description: d.icd, group: d.system }))} placeholder="Add diagnosis…" />
      </Field>
      <section className="rounded-xl border bg-surface-muted/50 p-4">
        <h3 className="label-caps mb-3">Case summary</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-xs text-subtle">Complaint</dt>
            <dd className="font-medium">{draft.chiefComplaint || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">Symptoms</dt>
            <dd>{draft.symptoms.map((s) => lookup.get(s.symptomId)?.name).join("; ") || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">Modalities</dt>
            <dd>
              {draft.modalitiesBetter.length ? `Better: ${draft.modalitiesBetter.join(", ")}. ` : ""}
              {draft.modalitiesWorse.length ? `Worse: ${draft.modalitiesWorse.join(", ")}.` : ""}
              {!draft.modalitiesBetter.length && !draft.modalitiesWorse.length ? "—" : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">Pain</dt>
            <dd>{draft.painCharacter.join(", ") || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">Selected remedy</dt>
            <dd className="font-medium text-primary">{draft.chosenRemedyId ? remedies.get(draft.chosenRemedyId)?.name : "Choose from the suggestions panel"}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

export const STEP_COMPONENTS: Record<StepId, (p: StepProps) => JSX.Element> = {
  complaint: ComplaintStep,
  body: BodyStep,
  symptoms: SymptomsStep,
  sub: SubSymptomsStep,
  pain: PainStep,
  modalities: ModalitiesStep,
  associated: AssociatedStep,
  notes: NotesStep,
};
