import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Check,
  Droplet,
  FilePlus2,
  FileSignature,
  FileText,
  ImageIcon,
  Mail,
  MapPin,
  Paperclip,
  Pencil,
  Phone,
  Stethoscope,
  Trash2,
  TriangleAlert,
  Upload,
  UserX,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Timeline, type TimelineEntry } from "@/components/ui/timeline";
import { toast } from "@/components/ui/toast";
import type { Attachment } from "@/domain/types";
import { ageFrom, formatDate, formatDateTime, toISODate } from "@/lib/format";
import { remove, upsert, useCollection, useLookup, useRecord } from "@/store/store";
import { FollowUpDialog } from "./follow-up-dialog";
import { PatientFormDialog } from "./patient-form-dialog";

const MAX_EMBED = 750_000;
const fileSize = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`);
const categoryOf = (mime: string): Attachment["category"] => (mime.startsWith("image/") ? "photo" : mime === "application/pdf" ? "lab" : "document");

function InfoRow({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value?: string }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
      <div className="min-w-0">
        <p className="text-xs text-subtle">{label}</p>
        <p className="break-words text-sm font-medium">{value || "—"}</p>
      </div>
    </div>
  );
}

export default function PatientDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const patient = useRecord("patients", id);
  const consultations = useCollection("consultations");
  const prescriptions = useCollection("prescriptions");
  const followUps = useCollection("followUps");
  const attachments = useCollection("attachments");
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");
  const [editing, setEditing] = useState(false);
  const [fuOpen, setFuOpen] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const data = useMemo(() => {
    const visits = consultations.filter((c) => c.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
    const rx = prescriptions.filter((p) => p.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
    const fu = followUps.filter((f) => f.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
    const files = attachments.filter((a) => a.patientId === id);
    return { visits, rx, fu, files };
  }, [consultations, prescriptions, followUps, attachments, id]);

  const timeline: TimelineEntry[] = useMemo(() => {
    const items: (TimelineEntry & { at: string })[] = [
      ...data.visits.map((c) => ({
        id: c.id,
        at: c.date,
        icon: Stethoscope,
        tone: "secondary" as const,
        title: <Link to={`/consultation/${c.id}`} className="hover:text-primary hover:underline">Consultation · {c.chiefComplaint}</Link>,
        meta: formatDateTime(c.date),
        body: c.diagnosisIds.map((d) => diseases.get(d)?.name).filter(Boolean).join(", ") || undefined,
      })),
      ...data.rx.map((p) => ({
        id: p.id,
        at: p.date,
        icon: FileSignature,
        tone: "primary" as const,
        title: <Link to={`/prescriptions/${p.id}`} className="hover:text-primary hover:underline">Prescription issued</Link>,
        meta: formatDateTime(p.date),
        body: p.items.map((i) => `${remedies.get(i.remedyId)?.name ?? i.remedyId} ${i.potency}`).join(", "),
      })),
      ...data.fu.map((f) => ({
        id: f.id,
        at: `${f.date}T08:00:00`,
        icon: CalendarClock,
        tone: (f.status === "missed" ? "destructive" : "warning") as TimelineEntry["tone"],
        title: `Follow-up ${f.status === "done" ? "completed" : f.status === "missed" ? "missed" : "scheduled"}`,
        meta: formatDate(f.date),
        body: f.reason,
      })),
      ...data.files.map((a) => ({ id: a.id, at: a.createdAt, icon: Paperclip, tone: "neutral" as const, title: `Attachment added: ${a.name}`, meta: formatDateTime(a.createdAt) })),
    ];
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [data, remedies, diseases]);

  if (!patient) {
    return <EmptyState icon={UserX} title="Patient not found" description="This record may have been removed." action={<Button onClick={() => navigate("/patients")}>Back to patients</Button>} />;
  }

  const today = toISODate(new Date());
  const nextFu = data.fu.filter((f) => f.status === "pending" && f.date >= today).at(-1);
  const activeRx = data.rx.find((p) => p.status === "active");

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    for (const file of files) {
      const dataUrl =
        file.size <= MAX_EMBED
          ? await new Promise<string>((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result));
              r.readAsDataURL(file);
            })
          : undefined;
      upsert("attachments", { patientId: id, name: file.name, mime: file.type || "application/octet-stream", size: file.size, category: categoryOf(file.type), dataUrl });
    }
    if (files.length) toast.success(`${files.length} file(s) attached`, { description: files.some((f) => f.size > MAX_EMBED) ? "Large files are stored as references only." : "Available offline." });
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate("/patients")}>
        <ArrowLeft /> Patients
      </Button>

      <Card className="p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={patient.name} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{patient.name}</h1>
                <Badge tone={patient.status === "active" ? "success" : "neutral"} dot>
                  {patient.status}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {ageFrom(patient.dob)} years · {patient.gender} · Born {formatDate(patient.dob)} · Patient since {formatDate(patient.createdAt)}
              </p>
              {patient.allergies.length ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-destructive-soft px-2 py-1 text-xs font-medium text-destructive-text">
                  <TriangleAlert className="size-3.5" aria-hidden /> Allergies: {patient.allergies.join(", ")}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </Button>
            <Button variant="outline" onClick={() => setFuOpen(true)}>
              <CalendarPlus /> Follow-up
            </Button>
            <Button variant="outline" onClick={() => navigate(`/prescriptions/new?patient=${id}`)}>
              <FilePlus2 /> Prescription
            </Button>
            <Button onClick={() => navigate(`/consultation/new?patient=${id}`)}>
              <Stethoscope /> Start consultation
            </Button>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4">
          {[
            ["Total visits", String(data.visits.length)],
            ["Last visit", data.visits[0] ? formatDate(data.visits[0].date) : "—"],
            ["Next follow-up", nextFu ? formatDate(nextFu.date) : "Not scheduled"],
            ["Current remedy", activeRx ? activeRx.items.map((i) => `${remedies.get(i.remedyId)?.abbreviation ?? i.remedyId} ${i.potency}`).join(", ") : "—"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-subtle">{k}</dt>
              <dd className="tabular mt-1 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="visits">Visits ({data.visits.length})</TabsTrigger>
          <TabsTrigger value="prescriptions">Prescriptions ({data.rx.length})</TabsTrigger>
          <TabsTrigger value="attachments">Attachments ({data.files.length})</TabsTrigger>
          <TabsTrigger value="followups">Follow-ups ({data.fu.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader title="Contact" />
            <CardContent className="divide-y">
              <InfoRow icon={Phone} label="Phone" value={patient.phone} />
              <InfoRow icon={Mail} label="Email" value={patient.email} />
              <InfoRow icon={MapPin} label="Address" value={patient.address} />
              <InfoRow icon={Droplet} label="Blood group" value={patient.bloodGroup} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Clinical background" />
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="label-caps mb-1.5">Constitution</p>
                <p>{patient.constitution || "Not recorded"}</p>
              </div>
              <div>
                <p className="label-caps mb-1.5">Chronic conditions</p>
                <div className="flex flex-wrap gap-1.5">
                  {patient.chronicConditions.length ? patient.chronicConditions.map((c) => <Badge key={c} tone="secondary">{c}</Badge>) : <span className="text-subtle">None</span>}
                </div>
              </div>
              <div>
                <p className="label-caps mb-1.5">Family history</p>
                <p className="text-muted-foreground">{patient.familyHistory || "Not recorded"}</p>
              </div>
              <div>
                <p className="label-caps mb-1.5">Occupation</p>
                <p>{patient.occupation || "—"}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Recent timeline" action={<Badge>{timeline.length} events</Badge>} />
            <CardContent>{timeline.length ? <Timeline items={timeline.slice(0, 4)} /> : <EmptyState compact title="No history yet" />}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card className="p-6">{timeline.length ? <Timeline items={timeline} /> : <EmptyState title="No history yet" />}</Card>
        </TabsContent>

        <TabsContent value="visits" className="space-y-3">
          {data.visits.length === 0 ? <EmptyState icon={Stethoscope} title="No visits yet" action={<Button onClick={() => navigate(`/consultation/new?patient=${id}`)}>Start consultation</Button>} /> : null}
          {data.visits.map((c) => (
            <Link key={c.id} to={`/consultation/${c.id}`} className="block">
              <Card className="flex flex-col gap-3 p-4 transition-shadow hover:shadow-md sm:flex-row sm:items-center">
                <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-secondary-soft text-secondary">
                  <span className="text-2xs font-semibold uppercase">{new Date(c.date).toLocaleString("en", { month: "short" })}</span>
                  <span className="tabular text-sm font-bold leading-none">{new Date(c.date).getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.chiefComplaint}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.caseType === "acute" ? "Acute" : "Chronic"} · {c.durationMin} min · {c.symptoms.length} symptoms
                    {c.chosenRemedyId ? ` · ${remedies.get(c.chosenRemedyId)?.name}` : ""}
                  </p>
                </div>
                <Badge tone={c.status === "completed" ? "success" : "warning"} dot>
                  {c.status === "completed" ? "Completed" : "Draft"}
                </Badge>
              </Card>
            </Link>
          ))}
        </TabsContent>

        <TabsContent value="prescriptions" className="space-y-3">
          {data.rx.length === 0 ? <EmptyState icon={FileSignature} title="No prescriptions yet" /> : null}
          {data.rx.map((p) => (
            <Link key={p.id} to={`/prescriptions/${p.id}`} className="block">
              <Card className="p-4 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">{formatDate(p.date)}</p>
                  <Badge tone={p.status === "active" ? "success" : p.status === "cancelled" ? "destructive" : "neutral"} dot>
                    {p.status}
                  </Badge>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {p.items.map((i) => (
                    <li key={i.id} className="flex flex-wrap gap-x-2 text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {remedies.get(i.remedyId)?.name} {i.potency}
                      </span>
                      · {i.dosage} · {i.frequency} · {i.duration}
                    </li>
                  ))}
                </ul>
              </Card>
            </Link>
          ))}
        </TabsContent>

        <TabsContent value="attachments">
          <Card>
            <CardHeader
              title="Attachments"
              description="Lab reports, imaging and photos. Files under 750 KB are stored for offline access."
              action={
                <>
                  <input ref={fileRef} type="file" multiple className="sr-only" onChange={onFiles} accept="image/*,application/pdf" aria-label="Upload attachments" />
                  <Button size="sm" onClick={() => fileRef.current?.click()}>
                    <Upload /> Upload
                  </Button>
                </>
              }
            />
            <CardContent>
              {data.files.length === 0 ? (
                <EmptyState compact icon={Paperclip} title="No attachments" description="Upload lab reports, X-rays or photos." />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {data.files.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 rounded-xl border p-3">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-subtle">
                        {a.mime.startsWith("image/") ? <ImageIcon className="size-5" aria-hidden /> : <FileText className="size-5" aria-hidden />}
                      </span>
                      <div className="min-w-0 flex-1">
                        {a.dataUrl ? (
                          <a href={a.dataUrl} download={a.name} className="block truncate text-sm font-medium hover:text-primary hover:underline">
                            {a.name}
                          </a>
                        ) : (
                          <p className="truncate text-sm font-medium">{a.name}</p>
                        )}
                        <p className="text-xs text-subtle">
                          {a.category} · {fileSize(a.size)} · {formatDate(a.createdAt)}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${a.name}`} onClick={() => remove("attachments", a.id)}>
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="followups">
          <Card>
            <CardHeader title="Follow-ups" action={<Button size="sm" onClick={() => setFuOpen(true)}><CalendarPlus /> Schedule</Button>} />
            <CardContent className="space-y-2">
              {data.fu.length === 0 ? <EmptyState compact icon={CalendarClock} title="No follow-ups" /> : null}
              {data.fu.map((f) => (
                <div key={f.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <CalendarClock className="size-4 text-subtle" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{formatDate(f.date)}</p>
                    <p className="text-xs text-muted-foreground">{f.reason}</p>
                  </div>
                  <Badge tone={f.status === "done" ? "success" : f.status === "missed" ? "destructive" : "secondary"} dot>
                    {f.status}
                  </Badge>
                  {f.status !== "done" ? (
                    <Button variant="outline" size="xs" onClick={() => upsert("followUps", { ...f, status: "done" })}>
                      <Check /> Done
                    </Button>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" className="text-destructive-text hover:bg-destructive-soft hover:text-destructive-text" onClick={() => setConfirmArchive(true)}>
          <UserX /> {patient.status === "active" ? "Mark inactive" : "Reactivate"}
        </Button>
      </div>

      <PatientFormDialog open={editing} onOpenChange={setEditing} patient={patient} />
      <FollowUpDialog open={fuOpen} onOpenChange={setFuOpen} patientId={id} />
      <Dialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        size="sm"
        title={patient.status === "active" ? "Mark patient inactive?" : "Reactivate patient?"}
        description="The record and its history are kept. You can change this at any time."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmArchive(false)}>
              Cancel
            </Button>
            <Button
              variant={patient.status === "active" ? "destructive" : "primary"}
              onClick={() => {
                upsert("patients", { ...patient, status: patient.status === "active" ? "inactive" : "active" });
                setConfirmArchive(false);
              }}
            >
              Confirm
            </Button>
          </>
        }
      />
    </div>
  );
}
