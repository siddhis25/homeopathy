import * as TabsPrimitive from "@radix-ui/react-tabs";
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export const TabsList = forwardRef<ElementRef<typeof TabsPrimitive.List>, ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn("scrollbar-thin inline-flex h-9 max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1 text-muted-foreground", className)}
    {...props}
  />
));
TabsList.displayName = "TabsList";

type TriggerProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  /** Filter-style tabs with no matching TabsContent: drop aria-controls so it never points at a missing panel. */
  standalone?: boolean;
};

export const TabsTrigger = forwardRef<ElementRef<typeof TabsPrimitive.Trigger>, TriggerProps>(
  ({ className, standalone, ...props }, ref) => (
    <TabsPrimitive.Trigger
      ref={ref}
      {...(standalone ? { "aria-controls": undefined } : {})}
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-all hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-sm [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  ),
);
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef<ElementRef<typeof TabsPrimitive.Content>, ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  ({ className, ...props }, ref) => <TabsPrimitive.Content ref={ref} className={cn("mt-4 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-0", className)} {...props} />,
);
TabsContent.displayName = "TabsContent";
