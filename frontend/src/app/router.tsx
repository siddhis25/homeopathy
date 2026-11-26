import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import ComingSoon from "@/components/layout/coming-soon";

const LoginPage = lazy(() => import("@/features/auth/login-page"));

/** Each feature is code-split so the first load only ships the shell. */
export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <ComingSoon title="Dashboard" /> },
      { path: "*", element: <ComingSoon title="Page" /> },
    ],
  },
]);
