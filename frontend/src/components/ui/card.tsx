import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("rounded-2xl border bg-surface text-foreground shadow-sm", className)} {...props} />
));
Card.displayName = "Card";

/** Card with a subtle lift on hover — for clickable tiles. */
export const InteractiveCard = forwardRef<HTMLDivElement, HTMLMotionProps<"div">>(({ className, ...props }, ref) => (
  <motion.div
    ref={ref}
    whileHover={{ y: -2 }}
    transition={{ type: "spring", stiffness: 400, damping: 30 }}
    className={cn(
      "rounded-2xl border bg-surface text-foreground shadow-sm transition-[box-shadow,border-color] hover:border-input hover:shadow-md",
      className,
    )}
    {...props}
  />
));
InteractiveCard.displayName = "InteractiveCard";

interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}

export function CardHeader({ title, description, action, icon, className, ...props }: CardHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pb-3 pt-5", className)} {...props}>
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4" aria-hidden>
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{title}</h3>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export const CardContent = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => <div className={cn("px-5 pb-5", className)} {...props} />;

export const CardFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex items-center gap-2 border-t px-5 py-3", className)} {...props} />
);
