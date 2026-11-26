/** HomeoGuide domain model. All records are plain JSON so they can be persisted offline and synced. */

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

export type Gender = "female" | "male" | "other";

export interface Patient extends BaseRecord {
  name: string;
  gender: Gender;
  dob: string;
  phone: string;
  email?: string;
  address?: string;
  occupation?: string;
  bloodGroup?: string;
  constitution?: string;
  allergies: string[];
  chronicConditions: string[];
  familyHistory?: string;
  tags: string[];
  status: "active" | "inactive";
}

export type BodyPart =
  | "mind"
  | "head"
  | "eyes"
  | "ears"
  | "nose"
  | "face"
  | "mouth"
  | "throat"
  | "chest"
  | "respiration"
  | "stomach"
  | "abdomen"
  | "rectum"
  | "urinary"
  | "female"
  | "back"
  | "extremities"
  | "skin"
  | "sleep"
  | "fever"
  | "generals";

export interface SelectedSymptom {
  symptomId: string;
  /** Clinical intensity 1 (mild) – 3 (marked); weights the repertorization. */
  intensity: 1 | 2 | 3;
  subSymptoms: string[];
}

export interface Consultation extends BaseRecord {
  patientId: string;
  date: string;
  durationMin: number;
  caseType: "acute" | "chronic";
  chiefComplaint: string;
  complaintDuration?: string;
  bodyParts: BodyPart[];
  symptoms: SelectedSymptom[];
  painCharacter: string[];
  modalitiesBetter: string[];
  modalitiesWorse: string[];
  associated: string[];
  notes: string;
  diagnosisIds: string[];
  chosenRemedyId?: string;
  prescriptionId?: string;
  status: "draft" | "completed";
}

