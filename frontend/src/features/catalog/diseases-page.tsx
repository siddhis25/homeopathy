import { Plus, ShieldAlert, Stethoscope, Thermometer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InteractiveCard } from "@/components/ui/card";
import { Autocomplete } from "@/components/ui/combobox";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import type { Disease } from "@/domain/types";
import { logActivity, upsert, useCollection, useLookup } from "@/store/store";
import { commas, lines, useCatalogParams } from "./use-catalog-params";

function DiseaseForm({ open, onOpenChange, disease }: { open: boolean; onOpenChange: (o: boolean) => void; disease?: Disease }) {
  const symptoms = useCollection("symptoms");
  const remedies = useCollection("remedies");
  const [f, setF] = useState({ name: "", system: "", icd: "", description: "", redFlags: "", tags: "" });
  const [keys, setKeys] = useState<string[]>([]);
  const [rems, setRems] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setF({ name: disease?.name ?? "", system: disease?.system ?? "", icd: disease?.icd ?? "", description: disease?.description ?? "", redFlags: disease?.redFlags.join("\n") ?? "", tags: disease?.tags.join(", ") ?? "" });
    setKeys(disease?.keySymptomIds ?? []);
    setRems(disease?.remedyIds ?? []);
  }, [open, disease]);
  const save = () => {
    if (f.name.trim().length < 2 || !f.system.trim()) return setError("Name and system are required.");
    const rec = upsert("diseases", { id: disease?.id, name: f.name.trim(), system: f.system.trim(), icd: f.icd.trim() || undefined, description: f.description.trim(), keySymptomIds: keys, remedyIds: rems, redFlags: lines(f.redFlags), tags: commas(f.tags) });
    logActivity("knowledge", `${disease ? "Updated" : "Added"} condition: ${rec.name}`);
    toast.success(disease ? "Condition updated" : "Condition added");
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={disease ? "Edit condition" : "Add condition"}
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
        <Field label="Name" htmlFor="dz-name" required error={error}>
          <Input id="dz-name" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={Boolean(error)} />
        </Field>
        <Field label="System" htmlFor="dz-system" required>
          <Input id="dz-system" value={f.system} onChange={(e) => setF({ ...f, system: e.target.value })} placeholder="e.g. Respiratory" />
        </Field>
        <Field label="ICD-10" htmlFor="dz-icd">
          <Input id="dz-icd" value={f.icd} onChange={(e) => setF({ ...f, icd: e.target.value })} />
        </Field>
        <Field label="Tags" htmlFor="dz-tags" hint="Comma separated">
          <Input id="dz-tags" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} />
        </Field>
        <Field label="Description" htmlFor="dz-desc" className="sm:col-span-2">
          <Textarea id="dz-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
        <Field label="Key symptoms" htmlFor="dz-keys" className="sm:col-span-2">
          <Autocomplete id="dz-keys" values={keys} onValuesChange={setKeys} options={symptoms.map((s) => ({ value: s.id, label: s.name }))} placeholder="Add rubrics…" />
        </Field>
        <Field label="Common remedies" htmlFor="dz-rems" className="sm:col-span-2">
          <Autocomplete id="dz-rems" values={rems} onValuesChange={setRems} options={remedies.map((r) => ({ value: r.id, label: r.name }))} placeholder="Add remedies…" />
        </Field>
        <Field label="Red flags (refer if)" htmlFor="dz-flags" hint="One per line" className="sm:col-span-2">
          <Textarea id="dz-flags" rows={3} value={f.redFlags} onChange={(e) => setF({ ...f, redFlags: e.target.value })} />
        </Field>
      </div>
    </Dialog>
  );
}

export default function DiseasesPage() {
  const navigate = useNavigate();
  const diseases = useCollection("diseases");
  const symptoms = useLookup("symptoms");
  const remedies = useLookup("remedies");
  const consultations = useCollection("consultations");
  const { selectedId, creating, open, create, close } = useCatalogParams();
  const [query, setQuery] = useState("");
  const [system, setSystem] = useState("all");
  const [editing, setEditing] = useState(false);
  const selected = diseases.find((d) => d.id === selectedId);
  const systems = useMemo(() => [...new Set(diseases.map((d) => d.system))].sort(), [diseases]);
  const caseCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of consultations) for (const id of c.diagnosisIds) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  }, [consultations]);
  const rows = diseases.filter((d) => (system === "all" || d.system === system) && (!query || `${d.name} ${d.description} ${d.icd ?? ""}`.toLowerCase().includes(query.toLowerCase())));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diseases"
        description="Clinical conditions with key rubrics, common remedies and referral red flags."
        actions={
          <Button onClick={create}>
            <Plus /> Add condition
          </Button>
        }
      />
      <div className="flex flex-col gap-3">
        <SearchInput value={query} onValueChange={setQuery} placeholder="Search conditions or ICD code…" className="sm:w-96" aria-label="Search diseases" />
        <Tabs value={system} onValueChange={setSystem}>
          <TabsList>
            <TabsTrigger standalone value="all">All</TabsTrigger>
            {systems.map((s) => (
              <TabsTrigger standalone key={s} value={s}>
                {s}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {rows.length === 0 ? <EmptyState icon={Thermometer} title="No conditions found" /> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((d) => (
          <InteractiveCard key={d.id} className="cursor-pointer p-5" onClick={() => open(d.id)} role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open(d.id)} aria-label={`Open ${d.name}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{d.name}</p>
                <p className="text-xs text-subtle">
                  {d.system} {d.icd ? `· ${d.icd}` : ""}
                </p>
              </div>
              <Badge tone="outline" className="tabular">
                {caseCount.get(d.id) ?? 0} cases
              </Badge>
            </div>
            <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{d.description}</p>
            <div className="mt-4 flex flex-wrap gap-1">
              {d.remedyIds.slice(0, 5).map((r) => (
                <Badge key={r} tone="primary">
                  {remedies.get(r)?.abbreviation ?? r}
                </Badge>
              ))}
            </div>
          </InteractiveCard>
        ))}
      </div>
      <Drawer
        open={Boolean(selected)}
        onOpenChange={(o) => !o && close()}
        title={selected?.name ?? ""}
        description={selected ? `${selected.system}${selected.icd ? ` · ICD-10 ${selected.icd}` : ""}` : undefined}
        footer={
          selected ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button onClick={() => navigate("/consultation/new")}>
                <Stethoscope /> Start consultation
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
            {selected.redFlags.length ? (
              <section className="rounded-xl border border-destructive/20 bg-destructive-soft p-4" role="note">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-destructive-text">
                  <ShieldAlert className="size-4" aria-hidden /> Red flags — refer urgently if present
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {selected.redFlags.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section>
              <h3 className="label-caps mb-2">Key symptoms</h3>
              <ul className="divide-y rounded-xl border">
                {selected.keySymptomIds.map((id) => (
                  <li key={id}>
                    <Link to={`/symptoms?id=${id}`} className="block px-3 py-2 text-sm hover:bg-surface-muted">
                      {symptoms.get(id)?.name ?? id}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="label-caps mb-2">Common remedies</h3>
              <div className="flex flex-wrap gap-1.5">
                {selected.remedyIds.map((id) => (
                  <Link key={id} to={`/medicines?id=${id}`} className="rounded-full border px-2.5 py-0.5 text-sm hover:border-primary/40 hover:text-primary">
                    {remedies.get(id)?.name ?? id}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </Drawer>
      <DiseaseForm open={creating} onOpenChange={(o) => !o && close()} />
      <DiseaseForm open={editing} onOpenChange={setEditing} disease={selected} />
    </div>
  );
}
