import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/brand/auth-screen";

export const metadata: Metadata = { title: "Sign in" };

/** Sign in (boards Si-light, C343). */
export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <AuthScreen page="sign-in" title="Welcome back." lead="This hub is by invitation." />
    </Suspense>
  );
}
