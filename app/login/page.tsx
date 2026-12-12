import { LoginView } from "@/components/auth/LoginView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page() {
  return <LoginView />;
}
