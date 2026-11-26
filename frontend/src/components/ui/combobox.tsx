import { Command } from "cmdk";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface ComboOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  meta?: ReactNode;
}

const listClasses = "scrollbar-thin max-h-72 overflow-y-auto p-1";
const itemClasses =
  "flex cursor-pointer select-none items-start gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[selected=true]:bg-accent data-[disabled=true]:opacity-50";

function OptionList({ options, isSelected, onSelect }: { options: ComboOption[]; isSelected: (v: string) => boolean; onSelect: (v: string) => void }) {
  const groups = useMemo(() => {
    const map = new Map<string, ComboOption[]>();
    for (const o of options) {
      const key = o.group ?? "";
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return [...map.entries()];
  }, [options]);

  return (
    <>
      {groups.map(([group, items]) => (
        <Command.Group key={group || "default"} heading={group || undefined} className="[&_[cmdk-group-heading]]:label-caps [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5">
          {items.map((o) => (
            <Command.Item key={o.value} value={`${o.label} ${o.value}`} onSelect={() => onSelect(o.value)} className={itemClasses}>
              <Check className={cn("mt-0.5 size-4 shrink-0 text-primary", isSelected(o.value) ? "opacity-100" : "opacity-0")} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{o.label}</span>
                {o.description ? <span className="block truncate text-xs text-subtle">{o.description}</span> : null}
              </span>
              {o.meta}
            </Command.Item>
          ))}
        </Command.Group>
      ))}
    </>
  );
}

interface ComboboxProps {
  id?: string;
  value: string | null;
  onValueChange: (value: string | null) => void;
  options: ComboOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
  "aria-label"?: string;
}

/** Single-select searchable dropdown (shadcn combobox pattern). */
export function Combobox({ id, value, onValueChange, options, placeholder = "Select…", searchPlaceholder = "Search…", emptyText = "No results.", className, ...aria }: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const listId = useId();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={aria["aria-label"]}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-surface px-3 text-left text-sm shadow-xs hover:border-subtle/50 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 focus-visible:ring-offset-0",
            !selected && "text-subtle",
            className,
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-subtle" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <Command>
          <Command.Input placeholder={searchPlaceholder} className="h-10 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-subtle" />
          <Command.List id={listId} className={listClasses}>
            <Command.Empty className="py-6 text-center text-sm text-subtle">{emptyText}</Command.Empty>
            <OptionList
              options={options}
              isSelected={(v) => v === value}
              onSelect={(v) => {
                onValueChange(v === value ? null : v);
                setOpen(false);
              }}
            />
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

interface MultiComboboxProps {
  id?: string;
  values: string[];
  onValuesChange: (values: string[]) => void;
  options: ComboOption[];
  placeholder?: string;
  onCreate?: (label: string) => void;
  className?: string;
  "aria-label"?: string;
}

/** Multi-select autocomplete with chips and optional "create" entry. */
export function Autocomplete({ id, values, onValuesChange, options, placeholder = "Type to search…", onCreate, className, ...aria }: MultiComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const toggle = (v: string) => onValuesChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  const exact = options.some((o) => o.label.toLowerCase() === query.trim().toLowerCase());

  return (
    <div className={cn("space-y-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={aria["aria-label"]}
            className="flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-surface px-3 py-1.5 text-left text-sm text-subtle shadow-xs hover:border-subtle/50 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 focus-visible:ring-offset-0"
          >
            <span className="flex items-center gap-2">
              <Plus className="size-4" aria-hidden />
              {placeholder}
            </span>
            {values.length ? <Badge tone="primary">{values.length} selected</Badge> : null}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0">
          <Command>
            <Command.Input value={query} onValueChange={setQuery} placeholder="Search…" className="h-10 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-subtle" />
            <Command.List className={listClasses}>
              <Command.Empty className="py-6 text-center text-sm text-subtle">No matches.</Command.Empty>
              <OptionList options={options} isSelected={(v) => values.includes(v)} onSelect={toggle} />
              {onCreate && query.trim() && !exact ? (
                <Command.Item
                  value={`__create ${query}`}
                  onSelect={() => {
                    onCreate(query.trim());
                    setQuery("");
                  }}
                  className={itemClasses}
                >
                  <Plus className="mt-0.5 size-4 text-primary" aria-hidden />
                  Create “{query.trim()}”
                </Command.Item>
              ) : null}
            </Command.List>
          </Command>
        </PopoverContent>
      </Popover>
      {values.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected items">
          {values.map((v) => (
            <li key={v}>
              <span className="inline-flex items-center gap-1 rounded-full border bg-surface-muted py-0.5 pl-2.5 pr-1 text-xs font-medium">
                {byValue.get(v)?.label ?? v}
                <button type="button" onClick={() => toggle(v)} className="rounded-full p-0.5 text-subtle hover:bg-accent hover:text-foreground" aria-label={`Remove ${byValue.get(v)?.label ?? v}`}>
                  <X className="size-3" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
