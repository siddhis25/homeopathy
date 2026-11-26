import { useEffect, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { PageSkeleton } from "@/components/ui/skeleton";
import { upsert } from "@/store/store";

/** Creates a draft immediately (so nothing typed is ever lost) and redirects into the workspace. */
export default function NewConsultation() {
  const [params] = useSearchParams();
  const created = useRef(false);
  const [id, setId] = useState<string>();

  useEffect(() => {
    if (created.current) return; // StrictMode runs effects twice in development
    created.current = true;
    const record = upsert("consultations", {
      patientId: params.get("patient") ?? "",
      date: new Date().toISOString(),
      durationMin: 0,
      caseType: "chronic",
      chiefComplaint: "",
      bodyParts: [],
      symptoms: [],
      painCharacter: [],
      modalitiesBetter: [],
      modalitiesWorse: [],
      associated: [],
      notes: "",
      diagnosisIds: [],
      status: "draft",
    });
    setId(record.id);
  }, [params]);

  return id ? <Navigate to={`/consultation/${id}`} replace /> : <PageSkeleton />;
}
