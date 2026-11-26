import { Database, Download, HardDrive, Keyboard, LogIn, Monitor, Moon, Palette, RefreshCw, Server, Stethoscope, Sun, Upload, UserRound } from "lucide-react";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme, type ThemePreference } from "@/app/theme";
import { ui } from "@/app/ui-store";
import { SyncPanel } from "@/components/sync/sync-indicator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { SimpleSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { COLLECTIONS, POTENCIES, type DoctorProfile } from "@/domain/types";
import { API_URL } from "@/lib/api";
import { downloadFile } from "@/lib/export";
import { toISODate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { applyRemote, getState, resetWorkspace, setSession, updateSettings, useAppState } from "@/store/store";

function Row({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ProfileTab() {
  const doctor = useAppState((s) => s.settings.doctor);
  const [form, setForm] = useState<DoctorProfile>(doctor);
  const dirty = JSON.stringify(form) !== JSON.stringify(doctor);
  const fields: [keyof DoctorProfile, string, string?][] = [
    ["name", "Full name"],
    ["email", "Email"],
    ["qualification", "Qualification"],
    ["registrationNo", "Registration number"],
    ["clinicName", "Clinic name"],
    ["clinicPhone", "Clinic phone"],
    ["clinicAddress", "Clinic address"],
  ];
  return (
    <Card>
      <CardHeader title="Doctor & clinic profile" description="Shown on prescriptions and reports." icon={<UserRound />} />
      <CardContent className="grid gap-4 sm:grid-cols-2">
        {fields.map(([k, label]) => (
          <Field key={k} label={label} htmlFor={`pr-${k}`} className={k === "clinicAddress" ? "sm:col-span-2" : undefined}>
            <Input id={`pr-${k}`} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </Field>
        ))}
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="ghost" onClick={() => setForm(doctor)} disabled={!dirty}>
          Reset
        </Button>
        <Button
          onClick={() => {
            updateSettings({ doctor: form });
            toast.success("Profile saved");
          }}
          disabled={!dirty}
        >
          Save profile
        </Button>
      </CardFooter>
    </Card>
  );
}

function PreferencesTab() {
  const settings = useAppState((s) => s.settings);
  const { preference, setPreference } = useTheme();
  const themes: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Appearance" icon={<Palette />} />
        <CardContent>
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
            {themes.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={preference === t.value}
                onClick={() => setPreference(t.value)}
                className={cn("flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors", preference === t.value ? "border-primary/50 bg-primary-soft/50 text-primary ring-1 ring-primary/30" : "hover:border-input")}
              >
                <t.icon className="size-5" aria-hidden />
                {t.label}
              </button>
            ))}
          </div>
          <div className="divide-y">
            <Row title="Compact tables" description="Denser rows for large patient lists">
              <Switch checked={settings.compactTables} onCheckedChange={(v) => updateSettings({ compactTables: v })} aria-label="Compact tables" />
            </Row>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader title="Clinical defaults" icon={<Stethoscope />} />
        <CardContent className="divide-y">
          <Row title="Default potency" description="Pre-selected on new prescription lines">
            <SimpleSelect aria-label="Default potency" className="w-40" value={settings.defaultPotency} onValueChange={(v) => updateSettings({ defaultPotency: v })} options={POTENCIES.map((p) => ({ value: p, label: p }))} />
          </Row>
          <Row title="Default follow-up" description="Days until the next review">
            <SimpleSelect
              aria-label="Default follow-up interval"
              className="w-40"
              value={String(settings.defaultFollowUpDays)}
              onValueChange={(v) => updateSettings({ defaultFollowUpDays: Number(v) })}
              options={["7", "14", "21", "30", "45"].map((d) => ({ value: d, label: `${d} days` }))}
            />
          </Row>
          <Row title="Keyboard shortcuts" description="Navigate without the mouse">
            <Button variant="outline" size="sm" onClick={() => ui.set({ shortcutsOpen: true })}>
              <Keyboard /> View shortcuts
            </Button>
          </Row>
        </CardContent>
      </Card>
    </div>
  );
}

