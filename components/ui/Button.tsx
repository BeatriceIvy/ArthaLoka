import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "ghost" | "accent" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary shadow-xs hover:bg-primary-hover",
  // "accent" keeps its name for call sites; the palette has one accent, so it is the success-solid confirm style.
  accent: "bg-success-solid text-white shadow-xs hover:brightness-110",
  secondary: "border border-line bg-surface text-fg shadow-xs hover:border-line-strong hover:bg-raised",
  ghost: "text-primary-text hover:bg-primary-soft",
  danger: "bg-danger-solid text-white shadow-xs hover:brightness-110",
};
const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-sm pointer-coarse:h-11",
  md: "h-10 gap-2 px-4 text-sm pointer-coarse:h-11",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "pressable inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap select-none",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none aria-busy:cursor-progress",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant, size, loading, icon, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends ComponentProps<typeof Link> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export function ButtonLink({ variant, size, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
