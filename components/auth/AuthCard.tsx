import type { ReactNode } from "react";
import { Card, CardBody } from "@/components/ui/Card";

interface AuthCardProps {
  title: string;
  subtitle: string;
  notice?: ReactNode;
  error?: string | null;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthCard({ title, subtitle, notice, error, children, footer }: AuthCardProps) {
  return (
    <Card as="section" aria-labelledby="auth-title" className="rounded-2xl shadow-pop">
      <CardBody className="space-y-5 sm:px-7 sm:py-7">
        <div className="space-y-1">
          <h1 id="auth-title" className="text-xl font-semibold text-fg">
            {title}
          </h1>
          <p className="text-sm text-fg-subtle">{subtitle}</p>
        </div>
        {notice && (
          <p role="status" className="rounded-lg border border-primary-line bg-primary-soft px-3 py-2 text-sm text-primary-text">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        {children}
        <p className="border-t border-line-soft pt-4 text-center text-sm text-fg-muted">{footer}</p>
      </CardBody>
    </Card>
  );
}
