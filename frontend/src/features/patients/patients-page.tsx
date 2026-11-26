import { CalendarClock, CalendarPlus, Check, LayoutGrid, List, MoreHorizontal, Phone, SlidersHorizontal, Stethoscope, UserPlus, Users, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, InteractiveCard } from "@/components/ui/card";
import { DataGrid, type Column } from "@/components/ui/data-grid";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/ui/page-header";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchInput } from "@/components/ui/search-input";
import { SimpleSelect } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import type { FollowUp, Patient } from "@/domain/types";
import { ageFrom, formatDate, formatRelative, toISODate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { upsert, useCollection, useLookup } from "@/store/store";
import { FollowUpDialog } from "./follow-up-dialog";
import { PatientFormDialog } from "./patient-form-dialog";

interface Filters {
  gender: "all" | Patient["gender"];
  status: "all" | Patient["status"];
  age: "all" | "child" | "adult" | "senior";
  followUp: "all" | "due" | "none";
}

const defaultFilters: Filters = { gender: "all", status: "active", age: "all", followUp: "all" };

const inAgeBand = (age: number, band: Filters["age"]) => band === "all" || (band === "child" ? age < 18 : band === "adult" ? age >= 18 && age < 60 : age >= 60);

export default function PatientsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const patients = useCollection("patients");
  const consultations = useCollection("consultations");
  const followUps = useCollection("followUps");
  const lookup = useLookup("patients");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [view, setView] = useState<"table" | "cards">("table");
  const [fuOpen, setFuOpen] = useState(false);
  const tab = params.get("view") === "followups" ? "followups" : "patients";
  const creating = params.get("new") === "1";

  const today = toISODate(new Date());

  const meta = useMemo(() => {
    const lastVisit = new Map<string, string>();
    const visits = new Map<string, number>();
    for (const c of consultations) {
      visits.set(c.patientId, (visits.get(c.patientId) ?? 0) + 1);
      if ((lastVisit.get(c.patientId) ?? "") < c.date) lastVisit.set(c.patientId, c.date);
    }
    const nextFu = new Map<string, FollowUp>();
    for (const f of followUps) {
      if (f.status !== "pending") continue;
      const cur = nextFu.get(f.patientId);
      if (!cur || f.date < cur.date) nextFu.set(f.patientId, f);
    }
    return { lastVisit, visits, nextFu };
  }, [consultations, followUps]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (q && !`${p.name} ${p.phone} ${p.email ?? ""} ${p.chronicConditions.join(" ")} ${p.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      if (filters.gender !== "all" && p.gender !== filters.gender) return false;
      if (filters.status !== "all" && p.status !== filters.status) return false;
      if (!inAgeBand(ageFrom(p.dob), filters.age)) return false;
      if (filters.followUp === "due" && !meta.nextFu.has(p.id)) return false;
      if (filters.followUp === "none" && meta.nextFu.has(p.id)) return false;
      return true;
    });
  }, [patients, query, filters, meta]);

  const activeFilterCount = (Object.keys(filters) as (keyof Filters)[]).filter((k) => filters[k] !== defaultFilters[k]).length;

  const columns: Column<Patient>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Patient",
        sortValue: (p) => p.name,
        cell: (p) => (
          <div className="flex items-center gap-3">
            <Avatar name={p.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{p.name}</p>
              <p className="truncate text-xs text-subtle">
                {ageFrom(p.dob)} y · {p.gender[0]!.toUpperCase() + p.gender.slice(1)}
              </p>
            </div>
          </div>
        ),
      },
      { id: "phone", header: "Phone", hideBelow: "md", cell: (p) => <span className="tabular text-muted-foreground">{p.phone}</span> },
      {
        id: "conditions",
        header: "Conditions",
        hideBelow: "lg",
        cell: (p) =>
          p.chronicConditions.length || p.tags.length ? (
            <div className="flex flex-wrap gap-1">
              {p.chronicConditions.map((c) => (
                <Badge key={c} tone="secondary">
                  {c}
                </Badge>
              ))}
              {p.tags.map((t) => (
                <Badge key={t}>{t}</Badge>
              ))}
            </div>
          ) : (
            <span className="text-subtle">—</span>
          ),
      },
      {
        id: "visits",
        header: "Visits",
        hideBelow: "sm",
        sortValue: (p) => meta.visits.get(p.id) ?? 0,
        cell: (p) => <span className="tabular">{meta.visits.get(p.id) ?? 0}</span>,
      },
      {
        id: "last",
        header: "Last visit",
        hideBelow: "md",
        sortValue: (p) => meta.lastVisit.get(p.id) ?? "",
        cell: (p) => {
          const d = meta.lastVisit.get(p.id);
          return d ? <span className="text-muted-foreground">{formatRelative(d)}</span> : <span className="text-subtle">Never</span>;
        },
      },
      {
        id: "followup",
        header: "Next follow-up",
        sortValue: (p) => meta.nextFu.get(p.id)?.date ?? "9999",
        cell: (p) => {
          const f = meta.nextFu.get(p.id);
          if (!f) return <span className="text-subtle">—</span>;
          return <Badge tone={f.date < today ? "destructive" : f.date === today ? "warning" : "neutral"}>{f.date === today ? "Today" : formatDate(f.date)}</Badge>;
        },
      },
      {
        id: "actions",
        header: "",
        className: "w-12 text-right",
        cell: (p) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`} onClick={(e) => e.stopPropagation()}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => navigate(`/consultation/new?patient=${p.id}`)}>
                <Stethoscope /> Start consultation
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`/prescriptions/new?patient=${p.id}`)}>
                <CalendarPlus /> New prescription
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`tel:${p.phone.replace(/\s/g, "")}`}>
                  <Phone /> Call patient
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [meta, navigate, today],
  );

  const followUpRows = useMemo(
    () => [...followUps].filter((f) => f.status !== "done").sort((a, b) => a.date.localeCompare(b.date)),
    [followUps],
  );

  const fuColumns: Column<FollowUp>[] = [
    {
      id: "patient",
      header: "Patient",
      sortValue: (f) => lookup.get(f.patientId)?.name ?? "",
      cell: (f) => {
        const p = lookup.get(f.patientId);
        return (
          <Link to={`/patients/${f.patientId}`} className="flex items-center gap-3 hover:text-primary">
            <Avatar name={p?.name ?? "?"} size="sm" />
            <span className="font-medium">{p?.name}</span>
          </Link>
        );
      },
    },
    { id: "reason", header: "Reason", hideBelow: "md", cell: (f) => <span className="text-muted-foreground">{f.reason}</span> },
    {
      id: "date",
      header: "Due",
      sortValue: (f) => f.date,
      cell: (f) => <Badge tone={f.status === "missed" || f.date < today ? "destructive" : f.date === today ? "warning" : "neutral"}>{f.date === today ? "Today" : formatDate(f.date)}</Badge>,
    },
    {
      id: "status",
      header: "Status",
      hideBelow: "sm",
      cell: (f) => (
        <Badge tone={f.status === "missed" ? "destructive" : "secondary"} dot>
          {f.status === "missed" ? "Missed" : "Scheduled"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      className: "text-right",
      cell: (f) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="xs" onClick={() => navigate(`/consultation/new?patient=${f.patientId}`)}>
            <Stethoscope /> Consult
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              upsert("followUps", { ...f, status: "done" });
              toast.success("Follow-up marked done");
            }}
          >
            <Check /> Done
          </Button>
        </div>
      ),
    },
  ];

  const setFilter = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        description="Search, filter and open patient records. Every change is saved on this device first."
        actions={
          <>
            <Button variant="outline" onClick={() => setFuOpen(true)}>
              <CalendarClock /> Schedule follow-up
            </Button>
            <Button onClick={() => setParams({ new: "1" })}>
              <UserPlus /> New patient
            </Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setParams(v === "followups" ? { view: "followups" } : {})}>
        <TabsList>
          <TabsTrigger value="patients">
            <Users /> All patients <Badge className="ml-1">{patients.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="followups">
            <CalendarClock /> Follow-ups <Badge className="ml-1">{followUpRows.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="patients" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search by name, phone, condition or tag…" className="flex-1 sm:max-w-md" aria-label="Search patients" />
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <SlidersHorizontal /> Filters
                    {activeFilterCount ? <Badge tone="primary">{activeFilterCount}</Badge> : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 space-y-3 p-4">
                  <p className="text-sm font-semibold">Advanced filters</p>
                  {(
                    [
                      ["Gender", "gender", [["all", "Any gender"], ["female", "Female"], ["male", "Male"], ["other", "Other"]]],
                      ["Status", "status", [["all", "Any status"], ["active", "Active"], ["inactive", "Inactive"]]],
                      ["Age", "age", [["all", "Any age"], ["child", "Under 18"], ["adult", "18–59"], ["senior", "60+"]]],
                      ["Follow-up", "followUp", [["all", "Any"], ["due", "Has follow-up"], ["none", "No follow-up"]]],
                    ] as const
                  ).map(([label, key, opts]) => (
                    <div key={key} className="grid gap-1.5">
                      <span className="text-xs font-medium text-muted-foreground">{label}</span>
                      <SimpleSelect aria-label={label} value={filters[key]} onValueChange={(v) => setFilter(key, v as never)} options={opts.map(([value, l]) => ({ value, label: l }))} />
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => setFilters(defaultFilters)} disabled={!activeFilterCount}>
                    <X /> Reset filters
                  </Button>
                </PopoverContent>
              </Popover>
              <div className="flex rounded-lg border bg-surface p-0.5" role="group" aria-label="View mode">
                {(
                  [
                    ["table", List, "Table view"],
                    ["cards", LayoutGrid, "Card view"],
                  ] as const
                ).map(([v, Icon, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    aria-pressed={view === v}
                    aria-label={label}
                    className={cn("flex size-8 items-center justify-center rounded-md text-subtle transition-colors", view === v ? "bg-muted text-foreground" : "hover:text-foreground")}
                  >
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
            </div>
            <p className="tabular text-sm text-subtle sm:ml-auto" aria-live="polite">
              {rows.length} of {patients.length} patients
            </p>
          </div>

          {view === "table" ? (
            <Card className="overflow-hidden">
              <DataGrid
                rows={rows}
                columns={columns}
                getRowId={(p) => p.id}
                onRowClick={(p) => navigate(`/patients/${p.id}`)}
                caption="Patients"
                initialSort={{ id: "last", dir: "desc" }}
                empty={<EmptyState icon={Users} title="No patients match" description="Try a different search or reset filters." />}
              />
            </Card>
          ) : rows.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {rows.map((p) => {
                const f = meta.nextFu.get(p.id);
                return (
                  <InteractiveCard key={p.id} className="p-5">
                    <Link to={`/patients/${p.id}`} className="flex items-start gap-3 rounded-lg focus-visible:outline-none">
                      <Avatar name={p.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs text-subtle">
                          {ageFrom(p.dob)} y · {p.gender} · {p.bloodGroup ?? "—"}
                        </p>
                      </div>
                      <Badge tone={p.status === "active" ? "success" : "neutral"} dot>
                        {p.status}
                      </Badge>
                    </Link>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-subtle">Visits</dt>
                        <dd className="tabular mt-0.5 font-medium">{meta.visits.get(p.id) ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-subtle">Next follow-up</dt>
                        <dd className="mt-0.5 font-medium">{f ? formatDate(f.date) : "—"}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" variant="soft" className="flex-1" onClick={() => navigate(`/consultation/new?patient=${p.id}`)}>
                        <Stethoscope /> Consult
                      </Button>
                      <Button size="icon-sm" variant="outline" asChild>
                        <a href={`tel:${p.phone.replace(/\s/g, "")}`} aria-label={`Call ${p.name}`}>
                          <Phone />
                        </a>
                      </Button>
                    </div>
                  </InteractiveCard>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Users} title="No patients match" description="Try a different search or reset filters." />
          )}
        </TabsContent>

        <TabsContent value="followups">
          <Card className="overflow-hidden">
            <CardHeader title="Follow-up schedule" description="Pending and missed reviews, soonest first" />
            <DataGrid rows={followUpRows} columns={fuColumns} getRowId={(f) => f.id} caption="Follow-ups" empty={<EmptyState icon={CalendarClock} title="No follow-ups scheduled" />} />
          </Card>
        </TabsContent>
      </Tabs>

      <PatientFormDialog
        open={creating}
        onOpenChange={(o) => !o && setParams({})}
        onSaved={(p) => navigate(`/patients/${p.id}`)}
      />
      <FollowUpDialog open={fuOpen} onOpenChange={setFuOpen} />
    </div>
  );
}
