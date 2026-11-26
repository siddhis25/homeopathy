import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenText,
  ChevronRight,
  Clock,
  Eye,
  FilePlus2,
  FolderPlus,
  History,
  Link2,
  Network,
  NotebookPen,
  PanelLeft,
  Pencil,
  Pill,
  Plus,
  Quote,
  Save,
  Tag,
  Thermometer,
  Trash2,
  Waypoints,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { KnowledgeGraph, type GraphNode } from "@/components/knowledge-graph";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import { SimpleSelect } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import type { EntityRef, KnowledgeEntry } from "@/domain/types";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { logActivity, remove, upsert, useAppState, useCollection, useLookup, useRecord } from "@/store/store";
import { KnowledgeTree } from "./knowledge-tree";

const refIcon = { remedy: Pill, disease: Thermometer, symptom: Waypoints, entry: BookOpenText };
const refHref = (r: EntityRef) => (r.kind === "remedy" ? `/medicines?id=${r.id}` : r.kind === "disease" ? `/diseases?id=${r.id}` : r.kind === "symptom" ? `/symptoms?id=${r.id}` : `/knowledge/${r.id}`);

function useRefLabel() {
  const remedies = useLookup("remedies");
  const diseases = useLookup("diseases");
  const symptoms = useLookup("symptoms");
  const entries = useLookup("knowledge");
  return (r: EntityRef) =>
    (r.kind === "remedy" ? remedies.get(r.id)?.name : r.kind === "disease" ? diseases.get(r.id)?.name : r.kind === "symptom" ? symptoms.get(r.id)?.name : entries.get(r.id)?.title) ?? r.id;
}

/* ------------------------------------------------------------------ search-first home */

