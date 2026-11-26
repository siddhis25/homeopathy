import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpenText,
  CalendarClock,
  ClipboardList,
  CloudUpload,
  FilePlus2,
  FileSignature,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  UserPlus,
  Users,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ui } from "@/app/ui-store";
import { BarList, ColumnChart, TrendChart } from "@/components/charts";
import { startManualSync, useSyncLabel } from "@/components/sync/sync-indicator";
import { useNow } from "@/components/sync/use-sync-status";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Timeline, type TimelineEntry } from "@/components/ui/timeline";
import { average, diseaseDistribution, durationHistogram, medicineUsage, percentChange, startOfWeek, weeklyCounts } from "@/domain/analytics";
import type { ActivityType } from "@/domain/types";
import { addDays, formatLongDate, formatRelative, formatShortDate, formatTime, toISODate } from "@/lib/format";
import { useAppState, useCollection, useLookup } from "@/store/store";

const ChartFallback = ({ h = 240 }: { h?: number }) => <Skeleton className="w-full rounded-xl" style={{ height: h }} />;

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const quickActions: { label: string; description: string; icon: LucideIcon; href?: string; onClick?: () => void; tone: string }[] = [
  { label: "New patient", description: "Register a patient", icon: UserPlus, href: "/patients?new=1", tone: "bg-primary-soft text-primary" },
  { label: "Start consultation", description: "Guided case-taking", icon: Stethoscope, href: "/consultation/new", tone: "bg-secondary-soft text-secondary" },
  { label: "Search knowledge", description: "Materia medica & notes", icon: Search, onClick: () => ui.set({ paletteOpen: true }), tone: "bg-muted text-foreground" },
  { label: "Create prescription", description: "Build & print", icon: FilePlus2, href: "/prescriptions/new", tone: "bg-primary-soft text-primary" },
  { label: "Add symptom", description: "Extend the repertory", icon: Waypoints, href: "/symptoms?new=1", tone: "bg-warning-soft text-warning-foreground" },
  { label: "Add medicine", description: "Materia medica entry", icon: Pill, href: "/medicines?new=1", tone: "bg-secondary-soft text-secondary" },
];

const activityIcons: Record<ActivityType, { icon: LucideIcon; tone: TimelineEntry["tone"] }> = {
  consultation: { icon: Stethoscope, tone: "secondary" },
  prescription: { icon: FileSignature, tone: "primary" },
  knowledge: { icon: BookOpenText, tone: "neutral" },
  followup: { icon: CalendarClock, tone: "warning" },
  patient: { icon: UserPlus, tone: "primary" },
  sync: { icon: RefreshCw, tone: "neutral" },
};

const refHref = (collection: string, id: string) =>
  collection === "consultations" ? `/consultation/${id}` : collection === "prescriptions" ? `/prescriptions/${id}` : collection === "patients" ? `/patients/${id}` : collection === "knowledge" ? `/knowledge/${id}` : undefined;