export interface PrescriptionItem {
  id: string;
  remedyId: string;
  potency: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription extends BaseRecord {
  patientId: string;
  consultationId?: string;
  date: string;
  items: PrescriptionItem[];
  advice: string;
  diet?: string;
  followUpDate?: string;
  status: "draft" | "active" | "completed" | "cancelled";
}

export interface FollowUp extends BaseRecord {
  patientId: string;
  date: string;
  reason: string;
  status: "pending" | "done" | "missed";
}

export interface Attachment extends BaseRecord {
  patientId: string;
  name: string;
  mime: string;
  size: number;
  category: "lab" | "imaging" | "photo" | "document";
  /** Small files are embedded so they stay available offline. */
  dataUrl?: string;
}

export type Kingdom = "plant" | "mineral" | "animal" | "nosode" | "other";

export interface Remedy extends BaseRecord {
  name: string;
  abbreviation: string;
  commonName?: string;
  kingdom: Kingdom;
  keynotes: string[];
  mentals: string[];
  generals: string[];
  better: string[];
  worse: string[];
  potencies: string[];
  complementary: string[];
  antidotes: string[];
  references: string[];
  tags: string[];
}

export interface RubricRemedy {
  remedyId: string;
  /** Repertory grade: 3 = bold, 2 = italic, 1 = plain */
  grade: 1 | 2 | 3;
}

export interface Symptom extends BaseRecord {
  name: string;
  bodyPart: BodyPart;
  category: "mental" | "general" | "particular";
  subSymptoms: string[];
  remedies: RubricRemedy[];
  tags: string[];
}

export interface Disease extends BaseRecord {
  name: string;
  system: string;
  icd?: string;
  description: string;
  keySymptomIds: string[];
  remedyIds: string[];
  redFlags: string[];
  tags: string[];
}

export type EntityRef = { kind: "remedy" | "disease" | "symptom" | "entry"; id: string };

export interface KnowledgeVersion {
  at: string;
  author: string;
  summary: string;
}

export interface KnowledgeEntry extends BaseRecord {
  title: string;
  parentId: string | null;
  kind: "folder" | "article";
  icon?: string;
  content: string;
  tags: string[];
  references: string[];
  links: EntityRef[];
  doctorNotes: string;
  versions: KnowledgeVersion[];
}

export type ActivityType = "consultation" | "prescription" | "knowledge" | "followup" | "patient" | "sync";

export interface Activity extends BaseRecord {
  type: ActivityType;
  title: string;
  description?: string;
  ref?: { collection: CollectionName; id: string };
}

export interface Notification extends BaseRecord {
  title: string;
  description?: string;
  read: boolean;
  href?: string;
}

export interface Collections {
  patients: Patient;
  consultations: Consultation;
  prescriptions: Prescription;
  followUps: FollowUp;
  attachments: Attachment;
  remedies: Remedy;
  symptoms: Symptom;
  diseases: Disease;
  knowledge: KnowledgeEntry;
  activity: Activity;
  notifications: Notification;
}

export type CollectionName = keyof Collections;

export const COLLECTIONS: CollectionName[] = [
  "patients",
  "consultations",
  "prescriptions",
  "followUps",
  "attachments",
  "remedies",
  "symptoms",
  "diseases",
  "knowledge",
  "activity",
  "notifications",
];

export interface Mutation {
  id: string;
  collection: CollectionName;
  op: "upsert" | "delete";
  recordId: string;
  record?: BaseRecord;
  at: string;
}

export interface DoctorProfile {
  name: string;
  email: string;
  qualification: string;
  registrationNo: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
}

export interface Settings {
  doctor: DoctorProfile;
  autoSync: boolean;
  syncIntervalSec: number;
  defaultPotency: string;
  defaultFollowUpDays: number;
  compactTables: boolean;
}

export const BODY_PARTS: { id: BodyPart; label: string }[] = [
  { id: "mind", label: "Mind" },
  { id: "head", label: "Head" },
  { id: "eyes", label: "Eyes" },
  { id: "ears", label: "Ears" },
  { id: "nose", label: "Nose" },
  { id: "face", label: "Face" },
  { id: "mouth", label: "Mouth" },
  { id: "throat", label: "Throat" },
  { id: "chest", label: "Chest" },
  { id: "respiration", label: "Respiration" },
  { id: "stomach", label: "Stomach" },
  { id: "abdomen", label: "Abdomen" },
  { id: "rectum", label: "Rectum" },
  { id: "urinary", label: "Urinary" },
  { id: "female", label: "Female" },
  { id: "back", label: "Back" },
  { id: "extremities", label: "Extremities" },
  { id: "skin", label: "Skin" },
  { id: "sleep", label: "Sleep" },
  { id: "fever", label: "Fever" },
  { id: "generals", label: "Generals" },
];

export const bodyPartLabel = (id: BodyPart) => BODY_PARTS.find((b) => b.id === id)?.label ?? id;

export const POTENCIES = ["6C", "12C", "30C", "200C", "1M", "10M", "LM1", "LM2", "LM3", "Q (Mother tincture)", "3X", "6X"] as const;
export const FREQUENCIES = ["Once daily", "Twice daily", "Thrice daily", "Every 4 hours", "Every 2 hours (acute)", "Once weekly", "Single dose", "SOS"] as const;
export const DOSAGES = ["2 pills", "4 pills", "6 pills", "2 drops", "5 drops", "10 drops in water", "1 dose"] as const;
export const DURATIONS = ["1 day", "3 days", "5 days", "7 days", "14 days", "1 month", "2 months"] as const;

export const PAIN_CHARACTERS = ["Burning", "Stitching", "Throbbing", "Cramping", "Bursting", "Sore / bruised", "Shooting", "Pressing", "Tearing", "Dull aching", "Cutting", "Drawing"];
export const MODALITIES = [
  "Motion",
  "Rest",
  "Warmth",
  "Cold",
  "Open air",
  "Pressure",
  "Touch",
  "Lying down",
  "Night",
  "Morning",
  "After eating",
  "Damp weather",
  "Consolation",
  "Bending double",
  "Sweating",
  "Cold drinks",
  "Warm drinks",
];
