import { CalendarCheck, CalendarRange, Download, FileBarChart, FileSignature, Printer, Stethoscope, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SimpleSelect } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { average } from "@/domain/analytics";
import { addDays, ageFrom, formatDate, toISODate } from "@/lib/format";
import { downloadFile, toCsv } from "@/lib/export";
import { useAppState, useCollection, useLookup } from "@/store/store";

const RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
] as const;

type Range = (typeof RANGES)[number]["value"];

function ReportTable({ title, description, headers, rows, filename }: { title: string; description: string; headers: string[]; rows: (string | number)[][]; filename: string }) {
  return (
    <Card className="overflow-hidden break-inside-avoid">
      <CardHeader
        title={title}
        description={description}
        action={
          <Button variant="outline" size="sm" className="print:hidden" onClick={() => downloadFile(filename, toCsv(headers, rows), "text/csv")} disabled={!rows.length}>
            <Download /> CSV
          </Button>
        }
      />
      {rows.length ? (
        <div className="max-h-96 overflow-y-auto focus-visible:ring-inset print:max-h-none" tabIndex={0} role="region" aria-label={`${title} table`}>
          <Table>
            <TableHeader>
              <tr>
                {headers.map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </tr>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i}>
                  {r.map((c, j) => (
                    <TableCell key={j} className="tabular">
                      {c}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <CardContent>
          <EmptyState compact title="No records in this period" />
        </CardContent>
      )}
    </Card>
  );
}

export default function ReportsPage() {
  const [range, setRange] = useState<Range>("30");
  const doctor = useAppState((s) => s.settings.doctor);
  const patients = useCollection("patients");
  const patientMap = useLookup("patients");
  const consultations = useCollection("consultations");
  const prescriptions = useCollection("prescriptions");
  const followUps = useCollection("followUps");
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");

  const r = useMemo(() => {
    const from = toISODate(addDays(new Date(), -Number(range)));
    const inRange = (d: string) => d.slice(0, 10) >= from;
    const cons = consultations.filter((c) => inRange(c.date) && c.status === "completed").sort((a, b) => b.date.localeCompare(a.date));
    const rx = prescriptions.filter((p) => inRange(p.date)).sort((a, b) => b.date.localeCompare(a.date));
    const newPatients = patients.filter((p) => inRange(p.createdAt));
    const fu = followUps.filter((f) => inRange(f.date) && f.date <= toISODate(new Date()));
    const done = fu.filter((f) => f.status === "done").length;
    return {
      from,
      cons,
      rx,
      newPatients,
      fu,
      adherence: fu.length ? Math.round((done / fu.length) * 100) : 0,
      avgDuration: Math.round(average(cons.map((c) => c.durationMin))),
    };
  }, [range, consultations, prescriptions, patients, followUps]);

  return (
    <div className="print-flow space-y-6">
      <PageHeader
        className="print:hidden"
        title="Reports"
        description="Practice registers for audit and record-keeping. Export to CSV or print."
        actions={
          <>
            <SimpleSelect aria-label="Report period" className="w-44" value={range} onValueChange={setRange} options={RANGES} />
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> Print report
            </Button>
          </>
        }
      />

      <div className="hidden print:block">
        <p className="text-lg font-semibold">{doctor.clinicName} — Practice report</p>
        <p className="text-sm">
          {formatDate(r.from)} to {formatDate(new Date())} · {doctor.name}
        </p>
      </div>

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarRange className="size-4" aria-hidden /> {formatDate(r.from)} – {formatDate(new Date())}
      </p>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        <StatCard label="Consultations" value={r.cons.length} icon={Stethoscope} tone="secondary" footnote={`${r.avgDuration} min average`} />
        <StatCard label="New patients" value={r.newPatients.length} icon={Users} />
        <StatCard label="Prescriptions" value={r.rx.length} icon={FileSignature} tone="primary" footnote={`${r.rx.filter((p) => p.status === "active").length} still active`} />
        <StatCard label="Follow-up adherence" value={`${r.adherence}%`} icon={CalendarCheck} tone={r.adherence >= 70 ? "primary" : "warning"} footnote={`${r.fu.length} follow-ups due in period`} />
      </section>

      <ReportTable
        title="Consultation register"
        description="Completed consultations with diagnosis and remedy"
        filename={`consultations-${r.from}.csv`}
        headers={["Date", "Patient", "Complaint", "Diagnosis", "Remedy", "Minutes"]}
        rows={r.cons.map((c) => [formatDate(c.date), patientMap.get(c.patientId)?.name ?? "—", c.chiefComplaint, c.diagnosisIds.map((d) => diseases.get(d)?.name).join("; "), c.chosenRemedyId ? remedies.get(c.chosenRemedyId)?.name ?? "" : "", c.durationMin])}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <ReportTable
          title="Prescription register"
          description="Medicines dispensed"
          filename={`prescriptions-${r.from}.csv`}
          headers={["Date", "Patient", "Medicines", "Status"]}
          rows={r.rx.map((p) => [formatDate(p.date), patientMap.get(p.patientId)?.name ?? "—", p.items.map((i) => `${remedies.get(i.remedyId)?.abbreviation ?? i.remedyId} ${i.potency}`).join("; "), p.status])}
        />
        <ReportTable
          title="New patient register"
          description="Patients registered in the period"
          filename={`new-patients-${r.from}.csv`}
          headers={["Registered", "Name", "Age", "Gender", "Phone"]}
          rows={r.newPatients.map((p) => [formatDate(p.createdAt), p.name, ageFrom(p.dob), p.gender, p.phone])}
        />
      </div>
      <ReportTable
        title="Follow-up compliance"
        description="Scheduled reviews that fell due in the period"
        filename={`follow-ups-${r.from}.csv`}
        headers={["Due", "Patient", "Reason", "Status"]}
        rows={r.fu.map((f) => [formatDate(f.date), patientMap.get(f.patientId)?.name ?? "—", f.reason, f.status])}
      />
      <p className="flex items-center gap-2 text-xs text-subtle print:hidden">
        <FileBarChart className="size-3.5" aria-hidden /> Reports are generated on this device from local records <Badge tone="outline">works offline</Badge>
      </p>
    </div>
  );
}