export default function DashboardPage() {
  const navigate = useNavigate();
  const now = new Date(useNow(60_000));
  const today = toISODate(now);
  const doctor = useAppState((s) => s.settings.doctor);
  const pending = useAppState((s) => s.outbox.length);
  const sync = useSyncLabel();
  const patients = useLookup("patients");
  const consultations = useCollection("consultations");
  const prescriptions = useCollection("prescriptions");
  const followUps = useCollection("followUps");
  const knowledge = useCollection("knowledge");
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");
  const symptomsCount = useCollection("symptoms").length;
  const activity = useCollection("activity");
  const [filter, setFilter] = useState<"all" | ActivityType>("all");

  const stats = useMemo(() => {
    const todays = consultations.filter((c) => c.date.slice(0, 10) === today);
    const weekStart = startOfWeek(now);
    const thisWeek = consultations.filter((c) => new Date(c.date) >= weekStart).length;
    const lastWeek = consultations.filter((c) => {
      const d = new Date(c.date);
      return d >= addDays(weekStart, -7) && d < weekStart;
    }).length;
    const pendingFu = followUps.filter((f) => f.status === "pending");
    const overdue = followUps.filter((f) => f.status === "missed" || (f.status === "pending" && f.date < today)).length;
    return {
      todayPatients: new Set(todays.map((c) => c.patientId)).size,
      todayDone: todays.filter((c) => c.status === "completed").length,
      pendingFollowUps: pendingFu.length,
      overdue,
      activeRx: prescriptions.filter((p) => p.status === "active").length,
      knowledgeEntries: knowledge.filter((k) => k.kind === "article").length + remedies.size + symptomsCount + diseases.size,
      weekDelta: percentChange(thisWeek, lastWeek),
    };
  }, [consultations, followUps, prescriptions, knowledge, remedies, diseases, symptomsCount, today]);

  const charts = useMemo(() => {
    const recent = consultations.filter((c) => new Date(c.date) >= addDays(now, -56));
    const durations = durationHistogram(recent);
    const peak = [...durations].sort((a, b) => b.value - a.value)[0]?.label;
    return {
      trend: weeklyCounts(consultations, 8, now),
      diseases: diseaseDistribution(recent, diseases),
      medicines: medicineUsage(prescriptions, remedies),
      durations,
      peak,
      avgDuration: Math.round(average(recent.map((c) => c.durationMin))),
    };
  }, [consultations, prescriptions, diseases, remedies, today]);

  const upcoming = useMemo(
    () =>
      followUps
        .filter((f) => f.status !== "done" && f.date >= toISODate(addDays(now, -3)))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5),
    [followUps, today],
  );

  const todaysQueue = useMemo(
    () => consultations.filter((c) => c.date.slice(0, 10) === today).sort((a, b) => a.date.localeCompare(b.date)),
    [consultations, today],
  );

  const timeline: TimelineEntry[] = useMemo(
    () =>
      [...activity]
        .filter((a) => filter === "all" || a.type === filter)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8)
        .map((a) => {
          const href = a.ref ? refHref(a.ref.collection, a.ref.id) : undefined;
          const { icon, tone } = activityIcons[a.type];
          return {
            id: a.id,
            icon,
            tone,
            title: href ? (
              <Link to={href} className="hover:text-primary hover:underline">
                {a.title}
              </Link>
            ) : (
              a.title
            ),
            meta: formatRelative(a.createdAt, now.getTime()),
            body: a.description,
          };
        }),
    [activity, filter, today],
  );

  const firstName = doctor.name.replace(/^Dr\.?\s*/i, "").split(" ")[0];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border bg-surface p-6 shadow-sm sm:p-8"
        aria-labelledby="welcome-heading"
      >
        <div className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_60%)]" aria-hidden />
        <div className="absolute -right-20 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="label-caps">{formatLongDate(now)}</p>
            <h1 id="welcome-heading" className="text-3xl font-semibold tracking-tight">
              {greeting(now.getHours())}, Dr. {firstName}
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              {stats.todayPatients ? (
                <>
                  You have <strong className="text-foreground">{stats.todayPatients} patients</strong> today and{" "}
                  <strong className="text-foreground">{upcoming.filter((f) => f.date === today).length} follow-ups</strong> due.
                </>
              ) : (
                "No consultations recorded yet today."
              )}{" "}
              {stats.overdue ? <span className="text-warning-foreground">{stats.overdue} follow-ups need attention.</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="lg" onClick={() => navigate("/patients")}>
              <Users /> Patients
            </Button>
            <Button size="lg" onClick={() => navigate("/consultation/new")}>
              <Stethoscope /> Quick consultation
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Metrics */}
      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard className="xl:col-span-1" label="Today's patients" value={stats.todayPatients} icon={Users} footnote={`${stats.todayDone} consultations completed`} onClick={() => navigate("/patients")} />
        <StatCard label="Pending follow-ups" value={stats.pendingFollowUps} icon={CalendarClock} tone="warning" footnote={stats.overdue ? `${stats.overdue} overdue` : "None overdue"} onClick={() => navigate("/patients?view=followups")} />
        <StatCard label="Active prescriptions" value={stats.activeRx} icon={FileSignature} tone="secondary" onClick={() => navigate("/prescriptions")} />
        <StatCard label="Knowledge entries" value={stats.knowledgeEntries} icon={BookOpenText} tone="neutral" footnote="Remedies, rubrics & articles" onClick={() => navigate("/knowledge")} />
        <StatCard label="Offline queue" value={pending} icon={CloudUpload} tone={pending ? "warning" : "neutral"} footnote={pending ? "Changes waiting to upload" : "Nothing waiting"} />
        <StatCard label="Sync status" value={<span className="text-xl">{sync.label}</span>} icon={sync.icon} tone={sync.tone === "destructive" ? "destructive" : sync.tone === "warning" ? "warning" : "primary"} footnote={sync.detail} onClick={startManualSync} />
      </section>

      {/* Analytics */}
      <section aria-label="Practice analytics" className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Weekly patient trend"
            description="Consultations per week, last 8 weeks"
            action={
              <Badge tone={stats.weekDelta >= 0 ? "success" : "destructive"}>
                {stats.weekDelta >= 0 ? "+" : ""}
                {stats.weekDelta}% vs last week
              </Badge>
            }
          />
          <CardContent>
            <Suspense fallback={<ChartFallback />}>
              <TrendChart data={charts.trend} label="Consultations per week" unit="consultations" />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Consultation duration" description="Last 8 weeks" />
          <CardContent>
            <p className="tabular text-3xl font-semibold tracking-tight">
              {charts.avgDuration}
              <span className="ml-1 text-base font-normal text-muted-foreground">min average</span>
            </p>
            <div className="mt-4">
              <Suspense fallback={<ChartFallback h={168} />}>
                <ColumnChart data={charts.durations} label="Consultations by duration" unit="consultations" highlight={charts.peak} height={168} />
              </Suspense>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Disease distribution" description="Diagnoses, last 8 weeks" />
          <CardContent>
            <Suspense fallback={<ChartFallback h={200} />}>
              {charts.diseases.length ? <BarList data={charts.diseases} label="Diagnoses by condition" unit="cases" slot={1} /> : <EmptyState compact title="No diagnoses yet" />}
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Medicine usage" description="Most prescribed remedies" />
          <CardContent>
            <Suspense fallback={<ChartFallback h={200} />}>
              {charts.medicines.length ? <BarList data={charts.medicines} label="Prescriptions by remedy" unit="prescriptions" slot={2} /> : <EmptyState compact title="No prescriptions yet" />}
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Today's queue" description={`${todaysQueue.length} consultations`} action={<Button variant="ghost" size="xs" onClick={() => navigate("/consultation")}>View all <ArrowRight /></Button>} />
          <CardContent className="space-y-1 px-3">
            {todaysQueue.length === 0 ? <EmptyState compact icon={ClipboardList} title="Queue is empty" description="Start a consultation to begin." /> : null}
            {todaysQueue.slice(0, 6).map((c) => {
              const p = patients.get(c.patientId);
              return (
                <Link key={c.id} to={`/consultation/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-muted">
                  <Avatar name={p?.name ?? "?"} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p?.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{c.chiefComplaint}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="tabular text-xs text-subtle">{formatTime(c.date)}</span>
                    <Badge tone={c.status === "completed" ? "success" : "warning"} dot>
                      {c.status === "completed" ? "Done" : "In progress"}
                    </Badge>
                  </span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </section>

      {/* Quick actions + activity */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Quick actions" />
            <CardContent className="grid grid-cols-2 gap-2">
              {quickActions.map((a) => {
                const inner = (
                  <>
                    <span className={`flex size-9 items-center justify-center rounded-lg ${a.tone}`} aria-hidden>
                      <a.icon className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{a.label}</span>
                      <span className="block text-xs text-subtle">{a.description}</span>
                    </span>
                  </>
                );
                const cls = "flex flex-col gap-3 rounded-xl border bg-surface p-3 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-input hover:shadow-md";
                return a.href ? (
                  <Link key={a.label} to={a.href} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button key={a.label} type="button" onClick={a.onClick} className={cls}>
                    {inner}
                  </button>
                );
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Follow-up reminders" description="Next 5 scheduled" icon={<CalendarClock />} />
            <CardContent className="space-y-1 px-3">
              {upcoming.length === 0 ? <EmptyState compact title="No follow-ups scheduled" /> : null}
              {upcoming.map((f) => {
                const p = patients.get(f.patientId);
                const overdue = f.status === "missed" || f.date < today;
                return (
                  <Link key={f.id} to={`/patients/${f.patientId}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-muted">
                    <Avatar name={p?.name ?? "?"} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p?.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{f.reason}</span>
                    </span>
                    <Badge tone={overdue ? "destructive" : f.date === today ? "warning" : "neutral"}>{f.date === today ? "Today" : formatShortDate(f.date)}</Badge>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent activity"
            description="Consultations, prescriptions, knowledge updates and reminders"
            action={
              <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
                <TabsList aria-label="Filter activity">
                  <TabsTrigger standalone value="all">All</TabsTrigger>
                  <TabsTrigger standalone value="consultation">Visits</TabsTrigger>
                  <TabsTrigger standalone value="prescription">Rx</TabsTrigger>
                  <TabsTrigger standalone value="knowledge">Knowledge</TabsTrigger>
                  <TabsTrigger standalone value="followup">Follow-ups</TabsTrigger>
                </TabsList>
              </Tabs>
            }
            className="flex-col sm:flex-row"
          />
          <CardContent>{timeline.length ? <Timeline items={timeline} /> : <EmptyState compact title="No activity yet" />}</CardContent>
        </Card>
      </section>
    </div>
  );
}
