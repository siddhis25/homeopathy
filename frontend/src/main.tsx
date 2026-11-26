import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@/styles/globals.css";

function Bootstrap() {
  return <main className="grid min-h-screen place-items-center text-muted-foreground">HomeoGuide is loading…</main>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Bootstrap />
  </StrictMode>,
);
