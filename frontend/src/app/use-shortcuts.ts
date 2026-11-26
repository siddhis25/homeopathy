import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ALL_NAV } from "./navigation";
import { toggleSidebar, ui } from "./ui-store";

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.getAttribute("role") === "combobox");

/**
 * Global keyboard shortcuts:
 *  ⌘/Ctrl K  command palette     ⌘/Ctrl B  collapse sidebar
 *  /         search               ?         shortcuts help
 *  G then X  go to section        N then C  new consultation
 */
export function useGlobalShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    let leader: "g" | "n" | null = null;
    let timer: number | undefined;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "k") {
        e.preventDefault();
        ui.set((s) => ({ paletteOpen: !s.paletteOpen }));
        return;
      }
      if (mod && key === "b") {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (mod || e.altKey || isTyping(e.target)) return;
      if (leader) {
        const l = leader;
        leader = null;
        window.clearTimeout(timer);
        if (l === "g") {
          const item = ALL_NAV.find((n) => n.key === key);
          if (item) {
            e.preventDefault();
            navigate(item.href);
          }
        } else if (l === "n" && key === "c") {
          e.preventDefault();
          navigate("/consultation/new");
        } else if (l === "n" && key === "p") {
          e.preventDefault();
          navigate("/patients?new=1");
        }
        return;
      }
      if (key === "/") {
        e.preventDefault();
        ui.set({ paletteOpen: true });
      } else if (e.key === "?") {
        ui.set({ shortcutsOpen: true });
      } else if (key === "g" || key === "n") {
        leader = key;
        timer = window.setTimeout(() => (leader = null), 1200);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
}
