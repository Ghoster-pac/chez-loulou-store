import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type AlertTone = "info" | "success" | "error" | "warning";

const TONE_CLASSES: Record<AlertTone, string> = {
  info: "border-vert-profond/15 bg-creme-loulou text-vert-profond",
  success: "border-success/20 bg-success-container text-on-success-container",
  error: "border-rose-loulou/30 bg-light-secondary-container text-light-on-secondary-container",
  warning: "border-warning/20 bg-warning-container text-on-warning-container",
};

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, className }: AlertProps) {
  return (
    <div
      className={cn("rounded-xl border px-4 py-3 text-sm", TONE_CLASSES[tone], className)}
      role={tone === "error" ? "alert" : "status"}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-1" : undefined}>{children}</div>
    </div>
  );
}
