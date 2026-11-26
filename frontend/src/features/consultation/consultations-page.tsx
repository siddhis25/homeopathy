import { ClipboardList, Stethoscope, Trash2 } from "lucide-react";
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
import type { Consultation } from "@/domain/types";
import { formatDateTime, toISODate } from "@/lib/format";
import { remove, useCollection, useLookup } from "@/store/store";

export default function ConsultationsPage() {
  const navigate = useNavigate();
  const consultations = useCollection("consultations");
  const patients = useLookup("patients");
  const remedies = useLookup("remedies");
  const [tab, setTab] = useState<"today" | "drafts" | "all">("today");
  const [query, setQuery] = useState("");
  const today = toISODate(new Date());

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    return consultations
      .filter((c) => (tab === "today" ? c.date.slice(0, 10) === today : tab === "drafts" ? c.status === "draft" : true))
      .filter((c) => !q || `${patients.get(c.patientId)?.name ?? ""} ${c.chiefComplaint}`.toLowerCase().includes(q));
  }, [consultations, tab, query, today, patients]);

  const drafts = consultations.filter((c) => c.status === "draft").length;

  const columns: Column<Consultation>[] = [
    {
      id: "patient",
      header: "Patient",
      sortValue: (c) => patients.get(c.patientId)?.name ?? "",
      cell: (c) => {
        const p = patients.get(c.patientId);
        return (
          <div className="flex items-center gap-3">
            <Avatar name={p?.name ?? "Unassigned"} size="sm" />
            <span className="font-medium">{p?.name ?? <span className="text-subtle">No patient selected</span>}</span>
          </div>
        );
      },
    },
    { id: "complaint", header: "Chief complaint", hideBelow: "md", cell: (c) => <span className="line-clamp-1 text-muted-foreground">{c.chiefComplaint || "—"}</span> },
    { id: "remedy", header: "Remedy", hideBelow: "lg", cell: (c) => (c.chosenRemedyId ? remedies.get(c.chosenRemedyId)?.name : <span className="text-subtle">—</span>) },
    { id: "date", header: "Date", sortValue: (c) => c.date, cell: (c) => <span className="tabular text-muted-foreground">{formatDateTime(c.date)}</span> },
    {
      id: "status",
      header: "Status",
      cell: (c) => (
        <Badge tone={c.status === "completed" ? "success" : "warning"} dot>
          {c.status === "completed" ? "Completed" : "Draft"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      className: "w-12",
      cell: (c) =>
        c.status === "draft" ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Discard draft"
            onClick={(e) => {
              e.stopPropagation();
              remove("consultations", c.id);
            }}
          >
            <Trash2 />
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultations"
        description="Resume drafts or review completed consultations."
        actions={
          <Button onClick={() => navigate("/consultation/new")}>
            <Stethoscope /> New consultation
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger standalone value="today">Today</TabsTrigger>
            <TabsTrigger standalone value="drafts">
              Drafts {drafts ? <Badge tone="warning">{drafts}</Badge> : null}
            </TabsTrigger>
            <TabsTrigger standalone value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={query} onValueChange={setQuery} placeholder="Search patient or complaint…" className="sm:w-80" aria-label="Search consultations" />
      </div>
      <Card className="overflow-hidden">
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(c) => c.id}
          onRowClick={(c) => navigate(`/consultation/${c.id}`)}
          initialSort={{ id: "date", dir: "desc" }}
          caption="Consultations"
          empty={<EmptyState icon={ClipboardList} title="No consultations here" action={<Button onClick={() => navigate("/consultation/new")}>Start one</Button>} />}
        />
      </Card>
    </div>
  );
}
