import { ArrowDownRight, ArrowUpRight, BookOpenText, Pill, Plus, Stethoscope } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataGrid, type Column } from "@/components/ui/data-grid";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import { SimpleSelect } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import type { Kingdom, Remedy } from "@/domain/types";
import { logActivity, upsert, useCollection, useLookup } from "@/store/store";
import { commas, lines, useCatalogParams } from "./use-catalog-params";

const KINGDOMS: Kingdom[] = ["plant", "mineral", "animal", "nosode", "other"];

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h3 className="label-caps mb-2">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm marker:text-primary">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </section>
  );
}

function RemedyDetail({ remedy }: { remedy: Remedy }) {
  const navigate = useNavigate();
  const symptoms = useCollection("symptoms");
  const diseases = useCollection("diseases");
  const remedies = useLookup("remedies");
  const knowledge = useCollection("knowledge");
  const rubrics = symptoms.filter((s) => s.remedies.some((r) => r.remedyId === remedy.id)).map((s) => ({ s, grade: s.remedies.find((r) => r.remedyId === remedy.id)!.grade })).sort((a, b) => b.grade - a.grade);
  const conditions = diseases.filter((d) => d.remedyIds.includes(remedy.id));
  const articles = knowledge.filter((k) => k.links.some((l) => l.kind === "remedy" && l.id === remedy.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        <Badge tone="primary">{remedy.abbreviation}</Badge>
        <Badge className="capitalize">{remedy.kingdom}</Badge>
        {remedy.tags.map((t) => (
          <Badge key={t} tone="outline">
            #{t}
          </Badge>
        ))}
      </div>
      <List title="Keynotes" items={remedy.keynotes} />
      <List title="Mind" items={remedy.mentals} />
      <List title="Generals" items={remedy.generals} />
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-success/20 bg-success-soft p-3">
          <p className="flex items-center gap-1 text-xs font-semibold text-success-foreground">
            <ArrowUpRight className="size-3.5" aria-hidden /> Better
          </p>
          <p className="mt-1 text-sm">{remedy.better.join(", ") || "—"}</p>
        </div>
        <div className="rounded-xl border border-destructive/20 bg-destructive-soft p-3">
          <p className="flex items-center gap-1 text-xs font-semibold text-destructive-text">
            <ArrowDownRight className="size-3.5" aria-hidden /> Worse
          </p>
          <p className="mt-1 text-sm">{remedy.worse.join(", ") || "—"}</p>
        </div>
      </section>
      <section>
        <h3 className="label-caps mb-2">Common potencies</h3>
        <div className="flex flex-wrap gap-1.5">
          {remedy.potencies.map((p) => (
            <Badge key={p} tone="secondary">
              {p}
            </Badge>
          ))}
        </div>
      </section>
      {remedy.complementary.length ? (
        <section>
          <h3 className="label-caps mb-2">Complementary</h3>
          <div className="flex flex-wrap gap-1.5">
            {remedy.complementary.map((id) => (
              <Link key={id} to={`/medicines?id=${id}`} className="rounded-full border px-2.5 py-0.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
                {remedies.get(id)?.name ?? id}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <section>
        <h3 className="label-caps mb-2">Repertory rubrics ({rubrics.length})</h3>
        <ul className="divide-y rounded-xl border text-sm">
          {rubrics.map(({ s, grade }) => (
            <li key={s.id}>
              <Link to={`/symptoms?id=${s.id}`} className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-surface-muted">
                <span className={grade === 3 ? "font-semibold" : grade === 2 ? "italic" : undefined}>{s.name}</span>
                <Badge tone={grade === 3 ? "primary" : "neutral"}>Grade {grade}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="label-caps mb-2">Relationships</h3>
        <KnowledgeGraph
          center={{ id: remedy.id, label: remedy.name, kind: "remedy" }}
          nodes={[
            ...conditions.map((d) => ({ id: d.id, label: d.name, kind: "disease" as const })),
            ...rubrics.slice(0, 4).map(({ s }) => ({ id: s.id, label: s.name, kind: "symptom" as const })),
            ...remedy.complementary.map((id) => ({ id, label: remedies.get(id)?.name ?? id, kind: "related" as const })),
          ]}
          onSelect={(n) => navigate(n.kind === "disease" ? `/diseases?id=${n.id}` : n.kind === "symptom" ? `/symptoms?id=${n.id}` : `/medicines?id=${n.id}`)}
        />
      </section>
      {articles.length ? (
        <section>
          <h3 className="label-caps mb-2">Knowledge articles</h3>
          {articles.map((a) => (
            <Link key={a.id} to={`/knowledge/${a.id}`} className="flex items-center gap-2 py-1 text-sm text-secondary hover:underline">
              <BookOpenText className="size-3.5" aria-hidden /> {a.title}
            </Link>
          ))}
        </section>
      ) : null}
      <section>
        <h3 className="label-caps mb-2">References</h3>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {remedy.references.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const emptyForm = { name: "", abbreviation: "", commonName: "", kingdom: "plant" as Kingdom, keynotes: "", mentals: "", generals: "", better: "", worse: "", potencies: "30C, 200C", tags: "" };

function RemedyForm({ open, onOpenChange, remedy }: { open: boolean; onOpenChange: (o: boolean) => void; remedy?: Remedy }) {
  const [f, setF] = useState(emptyForm);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setF(
      remedy
        ? {
            name: remedy.name,
            abbreviation: remedy.abbreviation,
            commonName: remedy.commonName ?? "",
            kingdom: remedy.kingdom,
            keynotes: remedy.keynotes.join("\n"),
            mentals: remedy.mentals.join("\n"),
            generals: remedy.generals.join("\n"),
            better: remedy.better.join(", "),
            worse: remedy.worse.join(", "),
            potencies: remedy.potencies.join(", "),
            tags: remedy.tags.join(", "),
          }
        : emptyForm,
    );
  }, [open, remedy]);
  const set = (k: keyof typeof emptyForm) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (f.name.trim().length < 2 || !f.abbreviation.trim()) return setError("Name and abbreviation are required.");
    const rec = upsert("remedies", {
      id: remedy?.id,
      name: f.name.trim(),
      abbreviation: f.abbreviation.trim(),
      commonName: f.commonName.trim() || undefined,
      kingdom: f.kingdom,
      keynotes: lines(f.keynotes),
      mentals: lines(f.mentals),
      generals: lines(f.generals),
      better: commas(f.better),
      worse: commas(f.worse),
      potencies: commas(f.potencies),
      complementary: remedy?.complementary ?? [],
      antidotes: remedy?.antidotes ?? [],
      references: remedy?.references ?? ["Doctor's entry"],
      tags: commas(f.tags),
    });
    logActivity("knowledge", `${remedy ? "Updated" : "Added"} medicine: ${rec.name}`);
    toast.success(remedy ? "Medicine updated" : "Medicine added", { description: rec.name });
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={remedy ? `Edit ${remedy.name}` : "Add medicine"}
      description="Materia medica entry used by the repertorization engine."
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
        <Field label="Name" htmlFor="rm-name" required error={error} className="sm:col-span-2">
          <Input id="rm-name" autoFocus value={f.name} onChange={(e) => set("name")(e.target.value)} aria-invalid={Boolean(error)} />
        </Field>
        <Field label="Abbreviation" htmlFor="rm-abbr" required>
          <Input id="rm-abbr" value={f.abbreviation} onChange={(e) => set("abbreviation")(e.target.value)} />
        </Field>
        <Field label="Kingdom" htmlFor="rm-kingdom">
          <SimpleSelect id="rm-kingdom" value={f.kingdom} onValueChange={(v) => set("kingdom")(v)} options={KINGDOMS.map((k) => ({ value: k, label: k[0]!.toUpperCase() + k.slice(1) }))} />
        </Field>
        <Field label="Common name" htmlFor="rm-common" className="sm:col-span-2">
          <Input id="rm-common" value={f.commonName} onChange={(e) => set("commonName")(e.target.value)} />
        </Field>
        <Field label="Keynotes" htmlFor="rm-keynotes" hint="One per line" className="sm:col-span-2">
          <Textarea id="rm-keynotes" rows={3} value={f.keynotes} onChange={(e) => set("keynotes")(e.target.value)} />
        </Field>
        <Field label="Mind" htmlFor="rm-mentals" hint="One per line">
          <Textarea id="rm-mentals" rows={2} value={f.mentals} onChange={(e) => set("mentals")(e.target.value)} />
        </Field>
        <Field label="Generals" htmlFor="rm-generals" hint="One per line">
          <Textarea id="rm-generals" rows={2} value={f.generals} onChange={(e) => set("generals")(e.target.value)} />
        </Field>
        <Field label="Better from" htmlFor="rm-better" hint="Comma separated">
          <Input id="rm-better" value={f.better} onChange={(e) => set("better")(e.target.value)} />
        </Field>
        <Field label="Worse from" htmlFor="rm-worse" hint="Comma separated">
          <Input id="rm-worse" value={f.worse} onChange={(e) => set("worse")(e.target.value)} />
        </Field>
        <Field label="Potencies" htmlFor="rm-pot" hint="Comma separated">
          <Input id="rm-pot" value={f.potencies} onChange={(e) => set("potencies")(e.target.value)} />
        </Field>
        <Field label="Tags" htmlFor="rm-tags" hint="Comma separated">
          <Input id="rm-tags" value={f.tags} onChange={(e) => set("tags")(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

export default function MedicinesPage() {
  const navigate = useNavigate();
  const remedies = useCollection("remedies");
  const prescriptions = useCollection("prescriptions");
  const { selectedId, creating, open, create, close } = useCatalogParams();
  const [query, setQuery] = useState("");
  const [kingdom, setKingdom] = useState<"all" | Kingdom>("all");
  const [editing, setEditing] = useState(false);
  const selected = remedies.find((r) => r.id === selectedId);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of prescriptions) for (const i of p.items) m.set(i.remedyId, (m.get(i.remedyId) ?? 0) + 1);
    return m;
  }, [prescriptions]);

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    return remedies.filter((r) => (kingdom === "all" || r.kingdom === kingdom) && (!q || `${r.name} ${r.abbreviation} ${r.commonName ?? ""} ${r.keynotes.join(" ")} ${r.tags.join(" ")}`.toLowerCase().includes(q)));
  }, [remedies, query, kingdom]);

  const columns: Column<Remedy>[] = [
    {
      id: "name",
      header: "Medicine",
      sortValue: (r) => r.name,
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-subtle">
            {r.abbreviation} · {r.commonName}
          </p>
        </div>
      ),
    },
    { id: "keynote", header: "Leading keynote", hideBelow: "lg", cell: (r) => <span className="line-clamp-1 text-muted-foreground">{r.keynotes[0]}</span> },
    { id: "kingdom", header: "Kingdom", hideBelow: "sm", sortValue: (r) => r.kingdom, cell: (r) => <Badge className="capitalize">{r.kingdom}</Badge> },
    { id: "potencies", header: "Potencies", hideBelow: "md", cell: (r) => <span className="text-xs text-muted-foreground">{r.potencies.join(", ")}</span> },
    { id: "usage", header: "Prescribed", sortValue: (r) => usage.get(r.id) ?? 0, cell: (r) => <span className="tabular">{usage.get(r.id) ?? 0}×</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicines"
        description={`Materia medica · ${remedies.length} remedies`}
        actions={
          <Button onClick={create}>
            <Plus /> Add medicine
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={query} onValueChange={setQuery} placeholder="Search name, keynote or tag…" className="sm:w-96" aria-label="Search medicines" />
        <Tabs value={kingdom} onValueChange={(v) => setKingdom(v as typeof kingdom)}>
          <TabsList>
            <TabsTrigger standalone value="all">All</TabsTrigger>
            {KINGDOMS.slice(0, 3).map((k) => (
              <TabsTrigger standalone key={k} value={k} className="capitalize">
                {k}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <Card className="overflow-hidden">
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r.id} onRowClick={(r) => open(r.id)} pageSize={15} initialSort={{ id: "name", dir: "asc" }} caption="Medicines" empty={<EmptyState icon={Pill} title="No medicines found" />} />
      </Card>
      <Drawer
        open={Boolean(selected)}
        onOpenChange={(o) => !o && close()}
        title={selected?.name ?? ""}
        description={selected?.commonName}
        className="max-w-xl"
        footer={
          selected ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button onClick={() => navigate(`/prescriptions/new`)}>
                <Stethoscope /> Prescribe
              </Button>
            </>
          ) : null
        }
      >
        {selected ? <RemedyDetail remedy={selected} /> : null}
      </Drawer>
      <RemedyForm open={creating} onOpenChange={(o) => !o && close()} />
      <RemedyForm open={editing} onOpenChange={setEditing} remedy={selected} />
    </div>
  );
}
