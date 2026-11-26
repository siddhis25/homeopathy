import { AnimatePresence, motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "@/app/navigation";
import { toggleSidebar, ui } from "@/app/ui-store";
import { useSyncLabel } from "@/components/sync/sync-indicator";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavEntry({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Tooltip content={item.label} side="right" disabled={!collapsed}>
      <NavLink
        to={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={cn(
          "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
          active ? "text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        {active ? (
          <motion.span
            layoutId="nav-active"
            className="absolute inset-0 rounded-lg border bg-surface shadow-sm dark:bg-surface-raised"
            transition={{ type: "spring", stiffness: 500, damping: 40 }}
            aria-hidden
          />
        ) : null}
        <Icon className={cn("relative size-[18px] shrink-0", active ? "text-primary" : "text-subtle group-hover:text-foreground")} aria-hidden />
        {!collapsed ? <span className="relative truncate">{item.label}</span> : null}
      </NavLink>
    </Tooltip>
  );
}

function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const sync = useSyncLabel();
  const SyncIcon = sync.icon;
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center" : "px-5")}>
        <NavLink to="/" onClick={onNavigate} aria-label="HomeoGuide dashboard" className="rounded-lg">
          <Logo collapsed={collapsed} />
        </NavLink>
      </div>

      <div className={cn("pb-2", collapsed ? "px-3" : "px-4")}>
        <Tooltip content="New consultation" side="right" disabled={!collapsed}>
          <Button
            className={cn("w-full", collapsed && "px-0")}
            onClick={() => {
              navigate("/consultation/new");
              onNavigate?.();
            }}
            aria-label="Start new consultation"
          >
            <Plus />
            {!collapsed ? "New consultation" : null}
          </Button>
        </Tooltip>
      </div>

      <nav aria-label="Main navigation" className={cn("scrollbar-thin flex-1 space-y-5 overflow-y-auto py-3", collapsed ? "px-3" : "px-4")}>
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed ? <p className="label-caps mb-1.5 px-3">{group.label}</p> : <div className="mx-auto mb-2 h-px w-6 bg-border" aria-hidden />}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavEntry item={item} collapsed={collapsed} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("space-y-2 border-t py-3", collapsed ? "px-3" : "px-4")}>
        <NavEntry item={SETTINGS_ITEM} collapsed={collapsed} onNavigate={onNavigate} />
        {!collapsed ? (
          <div className="flex items-center gap-2.5 rounded-xl border bg-surface px-3 py-2.5 shadow-xs">
            <SyncIcon className="size-4 shrink-0 text-subtle" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{sync.label}</p>
              <p className="truncate text-2xs text-subtle">{sync.detail}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Sidebar() {
  const collapsed = ui.use((s) => s.sidebarCollapsed);
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ type: "spring", stiffness: 400, damping: 40 }}
      className="sticky top-0 z-30 hidden h-screen shrink-0 border-r bg-surface-muted/60 lg:block dark:bg-surface/60"
      aria-label="Sidebar"
    >
      <SidebarBody collapsed={collapsed} />
      <Tooltip content={<span className="flex items-center gap-1.5">{collapsed ? "Expand" : "Collapse"} sidebar <Kbd>⌘B</Kbd></span>} side="right">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="absolute -right-3 top-[22px] flex size-6 items-center justify-center rounded-full border bg-surface text-subtle shadow-sm transition-colors hover:text-foreground"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={String(collapsed)} initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0 }}>
              {collapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </Tooltip>
    </motion.aside>
  );
}

export function MobileSidebar() {
  const open = ui.use((s) => s.mobileNavOpen);
  const close = () => ui.set({ mobileNavOpen: false });
  return (
    <Drawer open={open} onOpenChange={(o) => ui.set({ mobileNavOpen: o })} title="Navigation" side="left" hideHeader className="max-w-[288px]">
      <SidebarBody collapsed={false} onNavigate={close} />
    </Drawer>
  );
}
