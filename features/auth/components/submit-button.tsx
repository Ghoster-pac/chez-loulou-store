"use client";

import { useFormStatus } from "react-dom";
import { buttonClassName, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

interface SubmitButtonProps {
  label: string;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  formNoValidate?: boolean;
}

/**
 * Submit button that reacts to the enclosing form status.
 * Must be rendered inside a <form> (React Server Action or client action).
 */
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  size = "md",
  className,
  disabled,
  name,
  value,
  formNoValidate,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name={name}
      value={value}
      formNoValidate={formNoValidate}
      disabled={pending || disabled}
      aria-busy={pending}
      className={buttonClassName(variant, size, className)}
    >
      {pending ? (pendingLabel ?? label) : label}
    </button>
  );
}
