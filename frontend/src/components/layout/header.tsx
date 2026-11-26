import { Bell, CheckCheck, Keyboard, LogOut, Menu, Moon, Search, Settings, Sun, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@/app/theme";
import { ui } from "@/app/ui-store";
import { OfflineIndicator } from "@/components/sync/offline-indicator";
import { SyncIndicator } from "@/components/sync/sync-indicator";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EmptyState } from "@/components/ui/states";
import { Tooltip } from "@/components/ui/tooltip";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { setSession, upsert, useAppState, useCollection } from "@/store/store";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
export const MOD = isMac ? "⌘" : "Ctrl";

function Notifications() {
  const navigate = useNavigate();
  const items = useCollection("notifications");
  const sorted = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = sorted.filter((n) => !n.read).length;
  const markAll = () => sorted.filter((n) => !n.read).forEach((n) => upsert("notifications", { ...n, read: true }));
  return (
    <Popover>
      <Tooltip content="Notifications">
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
            <Bell className="size-[18px]" />
            {unread ? <span className="absolute right-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-background" aria-hidden /> : null}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button variant="ghost" size="xs" onClick={markAll} disabled={!unread}>
            <CheckCheck /> Mark all read
          </Button>
        </div>
        <ul className="scrollbar-thin max-h-96 overflow-y-auto p-1.5">
          {sorted.length === 0 ? <EmptyState compact icon={Bell} title="You're all caught up" /> : null}
          {sorted.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  upsert("notifications", { ...n, read: true });
                  if (n.href) navigate(n.href);
                }}
                className="flex w-full gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent"
              >
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-secondary")} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm", !n.read && "font-medium")}>{n.title}</span>
                  {n.description ? <span className="mt-0.5 block text-xs text-muted-foreground">{n.description}</span> : null}
                  <span className="mt-1 block text-2xs text-subtle">{formatRelative(n.createdAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu() {
  const navigate = useNavigate();
  const doctor = useAppState((s) => s.settings.doctor);
  const mode = useAppState((s) => s.session?.mode);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex items-center gap-2.5 rounded-full p-0.5 pr-0.5 transition-colors hover:bg-accent md:rounded-xl md:pr-3" aria-label="Open profile menu">
          <Avatar name={doctor.name} size="sm" />
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-sm font-medium">{doctor.name}</span>
            <span className="block text-2xs text-subtle">{doctor.qualification}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block text-sm font-medium text-foreground">{doctor.name}</span>
          <span className="block font-normal">{doctor.email}</span>
          <span className="mt-1 block font-normal">{mode === "server" ? "Signed in to clinic server" : "Offline workspace"}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/settings")}>
          <UserRound /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/settings")}>
          <Settings /> Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ui.set({ shortcutsOpen: true })}>
          <Keyboard /> Keyboard shortcuts
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => setSession(null)}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header() {
  const { resolved, toggle } = useTheme();
  const online = useAppState((s) => s.online);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 sm:gap-3 lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => ui.set({ mobileNavOpen: true })}>
        <Menu className="size-5" />
      </Button>

      <button
        type="button"
        onClick={() => ui.set({ paletteOpen: true })}
        className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-xl border bg-surface px-3 text-sm text-subtle shadow-xs transition-colors hover:border-input hover:text-muted-foreground sm:max-w-md"
        aria-label={`Search everything (${MOD}+K)`}
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Search patients, remedies, symptoms…</span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>{MOD}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {/* Always visible when offline, even on phones. */}
        <OfflineIndicator className={online ? "hidden sm:inline-flex" : undefined} />
        <SyncIndicator />
        <Notifications />
        <Tooltip content={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle colour theme">
            {resolved === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </Button>
        </Tooltip>
        <div className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
        <ProfileMenu />
      </div>
    </header>
  );
}
