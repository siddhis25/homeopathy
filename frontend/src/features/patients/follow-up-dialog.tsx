import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { addDays, formatDate, toISODate } from "@/lib/format";
import { logActivity, upsert, useAppState, useCollection } from "@/store/store";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patientId?: string;
}

export function FollowUpDialog({ open, onOpenChange, patientId }: Props) {
  const days = useAppState((s) => s.settings.defaultFollowUpDays);
  const patients = useCollection("patients");
  const [pid, setPid] = useState<string | null>(patientId ?? null);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) {
      setPid(patientId ?? null);
      setDate(toISODate(addDays(new Date(), days)));
      setReason("Routine review");
    }
  }, [open, patientId, days]);

  const save = () => {
    if (!pid || !date) return;
    const name = patients.find((p) => p.id === pid)?.name ?? "patient";
    upsert("followUps", { patientId: pid, date, reason: reason.trim() || "Review", status: "pending" });
    logActivity("followup", `Follow-up scheduled for ${name}`, `${formatDate(date)} · ${reason}`, { collection: "patients", id: pid });
    toast.success("Follow-up scheduled", { description: `${name} · ${formatDate(date)}` });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Schedule follow-up"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!pid || !date}>
            Schedule
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {!patientId ? (
          <Field label="Patient" htmlFor="fu-patient" required>
            <Combobox id="fu-patient" value={pid} onValueChange={setPid} options={patients.map((p) => ({ value: p.id, label: p.name, description: p.phone }))} placeholder="Select patient" />
          </Field>
        ) : null}
        <Field label="Date" htmlFor="fu-date" required>
          <Input id="fu-date" type="date" min={toISODate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick dates">
          {[7, 14, 21, 30].map((d) => (
            <Button key={d} variant="outline" size="xs" onClick={() => setDate(toISODate(addDays(new Date(), d)))}>
              In {d} days
            </Button>
          ))}
        </div>
        <Field label="Reason" htmlFor="fu-reason">
          <Input id="fu-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
