import { CalendarDays, FileSignature, History, Stethoscope, TriangleAlert, UserRoundSearch } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { EmptyState } from "@/components/ui/states";
import type { Consultation, Patient } from "@/domain/types";
import { ageFrom, formatDate } from "@/lib/format";
import { useCollection, useLookup } from "@/store/store";

export function PatientPanel({ patient, consultation, onPickPatient }: { patient?: Patient; consultation: Consultation; onPickPatient: (id: string) => void }) {
  const patients = useCollection("patients");
  const consultations = useCollection("consultations");
  const prescriptions = useCollection("prescriptions");
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");

  const history = useMemo(() => {
    if (!patient) return { visits: [], rx: [] };
    return {
      visits: consultations.filter((c) => c.patientId === patient.id && c.id !== consultation.id).sort((a, b) => b.date.localeCompare(a.date)),
      rx: prescriptions.filter((p) => p.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [patient, consultations, prescriptions, consultation.id]);

  if (!patient) {
    return (
      <div className="space-y-4 p-5">
        <EmptyState compact icon={UserRoundSearch} title="Select a patient" description="Choose who this consultation is for." />
        <Combobox value={null} onValueChange={(v) => v && onPickPatient(v)} options={patients.map((p) => ({ value: p.id, label: p.name, description: `${ageFrom(p.dob)} y · ${p.phone}` }))} placeholder="Search patients…" aria-label="Select patient" />
        <p className="text-center text-xs text-subtle">
          New patient? <Link to="/patients?new=1" className="font-medium text-secondary hover:underline">Register first</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={patient.name} size="md" />
        <div className="min-w-0">
          <Link to={`/patients/${patient.id}`} className="block truncate font-semibold hover:text-primary">
            {patient.name}
          </Link>
          <p className="text-xs text-muted-foreground">
            {ageFrom(patient.dob)} y · {patient.gender} · {patient.bloodGroup ?? "—"}
          </p>
        </div>
      </div>
      {patient.allergies.length ? (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-destructive-soft px-2.5 py-1.5 text-xs font-medium text-destructive-text" role="note">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> Allergic to {patient.allergies.join(", ")}
        </p>
      ) : null}
      <dl className="grid grid-cols-2 gap-3 py-4 text-xs">
        <div>
          <dt className="text-subtle">Visits</dt>
          <dd className="tabular font-semibold">{history.visits.length + 1}</dd>
        </div>
        <div>
          <dt className="text-subtle">Constitution</dt>
          <dd className="font-semibold">{patient.constitution ?? "—"}</dd>
        </div>
      </dl>

      <Accordion type="multiple" defaultValue={["history", "visits", "rx"]}>
        <AccordionItem value="history">
          <AccordionTrigger>
            <span className="flex items-center gap-2">
              <History className="size-4 text-subtle" aria-hidden /> Medical history
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {patient.chronicConditions.length ? patient.chronicConditions.map((c) => <Badge key={c} tone="secondary">{c}</Badge>) : <span className="text-xs">No chronic conditions recorded</span>}
            </div>
            {patient.familyHistory ? <p className="text-xs leading-relaxed">{patient.familyHistory}</p> : null}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="visits">
          <AccordionTrigger>
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4 text-subtle" aria-hidden /> Visit timeline
              <Badge>{history.visits.length}</Badge>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            {history.visits.length === 0 ? <p className="text-xs">First visit.</p> : null}
            <ol className="relative space-y-3 border-l pl-4">
              {history.visits.slice(0, 6).map((v) => (
                <li key={v.id} className="relative">
                  <span className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-surface bg-secondary" aria-hidden />
                  <Link to={`/consultation/${v.id}`} className="block text-xs hover:text-foreground">
                    <span className="block font-medium text-foreground">{formatDate(v.date)}</span>
                    <span className="block">{v.chiefComplaint}</span>
                    <span className="block text-subtle">
                      {v.diagnosisIds.map((d) => diseases.get(d)?.name).join(", ")}
                      {v.chosenRemedyId ? ` → ${remedies.get(v.chosenRemedyId)?.abbreviation}` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="rx">
          <AccordionTrigger>
            <span className="flex items-center gap-2">
              <FileSignature className="size-4 text-subtle" aria-hidden /> Previous prescriptions
              <Badge>{history.rx.length}</Badge>
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-2">
            {history.rx.length === 0 ? <p className="text-xs">None.</p> : null}
            {history.rx.slice(0, 5).map((p) => (
              <Link key={p.id} to={`/prescriptions/${p.id}`} className="block rounded-lg border bg-surface p-2.5 text-xs hover:border-input">
                <span className="flex items-center justify-between">
                  <span className="font-medium text-foreground">{formatDate(p.date)}</span>
                  <Badge tone={p.status === "active" ? "success" : "neutral"}>{p.status}</Badge>
                </span>
                {p.items.map((i) => (
                  <span key={i.id} className="mt-1 block">
                    {remedies.get(i.remedyId)?.name} {i.potency} · {i.frequency}
                  </span>
                ))}
              </Link>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <p className="flex items-center gap-1.5 pt-3 text-2xs text-subtle">
        <Stethoscope className="size-3" aria-hidden /> Started {formatDate(consultation.createdAt)}
      </p>
    </div>
  );
}
