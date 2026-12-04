import { Suspense, type ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";

// Clerk reads request data, so it is scoped here instead of the root layout to keep public pages prerenderable.
export default function SignInLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <ClerkProvider>{children}</ClerkProvider>
    </Suspense>
  );
}
