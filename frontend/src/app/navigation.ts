import {
  BarChart3,
  BookOpenText,
  FileBarChart,
  FileSignature,
  LayoutDashboard,
  Pill,
  Settings,
  Stethoscope,
  Thermometer,
  Users,
  Waypoints,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Second key of the "g then x" navigation shortcut. */
  key: string;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Clinic",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard, key: "d" },
      { label: "Patients", href: "/patients", icon: Users, key: "p" },
      { label: "Consultation", href: "/consultation", icon: Stethoscope, key: "c" },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { label: "Knowledge Base", href: "/knowledge", icon: BookOpenText, key: "k" },
      { label: "Symptoms", href: "/symptoms", icon: Waypoints, key: "s" },
      { label: "Diseases", href: "/diseases", icon: Thermometer, key: "i" },
      { label: "Medicines", href: "/medicines", icon: Pill, key: "m" },
    ],
  },
  {
    label: "Records",
    items: [
      { label: "Prescriptions", href: "/prescriptions", icon: FileSignature, key: "r" },
      { label: "Reports", href: "/reports", icon: FileBarChart, key: "e" },
      { label: "Analytics", href: "/analytics", icon: BarChart3, key: "a" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = { label: "Settings", href: "/settings", icon: Settings, key: "," };

export const ALL_NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];
