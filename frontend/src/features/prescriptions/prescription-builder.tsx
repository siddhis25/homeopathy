import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Ban, Eye, FileDown, Plus, Printer, Save, Send, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { SimpleSelect } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { suggestPotency } from "@/domain/repertory";
import { DOSAGES, DURATIONS, FREQUENCIES, POTENCIES, type Prescription, type PrescriptionItem } from "@/domain/types";
import { addDays, ageFrom, formatDate, toISODate } from "@/lib/format";
import { uid } from "@/lib/utils";
import { getState, logActivity, upsert, useAppState, useCollection, useLookup } from "@/store/store";
import { PrescriptionSheet } from "./prescription-sheet";
import { statusTone } from "./prescriptions-page";

type Draft = Pick<Prescription, "patientId" | "consultationId" | "date" | "items" | "advice" | "diet" | "followUpDate" | "status"> & { id: string };

const ADVICE_SNIPPETS = [
  "Avoid coffee, mint, camphor and strong perfumes while on medicine.",
  "Take medicine 15 minutes before or after food, on a clean tongue.",
  "Drink plenty of warm water and rest well.",
  "Stop the medicine once improvement is marked and report back.",
];

const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

const newItem = (remedyId = "", potency = "30C"): PrescriptionItem => ({ id: uid("item"), remedyId, potency, dosage: "4 pills", frequency: "Twice daily", duration: "7 days", instructions: "" });

