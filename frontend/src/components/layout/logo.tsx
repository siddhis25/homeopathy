import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M16 7c-3.5 3.2-6 6.6-6 10a6 6 0 0 0 12 0c0-3.4-2.5-6.8-6-10Z" fill="white" />
      <path d="M16 14v9M12.5 18.5h7" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed ? (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight">HomeoGuide</span>
          <span className="block text-2xs font-medium text-subtle">Clinical decision support</span>
        </span>
      ) : null}
    </span>
  );
}
