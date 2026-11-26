import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { SimpleSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import type { Gender, Patient } from "@/domain/types";
import { logActivity, upsert } from "@/store/store";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patient?: Patient;
  onSaved?: (p: Patient) => void;
}

const empty = {
  name: "",
  gender: "female" as Gender,
  dob: "",
  phone: "",
  email: "",
  address: "",
  occupation: "",
  bloodGroup: "",
  constitution: "",
  allergies: "",
  chronicConditions: "",
  familyHistory: "",
  tags: "",
};

const split = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

export function PatientFormDialog({ open, onOpenChange, patient, onSaved }: Props) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof empty, string>>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      patient
        ? {
            ...empty,
            ...patient,
            email: patient.email ?? "",
            address: patient.address ?? "",
            occupation: patient.occupation ?? "",
            bloodGroup: patient.bloodGroup ?? "",
            constitution: patient.constitution ?? "",
            familyHistory: patient.familyHistory ?? "",
            allergies: patient.allergies.join(", "),
            chronicConditions: patient.chronicConditions.join(", "),
            tags: patient.tags.join(", "),
          }
        : empty,
    );
  }, [open, patient]);

  const set = (k: keyof typeof empty) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = "Enter the patient's full name.";
    if (form.phone.replace(/\D/g, "").length < 8) next.phone = "Enter a valid phone number.";
    if (!form.dob) next.dob = "Date of birth is required.";
    else if (new Date(form.dob) > new Date()) next.dob = "Date of birth cannot be in the future.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const saved = upsert("patients", {
      id: patient?.id,
      name: form.name.trim(),
      gender: form.gender,
      dob: form.dob,
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      occupation: form.occupation.trim() || undefined,
      bloodGroup: form.bloodGroup || undefined,
      constitution: form.constitution.trim() || undefined,
      familyHistory: form.familyHistory.trim() || undefined,
      allergies: split(form.allergies),
      chronicConditions: split(form.chronicConditions),
      tags: split(form.tags),
      status: patient?.status ?? "active",
    });
    if (!patient) logActivity("patient", `New patient registered: ${saved.name}`, undefined, { collection: "patients", id: saved.id });
    toast.success(patient ? "Patient updated" : "Patient registered", { description: saved.name });
    onOpenChange(false);
    onSaved?.(saved);
  };

  const err = (k: keyof typeof empty) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `pf-${k}-error` : undefined });

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={patient ? "Edit patient" : "New patient"}
      description="Demographics and clinical background. Saved on this device immediately."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="patient-form">
            {patient ? "Save changes" : "Register patient"}
          </Button>
        </>
      }
    >
      <form id="patient-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="pf-name" required error={errors.name} className="sm:col-span-2">
          <Input id="pf-name" autoFocus value={form.name} onChange={(e) => set("name")(e.target.value)} {...err("name")} />
        </Field>
        <Field label="Date of birth" htmlFor="pf-dob" required error={errors.dob}>
          <Input id="pf-dob" type="date" value={form.dob} onChange={(e) => set("dob")(e.target.value)} {...err("dob")} />
        </Field>
        <Field label="Gender" htmlFor="pf-gender">
          <SimpleSelect
            id="pf-gender"
            value={form.gender}
            onValueChange={set("gender")}
            options={[
              { value: "female", label: "Female" },
              { value: "male", label: "Male" },
              { value: "other", label: "Other" },
            ]}
          />
        </Field>
        <Field label="Phone" htmlFor="pf-phone" required error={errors.phone}>
          <Input id="pf-phone" type="tel" inputMode="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} {...err("phone")} />
        </Field>
        <Field label="Email" htmlFor="pf-email">
          <Input id="pf-email" type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} />
        </Field>
        <Field label="Occupation" htmlFor="pf-occupation">
          <Input id="pf-occupation" value={form.occupation} onChange={(e) => set("occupation")(e.target.value)} />
        </Field>
        <Field label="Blood group" htmlFor="pf-blood">
          <SimpleSelect
            id="pf-blood"
            value={form.bloodGroup || "unknown"}
            onValueChange={(v) => set("bloodGroup")(v === "unknown" ? "" : v)}
            options={[{ value: "unknown", label: "Unknown" }, ...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => ({ value: b, label: b }))]}
          />
        </Field>
        <Field label="Address" htmlFor="pf-address" className="sm:col-span-2">
          <Input id="pf-address" value={form.address} onChange={(e) => set("address")(e.target.value)} />
        </Field>
        <Field label="Constitution / thermal state" htmlFor="pf-const" hint="e.g. Chilly, thirstless">
          <Input id="pf-const" value={form.constitution} onChange={(e) => set("constitution")(e.target.value)} />
        </Field>
        <Field label="Tags" htmlFor="pf-tags" hint="Comma separated">
          <Input id="pf-tags" value={form.tags} onChange={(e) => set("tags")(e.target.value)} />
        </Field>
        <Field label="Allergies" htmlFor="pf-allergies" hint="Comma separated">
          <Input id="pf-allergies" value={form.allergies} onChange={(e) => set("allergies")(e.target.value)} />
        </Field>
        <Field label="Chronic conditions" htmlFor="pf-chronic" hint="Comma separated">
          <Input id="pf-chronic" value={form.chronicConditions} onChange={(e) => set("chronicConditions")(e.target.value)} />
        </Field>
        <Field label="Family history" htmlFor="pf-family" className="sm:col-span-2">
          <Textarea id="pf-family" rows={2} value={form.familyHistory} onChange={(e) => set("familyHistory")(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
