"use client";

import { HandleSSOCallback, SignIn, SignUp } from "@clerk/nextjs";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { HubMark } from "./hub-mark";
import { demoLink, SignInForm, signInLink } from "./sign-in-form";

/** The same words on both pages' forms unless the invite page says otherwise. */
type Words = { title: string; lead: string };

/** Links Clerk itself makes (a one-time sign-in ticket, a return address): leave those to Clerk's form. */
function clerksOwn(params: URLSearchParams) {
  return [...params.keys()].some((key) => key.startsWith("__clerk") || key === "redirect_url");
}

/** Clerk's own box, centred under the mark, for the steps the hub's form does not draw. */
function ClerkForm({ page }: { page: "sign-in" | "sign-up" }) {
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <HubMark size={64} title="hub" className="text-brand" />
      <div className="w-full max-w-[23.75rem]">{page === "sign-in" ? <SignIn /> : <SignUp />}</div>
    </main>
  );
}

/** Where Google sends people back to. */
function Callback() {
  const router = useRouter();
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-4">
      <HubMark size={96} title="" className="text-brand motion-safe:animate-pulse" />
      <p role="status" className="text-sm text-muted-foreground">
        Signing you in
      </p>
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => {
          const url = decorateUrl("/");
          if (url.startsWith("http")) window.location.href = url;
          else router.replace(url);
        }}
        // Something more is needed: Clerk's own form takes it from the attempt Clerk is holding.
        navigateToSignIn={() => router.replace("/sign-in/factor-one")}
        navigateToSignUp={() => router.replace("/sign-up/continue")}
      />
      <div id="clerk-captcha" />
    </main>
  );
}

export function AuthScreen({ page, title, lead }: { page: "sign-in" | "sign-up" } & Words) {
  const path = usePathname();
  const params = useSearchParams();
  const [fallback, setFallback] = useState(false);
  if (path === "/sign-in/sso-callback") return <Callback />;
  if (fallback || path !== `/${page}` || clerksOwn(params)) return <ClerkForm page={page} />;
  return <SignInForm title={title} lead={lead} footer={page === "sign-in" ? demoLink : signInLink} onUnsupported={() => setFallback(true)} />;
}
