import { Activity, CalendarCheck, Clock, Repeat, Users } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { BarList, ColumnChart, GroupedColumns, TrendChart } from "@/components/charts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { average, dailyCounts, diseaseDistribution, durationHistogram, medicineUsage, percentChange, startOfWeek } from "@/domain/analytics";
import { addDays, ageFrom, formatShortDate, toISODate } from "@/lib/format";
import { useCollection, useLookup } from "@/store/store";

const Fallback = ({ h = 240 }: { h?: number }) => <Skeleton className="w-full rounded-xl" style={{ height: h }} />;

export default function AnalyticsPage() {
  const [days, setDays] = useState<"30" | "60" | "90">("60");
  const consultations = useCollection("consultations");
  const prescriptions = useCollection("prescriptions");
  const followUps = useCollection("followUps");
  const patients = useLookup("patients");
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");

  const a = useMemo(() => {
    const n = Number(days);
    const now = new Date();
    const from = addDays(now, -n);
    const prevFrom = addDays(now, -2 * n);
    const cur = consultations.filter((c) => new Date(c.date) >= from);
    const prev = consultations.filter((c) => new Date(c.date) >= prevFrom && new Date(c.date) < from);
    const rx = prescriptions.filter((p) => new Date(p.date) >= from);

    // New vs returning per week
    const firstVisit = new Map<string, string>();
    for (const c of [...consultations].sort((x, y) => x.date.localeCompare(y.date))) if (!firstVisit.has(c.patientId)) firstVisit.set(c.patientId, c.date);
    const weeks = Math.ceil(n / 7);
    const ws = startOfWeek(now);
    const newVsReturning = Array.from({ length: weeks }, (_, i) => {
      const start = addDays(ws, -7 * (weeks - 1 - i));
      const end = addDays(start, 7);
      const inWeek = consultations.filter((c) => new Date(c.date) >= start && new Date(c.date) < end);
      const fresh = inWeek.filter((c) => firstVisit.get(c.patientId) === c.date).length;
      return { label: formatShortDate(start), new: fresh, returning: inWeek.length - fresh };
    });

    const seen = new Set(cur.map((c) => c.patientId));
    const ages = [...seen].map((id) => patients.get(id)).filter(Boolean).map((p) => ageFrom(p!.dob));
    const ageBands = [
      ["0–17", (x: number) => x < 18],
      ["18–34", (x: number) => x >= 18 && x < 35],
      ["35–49", (x: number) => x >= 35 && x < 50],
      ["50–64", (x: number) => x >= 50 && x < 65],
      ["65+", (x: number) => x >= 65],
    ] as const;
    const ageDist = ageBands.map(([label, f]) => ({ label, value: ages.filter(f).length }));
    const peakAge = [...ageDist].sort((x, y) => y.value - x.value)[0]?.label;

    const genders = new Map<string, number>();
    for (const id of seen) {
      const g = patients.get(id)?.gender ?? "other";
      genders.set(g, (genders.get(g) ?? 0) + 1);
    }

    const today = toISODate(now);
    const dueFu = followUps.filter((f) => f.date >= toISODate(from) && f.date <= today);
    const adherence = dueFu.length ? Math.round((dueFu.filter((f) => f.status === "done").length / dueFu.length) * 100) : 0;

    return {
      total: cur.length,
      delta: percentChange(cur.length, prev.length),
      uniquePatients: seen.size,
      avgDuration: Math.round(average(cur.map((c) => c.durationMin))),
      prevDuration: Math.round(average(prev.map((c) => c.durationMin))),
      revisitRate: seen.size ? Math.round(((cur.length - seen.size) / cur.length) * 100) : 0,
      adherence,
      daily: dailyCounts(consultations, n),
      newVsReturning,
      ageDist,
      peakAge,
      gender: [...genders.entries()].map(([label, value]) => ({ label: label[0]!.toUpperCase() + label.slice(1), value })).sort((x, y) => y.value - x.value),
      caseType: [
        { label: "Chronic", value: cur.filter((c) => c.caseType === "chronic").length },
        { label: "Acute", value: cur.filter((c) => c.caseType === "acute").length },
      ],
      diseases: diseaseDistribution(cur, diseases, 8),
      medicines: medicineUsage(rx, remedies, 8),
      durations: durationHistogram(cur),
    };
  }, [days, consultations, prescriptions, followUps, patients, remedies, diseases]);

  const durationDelta = a.avgDuration - a.prevDuration;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Trends across consultations, patients and prescribing."
        actions={
          <Tabs value={days} onValueChange={(v) => setDays(v as typeof days)}>
            <TabsList aria-label="Time range">
              <TabsTrigger standalone value="30">30 days</TabsTrigger>
              <TabsTrigger standalone value="60">60 days</TabsTrigger>
              <TabsTrigger standalone value="90">90 days</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Key indicators">
        <StatCard label="Consultations" value={a.total} icon={Activity} tone="secondary" delta={{ value: `${Math.abs(a.delta)}%`, positive: a.delta >= 0 }} footnote="vs previous period" />
        <StatCard label="Unique patients" value={a.uniquePatients} icon={Users} />
        <StatCard label="Avg. duration" value={`${a.avgDuration}m`} icon={Clock} tone="neutral" footnote={a.prevDuration ? `${durationDelta >= 0 ? "+" : ""}${durationDelta} min vs previous` : undefined} />
        <StatCard label="Revisit rate" value={`${a.revisitRate}%`} icon={Repeat} tone="primary" footnote="Visits from returning patients" />
        <StatCard label="Follow-up adherence" value={`${a.adherence}%`} icon={CalendarCheck} tone={a.adherence >= 70 ? "primary" : "warning"} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Daily consultations" description={`Last ${days} days`} />
          <CardContent>
            <Suspense fallback={<Fallback />}>
              <TrendChart data={a.daily} label="Consultations per day" unit="consultations" slot={2} curve="linear" />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Case mix" description="Acute vs chronic" />
          <CardContent>
            <Suspense fallback={<Fallback h={160} />}>
              <BarList data={a.caseType} label="Consultations by case type" unit="consultations" slot={4} />
            </Suspense>
            <div className="mt-4 border-t pt-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Patients by gender</p>
              <Suspense fallback={<Fallback h={120} />}>
                <BarList data={a.gender} label="Patients by gender" unit="patients" slot={5} />
              </Suspense>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="New vs returning patients" description="Consultations per week" />
          <CardContent>
            <Suspense fallback={<Fallback />}>
              <GroupedColumns
                data={a.newVsReturning}
                label="New and returning patient consultations per week"
                series={[
                  { key: "returning", name: "Returning", slot: 1 },
                  { key: "new", name: "New", slot: 2 },
                ]}
              />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Age distribution" description="Patients seen in period" />
          <CardContent>
            <Suspense fallback={<Fallback h={240} />}>
              <ColumnChart data={a.ageDist} label="Patients by age band" unit="patients" highlight={a.peakAge} slot={2} />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Top conditions" />
          <CardContent>
            <Suspense fallback={<Fallback />}>
              <BarList data={a.diseases} label="Diagnoses by condition" unit="cases" slot={1} />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Most prescribed remedies" />
          <CardContent>
            <Suspense fallback={<Fallback />}>
              <BarList data={a.medicines} label="Prescriptions by remedy" unit="prescriptions" slot={2} />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Consultation length" description="Distribution in minutes" />
          <CardContent>
            <Suspense fallback={<Fallback />}>
              <ColumnChart data={a.durations} label="Consultations by duration" unit="consultations" highlight={[...a.durations].sort((x, y) => y.value - x.value)[0]?.label} />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
