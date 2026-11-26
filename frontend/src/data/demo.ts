import type { Activity, Attachment, Consultation, FollowUp, Notification, Patient, Prescription } from "@/domain/types";
import { addDays, toISODate } from "@/lib/format";
import { DISEASES } from "./diseases";
import { REMEDIES } from "./remedies";
import { SYMPTOMS } from "./symptoms";

/** Deterministic PRNG so demo data is stable across reloads. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES: [string, Patient["gender"]][] = [
  ["Aarav Kulkarni", "male"], ["Ananya Deshmukh", "female"], ["Rohan Patil", "male"], ["Priya Joshi", "female"],
  ["Vikram Shinde", "male"], ["Sneha Pawar", "female"], ["Arjun Jadhav", "male"], ["Kavya Gokhale", "female"],
  ["Siddharth More", "male"], ["Meera Bhosale", "female"], ["Aditya Kale", "male"], ["Ishita Naik", "female"],
  ["Rahul Gaikwad", "male"], ["Pooja Sawant", "female"], ["Nikhil Chavan", "male"], ["Riya Kadam", "female"],
  ["Omkar Salunkhe", "male"], ["Tanvi Mane", "female"], ["Harsh Thakur", "male"], ["Neha Apte", "female"],
  ["Yash Ghorpade", "male"], ["Shruti Phadke", "female"], ["Kunal Rane", "male"], ["Aditi Karve", "female"],
];

const COMPLAINTS: { complaint: string; diseaseId: string }[] = [
  { complaint: "Recurrent headaches for 6 months", diseaseId: "migraine" },
  { complaint: "Bloating and acidity after meals", diseaseId: "dyspepsia" },
  { complaint: "Fever with body ache since 2 days", diseaseId: "influenza" },
  { complaint: "Knee pain and morning stiffness", diseaseId: "osteoarthritis" },
  { complaint: "Itchy skin eruptions, worse at night", diseaseId: "eczema" },
  { complaint: "Anxiety and disturbed sleep", diseaseId: "anxiety" },
  { complaint: "Painful periods", diseaseId: "dysmenorrhoea" },
  { complaint: "Burning urination", diseaseId: "uti" },
  { complaint: "Cough and cold", diseaseId: "urti" },
  { complaint: "Lower back pain radiating to leg", diseaseId: "sciatica" },
];

const ts = (d: Date) => d.toISOString();

export interface DemoData {
  patients: Patient[];
  consultations: Consultation[];
  prescriptions: Prescription[];
  followUps: FollowUp[];
  attachments: Attachment[];
  activity: Activity[];
  notifications: Notification[];
}

export function buildDemoData(now = new Date()): DemoData {
  const rand = mulberry32(20260101);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)] as T;
  const patients: Patient[] = [];
  const consultations: Consultation[] = [];
  const prescriptions: Prescription[] = [];
  const followUps: FollowUp[] = [];
  const activity: Activity[] = [];

  NAMES.forEach(([name, gender], i) => {
    const created = addDays(now, -Math.floor(rand() * 300) - 60);
    const id = `pat_demo_${i + 1}`;
    const chronic = rand() > 0.6 ? [pick(gender === "female" ? ["Hypothyroidism", "Type 2 diabetes", "Hypertension", "Asthma", "PCOS"] : ["Hypothyroidism", "Type 2 diabetes", "Hypertension", "Asthma"])] : [];
    patients.push({
      id,
      createdAt: ts(created),
      updatedAt: ts(created),
      name,
      gender,
      dob: toISODate(new Date(now.getFullYear() - 8 - Math.floor(rand() * 60), Math.floor(rand() * 12), 1 + Math.floor(rand() * 27))),
      phone: `+91 9${Math.floor(100000000 + rand() * 899999999)}`,
      email: `${name.split(" ")[0]!.toLowerCase()}@example.com`,
      address: pick(["Kothrud, Pune", "Shivajinagar, Pune", "Baner, Pune", "Kolhapur", "Satara", "Sangli"]),
      occupation: pick(["Software engineer", "Teacher", "Student", "Business owner", "Homemaker", "Retired", "Nurse"]),
      bloodGroup: pick(["A+", "B+", "O+", "AB+", "O-", "B-"]),
      constitution: pick(["Chilly, thirstless", "Hot, thirsty", "Chilly, thirsty", "Ambithermal"]),
      allergies: rand() > 0.75 ? [pick(["Penicillin", "Dust", "Peanuts", "Sulfa drugs"])] : [],
      chronicConditions: chronic,
      familyHistory: rand() > 0.5 ? "Father: hypertension. Mother: thyroid disorder." : "",
      tags: rand() > 0.7 ? ["Chronic"] : rand() > 0.5 ? ["Acute"] : [],
      status: rand() > 0.1 ? "active" : "inactive",
    });

    // 1–4 visits over the last ~8 weeks, plus some today
    const visits = 1 + Math.floor(rand() * 4);
    for (let v = 0; v < visits; v++) {
      const daysAgo = i < 6 && v === 0 ? 0 : Math.floor(rand() * 56) + 1;
      const date = addDays(now, -daysAgo);
      date.setHours(9 + Math.floor(rand() * 8), rand() > 0.5 ? 30 : 0, 0, 0);
      // Today's visits must already have happened.
      if (date > now) date.setTime(now.getTime() - (i + 1) * 25 * 60_000);
      const c = pick(COMPLAINTS);
      const disease = DISEASES.find((d) => d.id === c.diseaseId)!;
      const symptomIds = disease.keySymptomIds.slice(0, 2 + Math.floor(rand() * 2));
      const remedyId = pick(disease.remedyIds);
      const consultId = `con_demo_${i}_${v}`;
      const rxId = `rx_demo_${i}_${v}`;
      const done = daysAgo > 0 || rand() > 0.4;
      const followUp = addDays(date, 14 + Math.floor(rand() * 14));
      consultations.push({
        id: consultId,
        createdAt: ts(date),
        updatedAt: ts(date),
        patientId: id,
        date: ts(date),
        durationMin: 12 + Math.floor(rand() * 28),
        caseType: disease.tags.includes("acute") ? "acute" : "chronic",
        chiefComplaint: c.complaint,
        complaintDuration: pick(["2 days", "1 week", "3 months", "1 year"]),
        bodyParts: [...new Set(symptomIds.map((sid) => SYMPTOMS.find((s) => s.id === sid)!.bodyPart))],
        symptoms: symptomIds.map((sid) => ({ symptomId: sid, intensity: (1 + Math.floor(rand() * 3)) as 1 | 2 | 3, subSymptoms: [] })),
        painCharacter: [],
        modalitiesBetter: [],
        modalitiesWorse: [],
        associated: [],
        notes: "",
        diagnosisIds: [disease.id],
        chosenRemedyId: remedyId,
        prescriptionId: done ? rxId : undefined,
        status: done ? "completed" : "draft",
      });
      if (done) {
        const remedy = REMEDIES.find((r) => r.id === remedyId)!;
        prescriptions.push({
          id: rxId,
          createdAt: ts(date),
          updatedAt: ts(date),
          patientId: id,
          consultationId: consultId,
          date: ts(date),
          items: [
            {
              id: `${rxId}_1`,
              remedyId,
              potency: remedy.potencies[0] ?? "30C",
              dosage: "4 pills",
              frequency: disease.tags.includes("acute") ? "Thrice daily" : "Once daily",
              duration: disease.tags.includes("acute") ? "5 days" : "14 days",
            },
          ],
          advice: "Avoid coffee, mint and strong odours while on medicine. Take 15 minutes away from food.",
          followUpDate: toISODate(followUp),
          status: daysAgo > 21 ? "completed" : "active",
        });
        {
          followUps.push({
            id: `fu_demo_${i}_${v}`,
            createdAt: ts(date),
            updatedAt: ts(date),
            patientId: id,
            date: toISODate(followUp),
            reason: `Review: ${c.complaint.toLowerCase()}`,
            // Past reviews: most attended, some missed; recent/future ones still pending.
            status: followUp >= addDays(now, -3) ? (followUp < now ? "missed" : "pending") : rand() > 0.25 ? "done" : "missed",
          });
        }
        activity.push({
          id: `act_rx_${i}_${v}`,
          createdAt: ts(date),
          updatedAt: ts(date),
          type: "prescription",
          title: `Prescription issued to ${name}`,
          description: `${remedy.name} ${remedy.potencies[0] ?? "30C"}`,
          ref: { collection: "prescriptions", id: rxId },
        });
      }
      activity.push({
        id: `act_con_${i}_${v}`,
        createdAt: ts(date),
        updatedAt: ts(date),
        type: "consultation",
        title: `Consultation with ${name}`,
        description: c.complaint,
        ref: { collection: "consultations", id: consultId },
      });
    }
  });

  const attachments: Attachment[] = patients.slice(0, 8).map((p, i) => ({
    id: `att_demo_${i}`,
    createdAt: p.createdAt,
    updatedAt: p.createdAt,
    patientId: p.id,
    name: pick(["CBC report.pdf", "Thyroid profile.pdf", "X-ray knee.jpg", "Skin photo.jpg", "USG abdomen.pdf"]),
    mime: "application/pdf",
    size: 120_000 + Math.floor(rand() * 900_000),
    category: pick(["lab", "imaging", "photo", "document"] as const),
  }));

  const notifications: Notification[] = [
    { id: "ntf_1", createdAt: ts(addDays(now, 0)), updatedAt: ts(now), title: "3 follow-ups due today", description: "Review the follow-up list before the evening session.", read: false, href: "/patients?view=followups" },
    { id: "ntf_2", createdAt: ts(addDays(now, -1)), updatedAt: ts(now), title: "Knowledge base updated", description: "Fever differentiation table was revised.", read: false, href: "/knowledge/kb-fever-protocol" },
    { id: "ntf_3", createdAt: ts(addDays(now, -2)), updatedAt: ts(now), title: "Backup completed", description: "All records are stored on this device.", read: true },
  ];

  return { patients, consultations, prescriptions, followUps, attachments, activity, notifications };
}
