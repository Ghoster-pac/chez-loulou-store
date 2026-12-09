import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

const CONTROL_CLASSES =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-vert-profond focus:ring-2 focus:ring-vert-profond/20 disabled:cursor-not-allowed disabled:bg-zinc-100 aria-[invalid=true]:border-rose-loulou aria-[invalid=true]:focus:ring-rose-loulou/20";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, hint, error, children, className }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-vert-profond">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-zinc-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs font-medium text-light-secondary" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(CONTROL_CLASSES, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(CONTROL_CLASSES, "min-h-24", className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(CONTROL_CLASSES, "pr-8", className)} {...props} />;
}

interface CheckboxFieldProps {
  name: string;
  label: ReactNode;
  defaultChecked?: boolean;
  error?: string;
  description?: ReactNode;
}

export function CheckboxField({
  name,
  label,
  defaultChecked,
  error,
  description,
}: CheckboxFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="flex items-start gap-3 text-sm text-zinc-700">
        <input
          id={name}
          name={name}
          type="checkbox"
          defaultChecked={defaultChecked}
          className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-vert-profond focus:ring-vert-profond"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        <span>
          {label}
          {description ? <span className="mt-1 block text-xs text-zinc-500">{description}</span> : null}
        </span>
      </label>
      {error ? (
        <p id={`${name}-error`} className="text-xs font-medium text-light-secondary" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
