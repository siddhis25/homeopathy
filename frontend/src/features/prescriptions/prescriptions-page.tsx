import { FilePlus2, FileSignature } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataGrid, type Column } from "@/components/ui/data-grid";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Prescription } from "@/domain/types";
import { formatDate } from "@/lib/format";
import { useCollection, useLookup } from "@/store/store";

export const statusTone = { draft: "warning", active: "success", completed: "neutral", cancelled: "destructive" } as const;

export default function PrescriptionsPage() {
  const navigate = useNavigate();
  const prescriptions = useCollection("prescriptions");
  const patients = useLookup("patients");
  const remedies = useLookup("remedies");
  const [tab, setTab] = useState<"all" | Prescription["status"]>("active");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    return prescriptions
      .filter((p) => tab === "all" || p.status === tab)
      .filter((p) => !q || `${patients.get(p.patientId)?.name ?? ""} ${p.items.map((i) => remedies.get(i.remedyId)?.name).join(" ")}`.toLowerCase().includes(q));
  }, [prescriptions, tab, query, patients, remedies]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of prescriptions) c[p.status] = (c[p.status] ?? 0) + 1;
    return c;
  }, [prescriptions]);

  const columns: Column<Prescription>[] = [
    {
      id: "patient",
      header: "Patient",
      sortValue: (p) => patients.get(p.patientId)?.name ?? "",
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={patients.get(p.patientId)?.name ?? "?"} size="sm" />
          <span className="font-medium">{patients.get(p.patientId)?.name ?? "—"}</span>
        </div>
      ),
    },
    {
      id: "medicines",
      header: "Medicines",
      cell: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.items.map((i) => (
            <Badge key={i.id} tone="primary">
              {remedies.get(i.remedyId)?.abbreviation ?? "?"} {i.potency}
            </Badge>
          ))}
        </div>
      ),
    },
    { id: "date", header: "Issued", sortValue: (p) => p.date, hideBelow: "sm", cell: (p) => <span className="tabular text-muted-foreground">{formatDate(p.date)}</span> },
    { id: "followup", header: "Follow-up", hideBelow: "md", sortValue: (p) => p.followUpDate ?? "", cell: (p) => <span className="tabular text-muted-foreground">{p.followUpDate ? formatDate(p.followUpDate) : "—"}</span> },
    { id: "status", header: "Status", cell: (p) => <Badge tone={statusTone[p.status]} dot>{p.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prescriptions"
        description="Build, print and track prescriptions."
        actions={
          <Button onClick={() => navigate("/prescriptions/new")}>
            <FilePlus2 /> New prescription
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            {(["active", "draft", "completed", "cancelled", "all"] as const).map((s) => (
              <TabsTrigger standalone key={s} value={s} className="capitalize">
                {s} {s !== "all" && counts[s] ? <Badge>{counts[s]}</Badge> : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <SearchInput value={query} onValueChange={setQuery} placeholder="Search patient or medicine…" className="sm:w-80" aria-label="Search prescriptions" />
      </div>
      <Card className="overflow-hidden">
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(p) => p.id}
          onRowClick={(p) => navigate(`/prescriptions/${p.id}`)}
          initialSort={{ id: "date", dir: "desc" }}
          caption="Prescriptions"
          empty={<EmptyState icon={FileSignature} title="No prescriptions" action={<Button onClick={() => navigate("/prescriptions/new")}>Create one</Button>} />}
        />
      </Card>
    </div>
  );
}
