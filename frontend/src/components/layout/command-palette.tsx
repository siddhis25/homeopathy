import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenText, CornerDownLeft, FilePlus2, Moon, Pill, RefreshCw, Search, Stethoscope, Thermometer, UserPlus, Waypoints, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ALL_NAV } from "@/app/navigation";
import { useTheme } from "@/app/theme";
import { ui } from "@/app/ui-store";
import { startManualSync } from "@/components/sync/sync-indicator";
import { Avatar } from "@/components/ui/avatar";
import { Kbd } from "@/components/ui/kbd";
import { ageFrom } from "@/lib/format";
import { useCollection } from "@/store/store";

const itemCls =
  "flex cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground outline-none data-[selected=true]:bg-accent [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-subtle";
const groupCls = "[&_[cmdk-group-heading]]:label-caps [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3";

function Item({ icon: Icon, children, onSelect, value, hint }: { icon?: LucideIcon; children: ReactNode; onSelect: () => void; value: string; hint?: ReactNode }) {
  return (
    <Command.Item value={value} onSelect={onSelect} className={itemCls}>
      {Icon ? <Icon aria-hidden /> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint ? <span className="shrink-0 text-xs text-subtle">{hint}</span> : null}
    </Command.Item>
  );
}

/** ⌘K command palette: navigation, quick actions and global search across clinical data. */
export function CommandPalette() {
  const open = ui.use((s) => s.paletteOpen);
  const setOpen = (o: boolean) => ui.set({ paletteOpen: o });
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const [query, setQuery] = useState("");
  const patients = useCollection("patients");
  const remedies = useCollection("remedies");
  const symptoms = useCollection("symptoms");
  const diseases = useCollection("diseases");
  const knowledge = useCollection("knowledge");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };
  const searching = query.trim().length > 0;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border bg-surface-raised shadow-overlay"
                initial={{ opacity: 0, scale: 0.97, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 500, damping: 36 }}
              >
                <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
                <Command loop>
                  <div className="flex items-center gap-3 border-b px-4">
                    <Search className="size-4 text-subtle" aria-hidden />
                    <Command.Input
                      value={query}
                      onValueChange={setQuery}
                      autoFocus
                      placeholder="Search patients, remedies, symptoms, or type a command…"
                      className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
                    />
                    <Kbd>Esc</Kbd>
                  </div>
                  <Command.List className="scrollbar-thin max-h-[min(60vh,440px)] overflow-y-auto p-2">
                    <Command.Empty className="py-10 text-center text-sm text-muted-foreground">No results for “{query}”.</Command.Empty>

                    <Command.Group heading="Quick actions" className={groupCls}>
                      <Item value="start new consultation" icon={Stethoscope} onSelect={() => go("/consultation/new")} hint="N C">
                        Start consultation
                      </Item>
                      <Item value="new patient register" icon={UserPlus} onSelect={() => go("/patients?new=1")}>
                        New patient
                      </Item>
                      <Item value="create prescription" icon={FilePlus2} onSelect={() => go("/prescriptions/new")}>
                        Create prescription
                      </Item>
                      <Item value="add symptom rubric" icon={Waypoints} onSelect={() => go("/symptoms?new=1")}>
                        Add symptom
                      </Item>
                      <Item value="add medicine remedy" icon={Pill} onSelect={() => go("/medicines?new=1")}>
                        Add medicine
                      </Item>
                      <Item value="sync now upload" icon={RefreshCw} onSelect={() => { setOpen(false); startManualSync(); }}>
                        Sync now
                      </Item>
                      <Item value="toggle theme dark light mode" icon={Moon} onSelect={() => { toggle(); setOpen(false); }}>
                        Toggle dark mode
                      </Item>
                    </Command.Group>

                    {!searching ? (
                      <Command.Group heading="Go to" className={groupCls}>
                        {ALL_NAV.map((n) => (
                          <Item key={n.href} value={`go ${n.label}`} icon={n.icon} onSelect={() => go(n.href)} hint={<Kbd>G {n.key.toUpperCase()}</Kbd>}>
                            {n.label}
                          </Item>
                        ))}
                      </Command.Group>
                    ) : (
                      <>
                        <Command.Group heading="Patients" className={groupCls}>
                          {patients.map((p) => (
                            <Command.Item key={p.id} value={`patient ${p.name} ${p.phone}`} onSelect={() => go(`/patients/${p.id}`)} className={itemCls}>
                              <Avatar name={p.name} size="xs" />
                              <span className="flex-1 truncate">{p.name}</span>
                              <span className="text-xs text-subtle">{ageFrom(p.dob)} y · {p.phone}</span>
                            </Command.Item>
                          ))}
                        </Command.Group>
                        <Command.Group heading="Medicines" className={groupCls}>
                          {remedies.map((r) => (
                            <Item key={r.id} value={`remedy ${r.name} ${r.abbreviation} ${r.commonName ?? ""}`} icon={Pill} onSelect={() => go(`/medicines?id=${r.id}`)} hint={r.abbreviation}>
                              {r.name}
                            </Item>
                          ))}
                        </Command.Group>
                        <Command.Group heading="Symptoms" className={groupCls}>
                          {symptoms.map((s) => (
                            <Item key={s.id} value={`symptom ${s.name} ${s.bodyPart}`} icon={Waypoints} onSelect={() => go(`/symptoms?id=${s.id}`)} hint={s.bodyPart}>
                              {s.name}
                            </Item>
                          ))}
                        </Command.Group>
                        <Command.Group heading="Diseases" className={groupCls}>
                          {diseases.map((d) => (
                            <Item key={d.id} value={`disease ${d.name} ${d.icd ?? ""}`} icon={Thermometer} onSelect={() => go(`/diseases?id=${d.id}`)} hint={d.icd}>
                              {d.name}
                            </Item>
                          ))}
                        </Command.Group>
                        <Command.Group heading="Knowledge base" className={groupCls}>
                          {knowledge
                            .filter((k) => k.kind === "article")
                            .map((k) => (
                              <Item key={k.id} value={`knowledge ${k.title} ${k.tags.join(" ")}`} icon={BookOpenText} onSelect={() => go(`/knowledge/${k.id}`)}>
                                {k.title}
                              </Item>
                            ))}
                        </Command.Group>
                      </>
                    )}
                  </Command.List>
                  <div className="flex items-center justify-between border-t bg-surface-muted/50 px-4 py-2 text-2xs text-subtle">
                    <span className="flex items-center gap-1.5">
                      <Kbd>↑</Kbd>
                      <Kbd>↓</Kbd> navigate
                      <Kbd className="ml-2">
                        <CornerDownLeft className="size-3" />
                      </Kbd>
                      select
                    </span>
                    <span>HomeoGuide works offline</span>
                  </div>
                </Command>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
