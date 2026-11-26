import { Plus, Trash2, Waypoints } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { DataGrid, type Column } from "@/components/ui/data-grid";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import { SimpleSelect } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { BODY_PARTS, bodyPartLabel, type BodyPart, type RubricRemedy, type Symptom } from "@/domain/types";
import { cn } from "@/lib/utils";
import { logActivity, upsert, useCollection, useLookup } from "@/store/store";
import { commas, useCatalogParams } from "./use-catalog-params";

const CATEGORIES: Symptom["category"][] = ["mental", "general", "particular"];
const gradeClass = { 3: "font-bold text-foreground", 2: "italic text-foreground", 1: "text-muted-foreground" } as const;

function SymptomForm({ open, onOpenChange, symptom }: { open: boolean; onOpenChange: (o: boolean) => void; symptom?: Symptom }) {
  const remedies = useCollection("remedies");
  const [name, setName] = useState("");
  const [bodyPart, setBodyPart] = useState<BodyPart>("generals");
  const [category, setCategory] = useState<Symptom["category"]>("particular");
  const [subs, setSubs] = useState("");
  const [grades, setGrades] = useState<RubricRemedy[]>([]);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setName(symptom?.name ?? "");
    setBodyPart(symptom?.bodyPart ?? "generals");
    setCategory(symptom?.category ?? "particular");
    setSubs(symptom?.subSymptoms.join(", ") ?? "");
    setGrades(symptom?.remedies ?? []);
  }, [open, symptom]);

  const save = () => {
    if (name.trim().length < 3) return setError("Enter the rubric text.");
    const rec = upsert("symptoms", { id: symptom?.id, name: name.trim(), bodyPart, category, subSymptoms: commas(subs), remedies: grades.filter((g) => g.remedyId), tags: symptom?.tags ?? [] });
    logActivity("knowledge", `${symptom ? "Updated" : "Added"} rubric: ${rec.name}`);
    toast.success(symptom ? "Symptom updated" : "Symptom added", { description: rec.name });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={symptom ? "Edit symptom" : "Add symptom"}
      description="Repertory rubric with graded remedies (3 = strongest)."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Rubric" htmlFor="sy-name" required error={error} className="sm:col-span-2">
          <Input id="sy-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Headache, worse from noise" aria-invalid={Boolean(error)} />
        </Field>
        <Field label="Body part" htmlFor="sy-body">
          <SimpleSelect id="sy-body" value={bodyPart} onValueChange={setBodyPart} options={BODY_PARTS.map((b) => ({ value: b.id, label: b.label }))} />
        </Field>
        <Field label="Category" htmlFor="sy-cat">
          <SimpleSelect id="sy-cat" value={category} onValueChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: c[0]!.toUpperCase() + c.slice(1) }))} />
        </Field>
        <Field label="Sub-symptoms" htmlFor="sy-subs" hint="Comma separated" className="sm:col-span-2">
          <Input id="sy-subs" value={subs} onChange={(e) => setSubs(e.target.value)} />
        </Field>
        <div className="space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Remedies</span>
            <Button size="xs" variant="soft" onClick={() => setGrades((g) => [...g, { remedyId: "", grade: 1 }])}>
              <Plus /> Add remedy
            </Button>
          </div>
          {grades.length === 0 ? <p className="text-xs text-subtle">No remedies yet.</p> : null}
          {grades.map((g, i) => (
            <div key={i} className="grid grid-cols-[1fr_120px_auto] gap-2">
              <Combobox
                aria-label={`Remedy ${i + 1}`}
                value={g.remedyId || null}
                onValueChange={(v) => setGrades((all) => all.map((x, j) => (j === i ? { ...x, remedyId: v ?? "" } : x)))}
                options={remedies.map((r) => ({ value: r.id, label: r.name }))}
                placeholder="Select remedy"
              />
              <SimpleSelect
                aria-label={`Grade for remedy ${i + 1}`}
                value={String(g.grade) as "1" | "2" | "3"}
                onValueChange={(v) => setGrades((all) => all.map((x, j) => (j === i ? { ...x, grade: Number(v) as 1 | 2 | 3 } : x)))}
                options={[
                  { value: "3", label: "Grade 3" },
                  { value: "2", label: "Grade 2" },
                  { value: "1", label: "Grade 1" },
                ]}
              />
              <Button variant="ghost" size="icon" aria-label={`Remove remedy ${i + 1}`} onClick={() => setGrades((all) => all.filter((_, j) => j !== i))}>
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

export default function SymptomsPage() {
  const symptoms = useCollection("symptoms");
  const remedies = useLookup("remedies");
  const diseases = useCollection("diseases");
  const { selectedId, creating, open, create, close } = useCatalogParams();
  const [query, setQuery] = useState("");
  const [bodyPart, setBodyPart] = useState<"all" | BodyPart>("all");
  const [category, setCategory] = useState<"all" | Symptom["category"]>("all");
  const [editing, setEditing] = useState(false);
  const selected = symptoms.find((s) => s.id === selectedId);

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    return symptoms.filter((s) => (bodyPart === "all" || s.bodyPart === bodyPart) && (category === "all" || s.category === category) && (!q || `${s.name} ${s.subSymptoms.join(" ")}`.toLowerCase().includes(q)));
  }, [symptoms, query, bodyPart, category]);

  const columns: Column<Symptom>[] = [
    { id: "name", header: "Rubric", sortValue: (s) => s.name, cell: (s) => <span className="font-medium">{s.name}</span> },
    { id: "body", header: "Body part", sortValue: (s) => s.bodyPart, cell: (s) => <Badge>{bodyPartLabel(s.bodyPart)}</Badge> },
    { id: "category", header: "Category", hideBelow: "md", sortValue: (s) => s.category, cell: (s) => <Badge tone={s.category === "mental" ? "secondary" : s.category === "general" ? "primary" : "outline"} className="capitalize">{s.category}</Badge> },
    {
      id: "remedies",
      header: "Top remedies",
      hideBelow: "lg",
      cell: (s) => (
        <span className="text-xs">
          {[...s.remedies]
            .sort((a, b) => b.grade - a.grade)
            .slice(0, 4)
            .map((r, i) => (
              <span key={r.remedyId} className={gradeClass[r.grade]}>
                {i ? ", " : ""}
                {remedies.get(r.remedyId)?.abbreviation ?? r.remedyId}
              </span>
            ))}
        </span>
      ),
    },
    { id: "count", header: "Remedies", sortValue: (s) => s.remedies.length, cell: (s) => <span className="tabular">{s.remedies.length}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Symptoms"
        description={`Repertory · ${symptoms.length} rubrics graded across ${remedies.size} remedies`}
        actions={
          <Button onClick={create}>
            <Plus /> Add symptom
          </Button>
        }
      />
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <SearchInput value={query} onValueChange={setQuery} placeholder="Search rubrics…" className="md:w-96" aria-label="Search symptoms" />
        <SimpleSelect aria-label="Filter by body part" className="md:w-48" value={bodyPart} onValueChange={setBodyPart} options={[{ value: "all", label: "All body parts" }, ...BODY_PARTS.map((b) => ({ value: b.id, label: b.label }))]} />
        <SimpleSelect
          aria-label="Filter by category"
          className="md:w-44"
          value={category}
          onValueChange={setCategory}
          options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((c) => ({ value: c, label: c[0]!.toUpperCase() + c.slice(1) }))]}
        />
        <p className="tabular text-sm text-subtle md:ml-auto">{rows.length} rubrics</p>
      </div>
      <Card className="overflow-hidden">
        <DataGrid rows={rows} columns={columns} getRowId={(s) => s.id} onRowClick={(s) => open(s.id)} pageSize={15} initialSort={{ id: "body", dir: "asc" }} caption="Symptoms" empty={<EmptyState icon={Waypoints} title="No rubrics match" />} />
      </Card>
      <Drawer
        open={Boolean(selected)}
        onOpenChange={(o) => !o && close()}
        title={selected?.name ?? ""}
        description={selected ? `${bodyPartLabel(selected.bodyPart)} · ${selected.category}` : undefined}
        footer={selected ? <Button variant="outline" onClick={() => setEditing(true)}>Edit</Button> : null}
      >
        {selected ? (
          <div className="space-y-6">
            {selected.subSymptoms.length ? (
              <section>
                <h3 className="label-caps mb-2">Sub-symptoms</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selected.subSymptoms.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
              </section>
            ) : null}
            <section>
              <h3 className="label-caps mb-2">Remedies by grade</h3>
              {[3, 2, 1].map((g) => {
                const list = selected.remedies.filter((r) => r.grade === g);
                if (!list.length) return null;
                return (
                  <div key={g} className="mb-3">
                    <p className="mb-1.5 text-xs text-subtle">Grade {g}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((r) => (
                        <Link key={r.remedyId} to={`/medicines?id=${r.remedyId}`} className={cn("rounded-full border px-2.5 py-0.5 text-sm hover:border-primary/40 hover:text-primary", gradeClass[g as 1 | 2 | 3])}>
                          {remedies.get(r.remedyId)?.name ?? r.remedyId}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
            <section>
              <h3 className="label-caps mb-2">Key sign of</h3>
              {diseases
                .filter((d) => d.keySymptomIds.includes(selected.id))
                .map((d) => (
                  <Link key={d.id} to={`/diseases?id=${d.id}`} className="block py-0.5 text-sm text-secondary hover:underline">
                    {d.name}
                  </Link>
                ))}
            </section>
          </div>
        ) : null}
      </Drawer>
      <SymptomForm open={creating} onOpenChange={(o) => !o && close()} />
      <SymptomForm open={editing} onOpenChange={setEditing} symptom={selected} />
    </div>
  );
}
