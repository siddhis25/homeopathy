import { ALL_NAV } from "@/app/navigation";
import { ui } from "@/app/ui-store";
import { Dialog } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { MOD } from "./header";

const general: [string, string[]][] = [
  ["Command palette", [MOD, "K"]],
  ["Search", ["/"]],
  ["Collapse sidebar", [MOD, "B"]],
  ["New consultation", ["N", "C"]],
  ["New patient", ["N", "P"]],
  ["Keyboard shortcuts", ["?"]],
];

export function ShortcutsDialog() {
  const open = ui.use((s) => s.shortcutsOpen);
  return (
    <Dialog open={open} onOpenChange={(o) => ui.set({ shortcutsOpen: o })} title="Keyboard shortcuts" description="Move through HomeoGuide without leaving the keyboard." size="lg">
      <div className="grid gap-6 sm:grid-cols-2">
        {[
          ["General", general],
          ["Navigation", ALL_NAV.map((n) => [n.label, ["G", n.key.toUpperCase()]] as [string, string[]])],
        ].map(([title, rows]) => (
          <section key={title as string}>
            <h3 className="label-caps mb-2">{title as string}</h3>
            <ul className="divide-y rounded-xl border">
              {(rows as [string, string[]][]).map(([label, keys]) => (
                <li key={label} className="flex items-center justify-between px-3 py-2 text-sm">
                  {label}
                  <span className="flex gap-1">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