function KnowledgeHome({ entries }: { entries: KnowledgeEntry[] }) {
  const [query, setQuery] = useState("");
  const remedies = useCollection("remedies");
  const symptoms = useCollection("symptoms");
  const diseases = useCollection("diseases");
  const articles = entries.filter((e) => e.kind === "article");
  const recent = [...articles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);
  const tags = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) for (const t of a.tags) m.set(t, (m.get(t) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [articles]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const match = (s: string) => s.toLowerCase().includes(q);
    return {
      articles: articles.filter((a) => match(`${a.title} ${a.content} ${a.tags.join(" ")} ${a.doctorNotes}`)).slice(0, 8),
      remedies: remedies.filter((r) => match(`${r.name} ${r.abbreviation} ${r.commonName ?? ""} ${r.keynotes.join(" ")}`)).slice(0, 6),
      symptoms: symptoms.filter((s) => match(`${s.name} ${s.subSymptoms.join(" ")}`)).slice(0, 6),
      diseases: diseases.filter((d) => match(`${d.name} ${d.description}`)).slice(0, 6),
    };
  }, [query, articles, remedies, symptoms, diseases]);

  const total = results ? results.articles.length + results.remedies.length + results.symptoms.length + results.diseases.length : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
      <div className="space-y-2 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <BookOpenText className="size-6" aria-hidden />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight">Knowledge base</h1>
        <p className="text-sm text-muted-foreground">Search articles, materia medica, repertory rubrics and conditions in one place.</p>
      </div>
      <SearchInput autoFocus size="lg" value={query} onValueChange={setQuery} placeholder="Search e.g. “fever thirstless”, “Lycopodium”, “potency”" className="mx-auto mt-8 max-w-2xl" aria-label="Search the knowledge base" />

      {results ? (
        <div className="mt-8 space-y-6" aria-live="polite">
          <p className="text-sm text-subtle">{total} results</p>
          {total === 0 ? <EmptyState compact title="Nothing found" description="Try a broader term." /> : null}
          {(
            [
              ["Articles", results.articles.map((a) => ({ id: a.id, label: a.title, sub: a.tags.join(" · "), href: `/knowledge/${a.id}`, icon: BookOpenText }))],
              ["Medicines", results.remedies.map((r) => ({ id: r.id, label: r.name, sub: r.keynotes[0] ?? "", href: `/medicines?id=${r.id}`, icon: Pill }))],
              ["Symptoms", results.symptoms.map((s) => ({ id: s.id, label: s.name, sub: `${s.remedies.length} remedies`, href: `/symptoms?id=${s.id}`, icon: Waypoints }))],
              ["Conditions", results.diseases.map((d) => ({ id: d.id, label: d.name, sub: d.system, href: `/diseases?id=${d.id}`, icon: Thermometer }))],
            ] as const
          ).map(([title, items]) =>
            items.length ? (
              <section key={title}>
                <h2 className="label-caps mb-2">{title}</h2>
                <ul className="divide-y rounded-2xl border bg-surface">
                  {items.map((it) => (
                    <li key={it.id}>
                      <Link to={it.href} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted">
                        <it.icon className="size-4 shrink-0 text-subtle" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{it.label}</span>
                          <span className="block truncate text-xs text-subtle">{it.sub}</span>
                        </span>
                        <ChevronRight className="size-4 text-subtle" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
        </div>
      ) : (
        <div className="mt-10 space-y-8">
          <section>
            <h2 className="label-caps mb-3 flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden /> Recently edited
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((a) => (
                <Link key={a.id} to={`/knowledge/${a.id}`} className="group rounded-2xl border bg-surface p-4 shadow-xs transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md">
                  <p className="font-medium group-hover:text-primary">{a.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.content.replace(/[#*|`-]/g, "").slice(0, 120)}</p>
                  <p className="mt-3 text-2xs text-subtle">Edited {formatRelative(a.updatedAt)}</p>
                </Link>
              ))}
            </div>
          </section>
          <section>
            <h2 className="label-caps mb-3 flex items-center gap-1.5">
              <Tag className="size-3.5" aria-hidden /> Tags
            </h2>
            <div className="flex flex-wrap gap-2">
              {tags.map(([t, n]) => (
                <button key={t} type="button" onClick={() => setQuery(t)} className="rounded-full border bg-surface px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
                  #{t} <span className="tabular text-subtle">{n}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ article view */

function ArticleView({ entry, entries }: { entry: KnowledgeEntry; entries: KnowledgeEntry[] }) {
  const navigate = useNavigate();
  const doctor = useAppState((s) => s.settings.doctor.name);
  const label = useRefLabel();
  const remedies = useCollection("remedies");
  const diseases = useCollection("diseases");
  const symptoms = useCollection("symptoms");
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [content, setContent] = useState(entry.content);
  const [notes, setNotes] = useState(entry.doctorNotes);
  const [tagInput, setTagInput] = useState("");
  const [refInput, setRefInput] = useState("");
  const [linkKind, setLinkKind] = useState<EntityRef["kind"]>("remedy");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitle(entry.title);
    setContent(entry.content);
    setNotes(entry.doctorNotes);
    setEditing(false);
  }, [entry.id]);

  // Autosave doctor notes.
  useEffect(() => {
    if (notes === entry.doctorNotes) return;
    const t = window.setTimeout(() => upsert("knowledge", { ...entry, doctorNotes: notes }), 600);
    return () => window.clearTimeout(t);
  }, [notes, entry]);

  const save = (patch: Partial<KnowledgeEntry>, summary: string) => {
    upsert("knowledge", { ...entry, ...patch, versions: [...entry.versions, { at: new Date().toISOString(), author: doctor, summary }] });
  };

  const saveContent = () => {
    save({ title: title.trim() || "Untitled", content }, "Edited content");
    logActivity("knowledge", `Knowledge updated: ${title}`, undefined, { collection: "knowledge", id: entry.id });
    setEditing(false);
    toast.success("Article saved", { description: "A new version was recorded." });
  };

  const crumbs = useMemo(() => {
    const out: KnowledgeEntry[] = [];
    let p = entries.find((e) => e.id === entry.parentId);
    while (p) {
      out.unshift(p);
      const parentId: string | null = p.parentId;
      p = entries.find((e) => e.id === parentId);
    }
    return out;
  }, [entries, entry.parentId]);

  const graphNodes: GraphNode[] = entry.links.map((l) => ({ id: l.id, label: label(l), kind: l.kind === "remedy" ? "remedy" : l.kind === "disease" ? "disease" : l.kind === "symptom" ? "symptom" : "entry" }));
  const backlinks = entries.filter((e) => e.id !== entry.id && e.links.some((l) => l.kind === "entry" && l.id === entry.id));

  const linkOptions =
    linkKind === "remedy"
      ? remedies.map((r) => ({ value: r.id, label: r.name }))
      : linkKind === "disease"
        ? diseases.map((d) => ({ value: d.id, label: d.name }))
        : linkKind === "symptom"
          ? symptoms.map((s) => ({ value: s.id, label: s.name }))
          : entries.filter((e) => e.kind === "article" && e.id !== entry.id).map((e) => ({ value: e.id, label: e.title }));

  return (
    <div className="grid min-h-full xl:grid-cols-[minmax(0,1fr)_340px]">
      <article className="min-w-0 px-4 py-8 sm:px-10">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-subtle">
          <Link to="/knowledge" className="hover:text-foreground">
            Knowledge
          </Link>
          {crumbs.map((c) => (
            <span key={c.id} className="flex items-center gap-1">
              <ChevronRight className="size-3" aria-hidden /> {c.title}
            </span>
          ))}
        </nav>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          {editing ? (
            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 max-w-xl text-2xl font-semibold" aria-label="Title" />
          ) : (
            <h1 className="text-3xl font-semibold tracking-tight">{entry.title}</h1>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}>
              <History /> History
            </Button>
            {editing ? (
              <>
                <Button variant="outline" size="sm" onClick={() => { setEditing(false); setContent(entry.content); setTitle(entry.title); }}>
                  <Eye /> Discard
                </Button>
                <Button size="sm" onClick={saveContent}>
                  <Save /> Save
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Delete article" onClick={() => setConfirmDelete(true)}>
                  <Trash2 />
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-1.5">
          {entry.tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-secondary-soft py-0.5 pl-2.5 pr-1 text-xs font-medium text-secondary">
              #{t}
              <button type="button" className="rounded-full p-0.5 hover:bg-secondary/10" aria-label={`Remove tag ${t}`} onClick={() => save({ tags: entry.tags.filter((x) => x !== t) }, `Removed tag ${t}`)}>
                <X className="size-3" />
              </button>
            </span>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = tagInput.trim().toLowerCase();
              if (t && !entry.tags.includes(t)) save({ tags: [...entry.tags, t] }, `Added tag ${t}`);
              setTagInput("");
            }}
          >
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="+ Add tag" aria-label="Add tag" className="h-6 w-24 rounded-full bg-transparent px-2 text-xs outline-none placeholder:text-subtle focus:bg-muted" />
          </form>
          <span className="ml-auto text-2xs text-subtle">Edited {formatRelative(entry.updatedAt)}</span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={22} className="font-mono text-sm leading-6" aria-label="Article content (Markdown)" />
              <p className="text-xs text-subtle">Markdown: # headings, - lists, **bold**, | tables |</p>
            </motion.div>
          ) : (
            <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-3xl">
              {entry.content ? <Markdown source={entry.content.replace(/^#\s+.*\n+/, "")} /> : <EmptyState compact title="Empty page" action={<Button size="sm" onClick={() => setEditing(true)}>Start writing</Button>} />}
            </motion.div>
          )}
        </AnimatePresence>
      </article>

      <aside className="space-y-6 border-t bg-surface-muted/40 px-5 py-8 xl:border-l xl:border-t-0" aria-label="Article details">
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Network className="size-4 text-subtle" aria-hidden /> Relationships
          </h2>
          {graphNodes.length ? (
            <KnowledgeGraph center={{ id: entry.id, label: entry.title, kind: "entry" }} nodes={graphNodes} height={220} onSelect={(n) => navigate(refHref({ kind: n.kind === "entry" ? "entry" : (n.kind as EntityRef["kind"]), id: n.id }))} />
          ) : (
            <p className="text-xs text-subtle">No linked entities yet.</p>
          )}
          <ul className="mt-3 space-y-1">
            {entry.links.map((l) => {
              const Icon = refIcon[l.kind];
              return (
                <li key={`${l.kind}:${l.id}`} className="group flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-surface">
                  <Icon className="size-3.5 text-subtle" aria-hidden />
                  <Link to={refHref(l)} className="min-w-0 flex-1 truncate hover:text-primary">
                    {label(l)}
                  </Link>
                  <button type="button" className="rounded p-0.5 text-subtle opacity-0 hover:text-destructive-text group-hover:opacity-100 focus:opacity-100" aria-label={`Unlink ${label(l)}`} onClick={() => save({ links: entry.links.filter((x) => !(x.kind === l.kind && x.id === l.id)) }, "Removed link")}>
                    <X className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 grid grid-cols-[128px_1fr] gap-2">
            <SimpleSelect
              aria-label="Link type"
              value={linkKind}
              onValueChange={setLinkKind}
              options={[
                { value: "remedy", label: "Medicine" },
                { value: "disease", label: "Condition" },
                { value: "symptom", label: "Symptom" },
                { value: "entry", label: "Article" },
              ]}
            />
            <Combobox
              aria-label="Add link"
              value={null}
              placeholder="Link…"
              options={linkOptions}
              onValueChange={(v) => {
                if (v && !entry.links.some((l) => l.kind === linkKind && l.id === v)) save({ links: [...entry.links, { kind: linkKind, id: v }] }, "Added link");
              }}
            />
          </div>
          {backlinks.length ? (
            <div className="mt-4">
              <p className="label-caps mb-1.5">Linked from</p>
              {backlinks.map((b) => (
                <Link key={b.id} to={`/knowledge/${b.id}`} className="flex items-center gap-1.5 py-0.5 text-sm text-secondary hover:underline">
                  <Link2 className="size-3.5" aria-hidden /> {b.title}
                </Link>
              ))}
            </div>
          ) : null}
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Quote className="size-4 text-subtle" aria-hidden /> References
          </h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-xs text-muted-foreground">
            {entry.references.map((r) => (
              <li key={r} className="group">
                {r}
                <button type="button" className="ml-1 text-subtle opacity-0 hover:text-destructive-text group-hover:opacity-100 focus:opacity-100" aria-label={`Remove reference ${r}`} onClick={() => save({ references: entry.references.filter((x) => x !== r) }, "Removed reference")}>
                  ×
                </button>
              </li>
            ))}
          </ol>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (refInput.trim()) save({ references: [...entry.references, refInput.trim()] }, "Added reference");
              setRefInput("");
            }}
          >
            <Input value={refInput} onChange={(e) => setRefInput(e.target.value)} placeholder="Author — Title, page" aria-label="Add reference" className="h-8 text-xs" />
            <Button type="submit" size="icon-sm" variant="outline" aria-label="Add reference">
              <Plus />
            </Button>
          </form>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <NotebookPen className="size-4 text-subtle" aria-hidden /> Doctor notes
          </h2>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} placeholder="Private clinical observations. Saved automatically." aria-label="Doctor notes" className="bg-warning-soft/40" />
          <p className="mt-1 text-2xs text-subtle">{notes === entry.doctorNotes ? "Saved" : "Saving…"}</p>
        </section>
      </aside>

      <Drawer open={historyOpen} onOpenChange={setHistoryOpen} title="Version history" description="Every save is recorded. Restoring versions will be available with server sync.">
        <ol className="space-y-3">
          {[...entry.versions].reverse().map((v, i) => (
            <li key={`${v.at}-${i}`} className={cn("rounded-xl border p-3", i === 0 && "border-primary/40 bg-primary-soft/40")}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{v.summary}</p>
                {i === 0 ? <Badge tone="primary">Current</Badge> : null}
              </div>
              <p className="mt-0.5 text-xs text-subtle">
                {v.author} · {formatDateTime(v.at)}
              </p>
            </li>
          ))}
        </ol>
      </Drawer>

      <Dialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        size="sm"
        title="Delete this article?"
        description="It will be removed from this device and from the server on the next sync."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                remove("knowledge", entry.id);
                navigate("/knowledge");
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function KnowledgePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const entries = useCollection("knowledge");
  const entry = useRecord("knowledge", id);
  const [treeQuery, setTreeQuery] = useState("");
  const [mobileTree, setMobileTree] = useState(false);
  const [create, setCreate] = useState<null | "article" | "folder">(null);
  const [newTitle, setNewTitle] = useState("");
  const [newParent, setNewParent] = useState<string>("root");
  const doctor = useAppState((s) => s.settings.doctor.name);

  const filtered = useMemo(() => {
    const q = treeQuery.trim().toLowerCase();
    if (!q) return entries;
    const hits = new Set(entries.filter((e) => e.title.toLowerCase().includes(q)).map((e) => e.id));
    // keep ancestors of hits so the tree stays navigable
    for (const e of entries) if (hits.has(e.id) && e.parentId) hits.add(e.parentId);
    return entries.filter((e) => hits.has(e.id));
  }, [entries, treeQuery]);

  const recent = [...entries].filter((e) => e.kind === "article").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);

  const createEntry = () => {
    const now = new Date().toISOString();
    const rec = upsert("knowledge", {
      title: newTitle.trim() || "Untitled",
      parentId: newParent === "root" ? null : newParent,
      kind: create ?? "article",
      content: create === "article" ? `# ${newTitle.trim() || "Untitled"}\n\n` : "",
      tags: [],
      references: [],
      links: [],
      doctorNotes: "",
      versions: [{ at: now, author: doctor, summary: "Created" }],
    });
    setCreate(null);
    setNewTitle("");
    if (rec.kind === "article") navigate(`/knowledge/${rec.id}`);
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="space-y-2 p-4">
        <SearchInput value={treeQuery} onValueChange={setTreeQuery} size="sm" placeholder="Filter pages…" aria-label="Filter pages" />
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" variant="outline" onClick={() => setCreate("article")}>
            <FilePlus2 /> Page
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCreate("folder")}>
            <FolderPlus /> Folder
          </Button>
        </div>
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-4" onClick={() => setMobileTree(false)}>
        <Link to="/knowledge" className="mb-1 flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-accent">
          <BookOpenText className="size-4 text-subtle" aria-hidden /> Search & home
        </Link>
        <KnowledgeTree entries={filtered} activeId={id} />
        <p className="label-caps mb-1 mt-6 px-2">Recently edited</p>
        <ul>
          {recent.map((r) => (
            <li key={r.id}>
              <Link to={`/knowledge/${r.id}`} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
                <span className="truncate">{r.title}</span>
                <span className="shrink-0 text-subtle">{formatRelative(r.updatedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-var(--header-height))]">
      <aside className="hidden w-72 shrink-0 border-r bg-surface-muted/40 md:block" aria-label="Knowledge navigation">
        {sidebar}
      </aside>
      <div className="scrollbar-thin min-w-0 flex-1 overflow-y-auto">
        <div className="border-b px-4 py-2 md:hidden">
          <Button variant="ghost" size="sm" onClick={() => setMobileTree(true)}>
            <PanelLeft /> Pages
          </Button>
        </div>
        {id && !entry ? <EmptyState title="Page not found" action={<Button onClick={() => navigate("/knowledge")}>Knowledge home</Button>} /> : entry ? <ArticleView entry={entry} entries={entries} /> : <KnowledgeHome entries={entries} />}
      </div>
      <Drawer open={mobileTree} onOpenChange={setMobileTree} side="left" title="Pages" hideHeader className="max-w-xs">
        {sidebar}
      </Drawer>
      <Dialog
        open={create !== null}
        onOpenChange={(o) => !o && setCreate(null)}
        title={create === "folder" ? "New folder" : "New page"}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreate(null)}>
              Cancel
            </Button>
            <Button onClick={createEntry}>Create</Button>
          </>
        }
      >
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            createEntry();
          }}
        >
          <Field label="Title" htmlFor="kb-title">
            <Input id="kb-title" autoFocus value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </Field>
          <Field label="Location" htmlFor="kb-parent">
            <SimpleSelect id="kb-parent" value={newParent} onValueChange={setNewParent} options={[{ value: "root", label: "Top level" }, ...entries.filter((e) => e.kind === "folder").map((f) => ({ value: f.id, label: f.title }))]} />
          </Field>
        </form>
      </Dialog>
    </div>
  );
}
