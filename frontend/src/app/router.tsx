import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import ComingSoon from "@/components/layout/coming-soon";

const LoginPage = lazy(() => import("@/features/auth/login-page"));
const PatientsPage = lazy(() => import("@/features/patients/patients-page"));
const PatientDetailPage = lazy(() => import("@/features/patients/patient-detail-page"));
const ConsultationsPage = lazy(() => import("@/features/consultation/consultations-page"));
const NewConsultation = lazy(() => import("@/features/consultation/new-consultation"));
const ConsultationWorkspace = lazy(() => import("@/features/consultation/consultation-workspace"));
const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page"));

/** Each feature is code-split so the first load only ships the shell. */
export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "patients", element: <PatientsPage /> },
      { path: "patients/:id", element: <PatientDetailPage /> },
      { path: "consultation", element: <ConsultationsPage /> },
      { path: "consultation/new", element: <NewConsultation /> },
      { path: "consultation/:id", element: <ConsultationWorkspace /> },
      { path: "*", element: <ComingSoon title="Page" /> },
    ],
  },
]);
