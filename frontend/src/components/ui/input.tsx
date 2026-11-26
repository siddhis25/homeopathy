import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputBase =
  "flex w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] placeholder:text-subtle hover:border-subtle/50 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/20";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, leading, trailing, type = "text", ...props }, ref) => {
  if (!leading && !trailing) {
    return <input ref={ref} type={type} className={cn(inputBase, "h-9", className)} {...props} />;
  }
  return (
    <div className="relative flex items-center">
      {leading ? (
        <span className="pointer-events-none absolute left-3 flex text-subtle [&_svg]:size-4" aria-hidden>
          {leading}
        </span>
      ) : null}
      <input ref={ref} type={type} className={cn(inputBase, "h-9", leading && "pl-9", trailing && "pr-10", className)} {...props} />
      {trailing ? <span className="absolute right-2 flex items-center">{trailing}</span> : null}
    </div>
  );
});
Input.displayName = "Input";
