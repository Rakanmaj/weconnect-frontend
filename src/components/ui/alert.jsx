import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border px-4 py-3 text-sm [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-3.5 [&>svg+div]:pl-7",
  {
    variants: {
      variant: {
        default: "border-border/60 bg-card text-foreground",
        info: "border-primary/20 bg-primary/5 text-foreground",
        warning: "border-amber-200/80 bg-amber-50/80 text-amber-950 [&>svg]:text-amber-600",
        destructive: "border-red-200/80 bg-red-50/80 text-red-950 [&>svg]:text-red-600",
        success: "border-emerald-200/80 bg-emerald-50/80 text-emerald-950 [&>svg]:text-emerald-600",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Alert({ className, variant, ...props }) {
  return <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({ className, ...props }) {
  return <h5 className={cn("mb-1 font-semibold tracking-tight leading-none", className)} {...props} />;
}

export function AlertDescription({ className, ...props }) {
  return <div className={cn("text-body-sm text-muted [&_p]:leading-relaxed", className)} {...props} />;
}