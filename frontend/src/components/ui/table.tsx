import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Table = ({ className, ...props }: HTMLAttributes<HTMLTableElement>) => (
  <div className="scrollbar-thin relative w-full overflow-x-auto">
    <table className={cn("w-full caption-bottom border-separate border-spacing-0 text-sm", className)} {...props} />
  </div>
);
export const TableHeader = (props: HTMLAttributes<HTMLTableSectionElement>) => <thead {...props} />;
export const TableBody = ({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) => <tbody className={cn("[&_tr:last-child_td]:border-0", className)} {...props} />;
export const TableRow = ({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn("transition-colors hover:bg-surface-muted/60 data-[state=selected]:bg-primary-soft/50", className)} {...props} />
);
export const TableHead = ({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={cn("sticky top-0 z-10 h-10 whitespace-nowrap border-b bg-surface-muted px-4 text-left align-middle text-xs font-medium text-muted-foreground first:pl-5", className)} {...props} />
);
export const TableCell = ({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn("border-b px-4 py-3 align-middle first:pl-5", className)} {...props} />
);