function PrescriptionBuilder() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const settings = useAppState((s) => s.settings);
  const patientsList = useCollection("patients");
  const patients = useLookup("patients");
  const remediesList = useCollection("remedies");
  const remedies = useLookup("remedies");
  const [preview, setPreview] = useState(false);

  const [draft, setDraft] = useState<Draft>(() => {
    const existing = id ? getState().data.prescriptions.find((p) => p.id === id) : undefined;
    if (existing) return { ...existing };
    const consultation = getState().data.consultations.find((c) => c.id === params.get("consultation"));
    const patientId = consultation?.patientId ?? params.get("patient") ?? "";
    let first = newItem("", settings.defaultPotency);
    if (consultation?.chosenRemedyId) {
      const remedy = getState().data.remedies.find((r) => r.id === consultation.chosenRemedyId);
      const patient = getState().data.patients.find((p) => p.id === patientId);
      const advice = remedy ? suggestPotency(remedy, { caseType: consultation.caseType, confidence: 80, mentalRubrics: 0, patient, ageYears: patient ? ageFrom(patient.dob) : undefined })[0] : undefined;
      first = {
        ...newItem(consultation.chosenRemedyId, advice?.potency ?? settings.defaultPotency),
        frequency: consultation.caseType === "acute" ? "Thrice daily" : "Once daily",
        duration: consultation.caseType === "acute" ? "5 days" : "14 days",
        instructions: advice?.repetition ?? "",
      };
    }
    return {
      id: uid("rx"),
      patientId,
      consultationId: consultation?.id,
      date: new Date().toISOString(),
      items: [first],
      advice: ADVICE_SNIPPETS[0]!,
      diet: "",
      followUpDate: toISODate(addDays(new Date(), settings.defaultFollowUpDays)),
      status: "draft",
    };
  });

  const isNew = !id;
  const patient = patients.get(draft.patientId);
  const readOnly = draft.status === "completed" || draft.status === "cancelled";
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setItem = (itemId: string, patch: Partial<PrescriptionItem>) => setDraft((d) => ({ ...d, items: d.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) }));

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  const allergyWarning = useMemo(() => (patient?.allergies.length ? `Allergies on record: ${patient.allergies.join(", ")}` : undefined), [patient]);

  const validate = () => {
    if (!draft.patientId) return "Select a patient.";
    if (!draft.items.length || draft.items.some((i) => !i.remedyId)) return "Choose a medicine for every line.";
    return undefined;
  };

  const save = (status: Prescription["status"]) => {
    const error = status === "draft" ? (draft.patientId ? undefined : "Select a patient.") : validate();
    if (error) return toast.error(error);
    const saved = upsert("prescriptions", { ...draft, status });
    if (status === "active" && draft.status !== "active") {
      if (draft.followUpDate) upsert("followUps", { patientId: draft.patientId, date: draft.followUpDate, reason: "Prescription review", status: "pending" });
      if (draft.consultationId) {
        const c = getState().data.consultations.find((x) => x.id === draft.consultationId);
        if (c) upsert("consultations", { ...c, prescriptionId: saved.id });
      }
      logActivity("prescription", `Prescription issued to ${patient?.name ?? "patient"}`, draft.items.map((i) => `${remedies.get(i.remedyId)?.name} ${i.potency}`).join(", "), { collection: "prescriptions", id: saved.id });
      toast.success("Prescription issued", { description: draft.followUpDate ? `Follow-up booked for ${formatDate(draft.followUpDate)}` : undefined, action: { label: "Print", onClick: () => setPreview(true) } });
    } else {
      toast.success(status === "draft" ? "Draft saved" : `Prescription ${status}`);
    }
    setDraft((d) => ({ ...d, status }));
    if (isNew) navigate(`/prescriptions/${saved.id}`, { replace: true });
  };

  const remedyOptions = useMemo(() => remediesList.map((r) => ({ value: r.id, label: r.name, description: `${r.abbreviation} · ${r.commonName ?? r.kingdom}` })), [remediesList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link to="/prescriptions" aria-label="Back to prescriptions">
              <ArrowLeft />
            </Link>
          </Button>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              {isNew ? "New prescription" : "Prescription"}
              <Badge tone={statusTone[draft.status]} dot>
                {draft.status}
              </Badge>
            </h1>
            <p className="text-sm text-muted-foreground">{patient ? `${patient.name} · ${formatDate(draft.date)}` : "Select a patient to begin"}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPreview(true)}>
            <Eye /> Preview & print
          </Button>
          {draft.status === "active" ? (
            <>
              <Button variant="outline" onClick={() => save("cancelled")}>
                <Ban /> Cancel Rx
              </Button>
              <Button variant="secondary" onClick={() => save("completed")}>
                Mark completed
              </Button>
            </>
          ) : null}
          {!readOnly && draft.status !== "active" ? (
            <Button variant="outline" onClick={() => save("draft")}>
              <Save /> Save draft
            </Button>
          ) : null}
          {!readOnly ? (
            <Button onClick={() => save("active")}>
              <Send /> {draft.status === "active" ? "Update" : "Issue prescription"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
        <fieldset disabled={readOnly} className="min-w-0 space-y-4">
          <Card>
            <CardHeader title="Patient" />
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Patient" htmlFor="rx-patient" required>
                <Combobox id="rx-patient" value={draft.patientId || null} onValueChange={(v) => set({ patientId: v ?? "" })} options={patientsList.map((p) => ({ value: p.id, label: p.name, description: p.phone }))} placeholder="Select patient" />
              </Field>
              <Field label="Date" htmlFor="rx-date">
                <Input id="rx-date" type="date" value={draft.date.slice(0, 10)} onChange={(e) => set({ date: new Date(e.target.value).toISOString() })} />
              </Field>
              {allergyWarning ? <p className="rounded-lg bg-destructive-soft px-3 py-2 text-xs font-medium text-destructive-text sm:col-span-2">{allergyWarning}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Medicines"
              description="Medicine, potency, dosage, frequency and duration"
              action={
                <Button size="sm" variant="soft" onClick={() => set({ items: [...draft.items, newItem("", settings.defaultPotency)] })}>
                  <Plus /> Add medicine
                </Button>
              }
            />
            <CardContent className="space-y-3">
              {draft.items.length === 0 ? <EmptyState compact title="No medicines" /> : null}
              <AnimatePresence initial={false}>
                {draft.items.map((it, idx) => {
                  const remedy = remedies.get(it.remedyId);
                  return (
                    <motion.div key={it.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="rounded-xl border bg-surface-muted/40 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="label-caps">Medicine {idx + 1}</span>
                        <Button variant="ghost" size="icon-sm" aria-label={`Remove medicine ${idx + 1}`} onClick={() => set({ items: draft.items.filter((x) => x.id !== it.id) })}>
                          <Trash2 />
                        </Button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-6">
                        <Field label="Medicine" htmlFor={`m-${it.id}`} className="sm:col-span-4">
                          <Combobox id={`m-${it.id}`} value={it.remedyId || null} onValueChange={(v) => setItem(it.id, { remedyId: v ?? "" })} options={remedyOptions} placeholder="Search materia medica…" />
                        </Field>
                        <Field label="Potency" htmlFor={`p-${it.id}`} className="sm:col-span-2">
                          <SimpleSelect id={`p-${it.id}`} value={it.potency} onValueChange={(v) => setItem(it.id, { potency: v })} options={opts([...new Set([...(remedy?.potencies ?? []), ...POTENCIES])])} />
                        </Field>
                        <Field label="Dosage" htmlFor={`d-${it.id}`} className="sm:col-span-2">
                          <SimpleSelect id={`d-${it.id}`} value={it.dosage} onValueChange={(v) => setItem(it.id, { dosage: v })} options={opts(DOSAGES)} />
                        </Field>
                        <Field label="Frequency" htmlFor={`f-${it.id}`} className="sm:col-span-2">
                          <SimpleSelect id={`f-${it.id}`} value={it.frequency} onValueChange={(v) => setItem(it.id, { frequency: v })} options={opts(FREQUENCIES)} />
                        </Field>
                        <Field label="Duration" htmlFor={`du-${it.id}`} className="sm:col-span-2">
                          <SimpleSelect id={`du-${it.id}`} value={it.duration} onValueChange={(v) => setItem(it.id, { duration: v })} options={opts(DURATIONS)} />
                        </Field>
                        <Field label="Instructions" htmlFor={`i-${it.id}`} className="sm:col-span-6">
                          <Input id={`i-${it.id}`} value={it.instructions ?? ""} onChange={(e) => setItem(it.id, { instructions: e.target.value })} placeholder="e.g. Dissolve in half a cup of water" />
                        </Field>
                      </div>
                      {remedy ? <p className="mt-3 text-xs text-muted-foreground">Usual potencies: {remedy.potencies.join(", ")} · {remedy.keynotes[0]}</p> : null}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Advice & follow-up" />
            <CardContent className="space-y-4">
              <Field label="Advice" htmlFor="rx-advice">
                <Textarea id="rx-advice" rows={3} value={draft.advice} onChange={(e) => set({ advice: e.target.value })} />
              </Field>
              <div className="flex flex-wrap gap-1.5" aria-label="Advice snippets">
                {ADVICE_SNIPPETS.map((s) => (
                  <Button key={s} variant="outline" size="xs" onClick={() => set({ advice: draft.advice.includes(s) ? draft.advice : `${draft.advice}\n${s}`.trim() })}>
                    <Plus /> {s.split(" ").slice(0, 4).join(" ")}…
                  </Button>
                ))}
              </div>
              <Field label="Diet & regimen" htmlFor="rx-diet">
                <Textarea id="rx-diet" rows={2} value={draft.diet ?? ""} onChange={(e) => set({ diet: e.target.value })} placeholder="Optional" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[220px_1fr] sm:items-end">
                <Field label="Follow-up date" htmlFor="rx-fu">
                  <Input id="rx-fu" type="date" value={draft.followUpDate ?? ""} onChange={(e) => set({ followUpDate: e.target.value || undefined })} />
                </Field>
                <div className="flex flex-wrap gap-1.5">
                  {[7, 14, 21, 30].map((d) => (
                    <Button key={d} variant="outline" size="sm" onClick={() => set({ followUpDate: toISODate(addDays(new Date(draft.date), d)) })}>
                      +{d} days
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </fieldset>

        <aside aria-label="Live prescription preview" className="hidden xl:block">
          <div className="sticky top-24 space-y-3">
            <div className="flex items-center justify-between">
              <p className="label-caps">Live preview</p>
              <Button variant="ghost" size="xs" onClick={() => setPreview(true)}>
                <Eye /> Full size
              </Button>
            </div>
            <div className="rounded-2xl border bg-muted/60 p-4">
              <PrescriptionSheet rx={draft} patient={patient} doctor={settings.doctor} remedies={remedies} className="print:hidden" />
            </div>
          </div>
        </aside>
      </div>

      <Dialog
        open={preview}
        onOpenChange={setPreview}
        size="xl"
        title="Print layout preview"
        description="A4 portrait. Use “Save as PDF” in the print dialog to export."
        footer={
          <>
            <Button variant="outline" onClick={() => window.print()}>
              <FileDown /> Save as PDF
            </Button>
            <Button onClick={() => window.print()}>
              <Printer /> Print
            </Button>
          </>
        }
      >
        <div className="max-h-[70vh] overflow-y-auto rounded-xl bg-muted/60 p-4 sm:p-6">
          <PrescriptionSheet rx={draft} patient={patient} doctor={settings.doctor} remedies={remedies} />
        </div>
      </Dialog>
    </div>
  );
}

/** Remount per prescription so local form state always matches the record being edited. */
export default function PrescriptionBuilderRoute() {
  const { id } = useParams();
  return <PrescriptionBuilder key={id ?? "new"} />;
}
