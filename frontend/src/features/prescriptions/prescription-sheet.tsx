import { forwardRef } from "react";
import type { DoctorProfile, Patient, Prescription, Remedy } from "@/domain/types";
import { ageFrom, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Props {
  rx: Pick<Prescription, "id" | "date" | "items" | "advice" | "diet" | "followUpDate" | "status">;
  patient?: Patient;
  doctor: DoctorProfile;
  remedies: Map<string, Remedy>;
  className?: string;
}

/**
 * Printable A4 prescription. Uses fixed print-safe colours (not theme tokens)
 * so the sheet looks identical on screen, in PDF and on paper.
 */
export const PrescriptionSheet = forwardRef<HTMLDivElement, Props>(({ rx, patient, doctor, remedies, className }, ref) => (
  <div ref={ref} className={cn("print-area mx-auto aspect-[1/1.414] w-full max-w-[640px] bg-white p-8 font-sans text-[12px] leading-relaxed text-slate-900 shadow-lg ring-1 ring-slate-200", className)}>
    <header className="flex items-start justify-between gap-4 border-b-2 border-emerald-600 pb-4">
      <div>
        <p className="text-lg font-bold tracking-tight text-emerald-700">{doctor.clinicName}</p>
        <p className="text-slate-600">{doctor.clinicAddress}</p>
        <p className="text-slate-600">{doctor.clinicPhone}</p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold">{doctor.name}</p>
        <p className="text-slate-600">{doctor.qualification}</p>
        <p className="text-slate-500">Reg. no. {doctor.registrationNo}</p>
      </div>
    </header>

    <section className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 rounded-md bg-slate-50 px-3 py-2">
      <p>
        <span className="text-slate-500">Patient: </span>
        <span className="font-semibold">{patient?.name ?? "—"}</span>
        {patient ? (
          <span className="text-slate-600">
            {" "}
            · {ageFrom(patient.dob)} y · {patient.gender}
          </span>
        ) : null}
      </p>
      <p className="text-right">
        <span className="text-slate-500">Date: </span>
        <span className="font-medium">{formatDate(rx.date)}</span>
      </p>
      <p className="text-slate-600">{patient?.phone}</p>
      <p className="text-right font-mono text-[10px] text-slate-500">Rx #{rx.id.slice(-8).toUpperCase()}</p>
    </section>

    {patient?.allergies.length ? <p className="mt-2 text-[11px] font-semibold text-red-700">Allergies: {patient.allergies.join(", ")}</p> : null}

    <p className="mt-5 font-serif text-3xl font-bold italic text-emerald-700" aria-hidden>
      ℞
    </p>
    <table className="mt-2 w-full border-collapse">
      <thead>
        <tr className="border-b border-slate-300 text-left text-[10px] uppercase tracking-wider text-slate-500">
          <th className="py-1.5 pr-2 font-semibold">#</th>
          <th className="py-1.5 pr-2 font-semibold">Medicine</th>
          <th className="py-1.5 pr-2 font-semibold">Dose</th>
          <th className="py-1.5 pr-2 font-semibold">Frequency</th>
          <th className="py-1.5 font-semibold">Duration</th>
        </tr>
      </thead>
      <tbody>
        {rx.items.length === 0 ? (
          <tr>
            <td colSpan={5} className="py-6 text-center text-slate-500">
              Add medicines to see them here
            </td>
          </tr>
        ) : null}
        {rx.items.map((it, i) => {
          const r = remedies.get(it.remedyId);
          return (
            <tr key={it.id} className="border-b border-slate-100 align-top">
              <td className="py-2 pr-2 text-slate-500">{i + 1}</td>
              <td className="py-2 pr-2">
                <span className="font-semibold">
                  {r?.name ?? "Select medicine"} {it.potency}
                </span>
                {it.instructions ? <span className="block text-[11px] text-slate-500">{it.instructions}</span> : null}
              </td>
              <td className="py-2 pr-2">{it.dosage}</td>
              <td className="py-2 pr-2">{it.frequency}</td>
              <td className="py-2">{it.duration}</td>
            </tr>
          );
        })}
      </tbody>
    </table>

    {rx.advice ? (
      <section className="mt-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Advice</p>
        <p className="mt-1 whitespace-pre-line">{rx.advice}</p>
      </section>
    ) : null}
    {rx.diet ? (
      <section className="mt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Diet & regimen</p>
        <p className="mt-1 whitespace-pre-line">{rx.diet}</p>
      </section>
    ) : null}
    {rx.followUpDate ? (
      <p className="mt-4 inline-block rounded border border-emerald-600 px-2 py-1 font-medium text-emerald-800">Next visit: {formatDate(rx.followUpDate)}</p>
    ) : null}

    <footer className="mt-10 flex items-end justify-between">
      <p className="max-w-[60%] text-[10px] text-slate-500">Keep medicines away from strong odours, sunlight and moisture. Take on a clean tongue, 15 minutes away from food.</p>
      <div className="text-center">
        <div className="h-8 w-40 border-b border-slate-400" />
        <p className="mt-1 text-[11px] text-slate-600">{doctor.name}</p>
      </div>
    </footer>
  </div>
));
PrescriptionSheet.displayName = "PrescriptionSheet";
