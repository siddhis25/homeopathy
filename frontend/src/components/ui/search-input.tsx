import { Search, X } from "lucide-react";
import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { inputBase } from "./input";
import { Kbd } from "./kbd";

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "size"> {
  value: string;
  onValueChange: (value: string) => void;
  shortcut?: string;
  size?: "sm" | "md" | "lg";
}

const heights = { sm: "h-8", md: "h-9", lg: "h-11 text-base rounded-xl" };

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onValueChange, shortcut, size = "md", className, placeholder = "Search…", ...props }, ref) => (
    <div className={cn("relative flex items-center", className)}>
      <Search className="pointer-events-none absolute left-3 size-4 text-subtle" aria-hidden />
      <input
        ref={ref}
        type="search"
        role="searchbox"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.stopPropagation();
            onValueChange("");
          }
        }}
        className={cn(inputBase, heights[size], "pl-9 pr-10 [&::-webkit-search-cancel-button]:hidden")}
        {...props}
      />
      <span className="absolute right-2 flex items-center">
        {value ? (
          <button type="button" onClick={() => onValueChange("")} className="rounded p-1 text-subtle hover:bg-accent hover:text-foreground" aria-label="Clear search">
            <X className="size-3.5" />
          </button>
        ) : shortcut ? (
          <Kbd aria-hidden>{shortcut}</Kbd>
        ) : null}
      </span>
    </div>
  ),
);
SearchInput.displayName = "SearchInput";
