import { createStore } from "@/lib/create-store";

const readCollapsed = () => {
  try {
    return localStorage.getItem("hg-sidebar") === "collapsed";
  } catch {
    return false;
  }
};

export const ui = createStore({
  sidebarCollapsed: readCollapsed(),
  mobileNavOpen: false,
  paletteOpen: false,
  syncOverlay: false,
  shortcutsOpen: false,
});

export function toggleSidebar() {
  const next = !ui.get().sidebarCollapsed;
  ui.set({ sidebarCollapsed: next });
  try {
    localStorage.setItem("hg-sidebar", next ? "collapsed" : "expanded");
  } catch {
    /* storage unavailable */
  }
}
