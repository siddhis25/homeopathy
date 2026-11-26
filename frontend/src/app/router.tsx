import { lazy } from "react";
import { createBrowserRouter, createMemoryRouter, type RouteObject } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFound } from "@/components/layout/not-found";

const LoginPage = lazy(() => import("@/features/auth/login-page"));
const PatientsPage = lazy(() => import("@/features/patients/patients-page"));
const PatientDetailPage = lazy(() => import("@/features/patients/patient-detail-page"));
const ConsultationsPage = lazy(() => import("@/features/consultation/consultations-page"));
const NewConsultation = lazy(() => import("@/features/consultation/new-consultation"));
const ConsultationWorkspace = lazy(() => import("@/features/consultation/consultation-workspace"));
const PrescriptionsPage = lazy(() => import("@/features/prescriptions/prescriptions-page"));
const PrescriptionBuilder = lazy(() => import("@/features/prescriptions/prescription-builder"));
const KnowledgePage = lazy(() => import("@/features/knowledge/knowledge-page"));
const MedicinesPage = lazy(() => import("@/features/catalog/medicines-page"));
const SymptomsPage = lazy(() => import("@/features/catalog/symptoms-page"));
const DiseasesPage = lazy(() => import("@/features/catalog/diseases-page"));
const ReportsPage = lazy(() => import("@/features/reports/reports-page"));
const AnalyticsPage = lazy(() => import("@/features/analytics/analytics-page"));
const SettingsPage = lazy(() => import("@/features/settings/settings-page"));
const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page"));

/** Each feature is code-split so the first load only ships the shell. */
const routes: RouteObject[] = [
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
      { path: "prescriptions", element: <PrescriptionsPage /> },
      { path: "prescriptions/new", element: <PrescriptionBuilder /> },
      { path: "prescriptions/:id", element: <PrescriptionBuilder /> },
      { path: "knowledge/:id?", element: <KnowledgePage /> },
      { path: "medicines", element: <MedicinesPage /> },
      { path: "symptoms", element: <SymptomsPage /> },
      { path: "diseases", element: <DiseasesPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "analytics", element: <AnalyticsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];

export const IS_PREVIEW = import.meta.env.VITE_PREVIEW === "1";

/** The single-file demo is hosted where the URL can't carry app paths, so it routes in memory. */
export const router = IS_PREVIEW ? createMemoryRouter(routes, { initialEntries: ["/login"] }) : createBrowserRouter(routes);