function SyncTab() {
  const navigate = useNavigate();
  const settings = useAppState((s) => s.settings);
  const session = useAppState((s) => s.session);
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader title="Sync & offline" description="HomeoGuide saves every change on this device first, then syncs in the background." icon={<RefreshCw />} />
        <CardContent className="divide-y">
          <Row title="Connection mode" description={session?.mode === "server" ? `Signed in to ${API_URL}` : "Records are kept on this device only"}>
            {session?.mode === "server" ? (
              <Badge tone="success" dot>
                <Server /> Clinic server
              </Badge>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSession(null);
                  navigate("/login");
                }}
              >
                <LogIn /> Connect server
              </Button>
            )}
          </Row>
          <Row title="Automatic sync" description="Upload changes shortly after you make them and on reconnect">
            <Switch checked={settings.autoSync} onCheckedChange={(v) => updateSettings({ autoSync: v })} aria-label="Automatic sync" />
          </Row>
          <Row title="Background sync interval">
            <SimpleSelect
              aria-label="Sync interval"
              className="w-40"
              value={String(settings.syncIntervalSec)}
              onValueChange={(v) => updateSettings({ syncIntervalSec: Number(v) })}
              options={[
                { value: "30", label: "Every 30 s" },
                { value: "60", label: "Every minute" },
                { value: "300", label: "Every 5 min" },
                { value: "900", label: "Every 15 min" },
              ]}
            />
          </Row>
        </CardContent>
      </Card>
      <Card className="p-5">
        <SyncPanel />
      </Card>
    </div>
  );
}

function DataTab() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<null | "demo" | "empty">(null);
  const pending = useAppState((s) => s.outbox.length);

  const exportBackup = () => {
    const { data, settings } = getState();
    downloadFile(`homeoguide-backup-${toISODate(new Date())}.json`, JSON.stringify({ app: "homeoguide", version: 1, exportedAt: new Date().toISOString(), settings, data }, null, 2), "application/json");
    toast.success("Backup downloaded");
  };

  const importBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { app?: string; data?: Record<string, { id: string; updatedAt: string }[]> };
      if (parsed.app !== "homeoguide" || !parsed.data) throw new Error("Not a HomeoGuide backup file.");
      const changes = COLLECTIONS.flatMap((c) => (parsed.data?.[c] ?? []).map((record) => ({ collection: c, record })));
      applyRemote(changes);
      toast.success("Backup restored", { description: `${changes.length} records merged (newer versions kept).` });
    } catch (err) {
      toast.error("Import failed", { description: err instanceof Error ? err.message : undefined });
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Backup" description="Export everything on this device as a JSON file, or merge a previous backup." icon={<Database />} />
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportBackup}>
            <Download /> Export backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json" className="sr-only" onChange={importBackup} aria-label="Import backup file" />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload /> Import backup
          </Button>
        </CardContent>
      </Card>
      <Card className="border-destructive/30">
        <CardHeader title="Reset workspace" description="Clears all records stored on this device. Unsynced changes will be lost." icon={<HardDrive />} />
        <CardContent className="space-y-3">
          {pending ? <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning-foreground">{pending} change(s) have not been synced yet.</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setConfirm("demo")}>
              Reload demo clinic
            </Button>
            <Button variant="destructive" onClick={() => setConfirm("empty")}>
              Start with an empty clinic
            </Button>
          </div>
        </CardContent>
      </Card>
      <Dialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        size="sm"
        title="Reset this workspace?"
        description={confirm === "demo" ? "All local records will be replaced with demo patients and reference data." : "All patients, consultations and prescriptions on this device will be deleted. Reference materia medica is kept."}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await resetWorkspace(confirm === "demo");
                setConfirm(null);
                toast.success("Workspace reset");
              }}
            >
              Reset
            </Button>
          </>
        }
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Profile, preferences, sync and data management." />
      <Tabs defaultValue="profile" className="space-y-2">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="sync">Sync & offline</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
        </TabsList>
        <TabsContent value="profile" className="max-w-3xl">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="preferences" className="max-w-3xl">
          <PreferencesTab />
        </TabsContent>
        <TabsContent value="sync">
          <SyncTab />
        </TabsContent>
        <TabsContent value="data" className="max-w-3xl">
          <DataTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
