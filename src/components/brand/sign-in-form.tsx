"use client";

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { clerkErrorCode, clerkErrorText } from "./clerk-errors";
import { finishOr } from "./finish-or";
import { flyMark } from "./fly-mark";
import { frames, reducedMotion } from "./frames";
import { createMark } from "./mark-draw";

/** The mark's height inside its 280 px picture (board Si-light); a phone shows the same picture at 260. */
const MARK = 162;
const field =
  "h-13 w-full rounded-[0.875rem] border border-white/30 bg-white/5 px-4 text-base font-medium outline-none focus:border-foreground focus-visible:ring-1 focus-visible:ring-foreground";
const button =
  "flex h-13 w-full items-center justify-center gap-2.5 rounded-[0.875rem] text-base outline-none motion-safe:transition-transform motion-safe:active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60";
const primary = `${button} bg-primary font-semibold text-primary-foreground`;
const plain = `${button} border border-white/30 bg-white/5 font-medium`;
const link = "hit-44 min-h-11 self-center rounded-md px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand";

function Google() {
  return (
    <svg width="1.125rem" height="1.125rem" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.5 13.7 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.5c0-1.6-.2-3.1-.4-4.5H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.600z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.900-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.500-4.2-13.500-9.9l-8 6.2C6.500 42.6 14.600 48 24 48z" />
    </svg>
  );
}

/**
 * Sign in and sign up, "the light lets you in" (C340 to C347): the hub's own form over Clerk, with the same
 * two methods as before, a code by email and Google (C66). One flow serves both pages: an address without
 * an account gets one once its code is right (sign-up is open, C115; who may use the hub is still decided
 * in src/lib/auth.ts). Anything this form cannot finish goes to `onUnsupported`, which shows Clerk's own.
 */
export function SignInForm({ title, lead, footer, onUnsupported }: { title: string; lead: string; footer: React.ReactNode; onUnsupported: () => void }) {
  const { isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  /** What the picture follows: how much of the mark is awake. */
  const want = useRef(0);
  const finishing = useRef(false);

  useEffect(() => {
    want.current = done ? 1 : step === "code" ? 0.12 + (code.length / 6) * 0.88 : email ? 0.12 : 0;
  }, [done, step, code, email]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const mark = createMark(el, MARK);
    const still = reducedMotion();
    return frames((dt) => {
      mark.state.lit += (want.current - mark.state.lit) * (1 - Math.pow(0.001, dt));
      if (finishing.current) mark.state.fill = Math.min(1, mark.state.fill + dt / 0.25);
      mark.draw(dt, still);
    });
  }, []);

  // Someone already signed in has nothing to do here.
  useEffect(() => {
    if (isSignedIn && !finishing.current) router.replace("/");
  }, [isSignedIn, router]);

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  function shake() {
    if (!reducedMotion()) form.current?.animate({ transform: ["none", "translateX(-7px)", "translateX(6px)", "translateX(-3px)", "none"] }, { duration: 400 });
  }

  function arrive({ decorateUrl }: { decorateUrl: (url: string) => string }) {
    const box = canvas.current?.getBoundingClientRect();
    if (box) flyMark({ x: box.left + box.width / 2, y: box.top + box.height / 2, height: (box.width * MARK) / 280 });
    const url = decorateUrl("/");
    if (url.startsWith("http")) window.location.href = url;
    else router.push(url);
  }

  /** Runs one Clerk step, showing a failure as a sentence rather than losing the form. */
  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(clerkErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("That doesn’t look like an email address.");
      return;
    }
    void attempt(async () => {
      let created = await signIn.create({ identifier: address, signUpIfMissing: true });
      // A Clerk instance closed to new sign-ups refuses that option for everyone; people with an account still get in.
      if (created.error && clerkErrorCode(created.error) === "sign_up_if_missing_not_allowed") created = await signIn.create({ identifier: address });
      if (created.error) throw created.error;
      const sent = await signIn.emailCode.sendCode();
      if (sent.error) throw sent.error;
      setCode("");
      setStep("code");
    });
  }

  function verify(value: string) {
    void attempt(async () => {
      const result = await signIn.emailCode.verifyCode({ code: value });
      if (result.error && clerkErrorCode(result.error) !== "sign_up_if_missing_transfer") {
        setCode("");
        shake();
        if (clerkErrorCode(result.error) === "form_code_incorrect") setError("That code isn’t right. Check it and try again.");
        else throw result.error;
        return;
      }
      finishing.current = true;
      await finishOr(
        async () => {
          if (result.error) {
            // No account yet: the right code proves the address, so make one from this attempt.
            const made = await signUp.create({ transfer: true });
            if (made.error) throw made.error;
            if (signUp.status !== "complete") return onUnsupported();
            setDone(true);
            const final = await signUp.finalize({ navigate: ({ decorateUrl }) => arrive({ decorateUrl }) });
            if (final.error) throw final.error;
          } else {
            if (signIn.status !== "complete") return onUnsupported();
            setDone(true);
            const final = await signIn.finalize({ navigate: ({ decorateUrl }) => arrive({ decorateUrl }) });
            if (final.error) throw final.error;
          }
        },
        () => {
          finishing.current = false;
          setDone(false);
          setCode("");
        },
      );
    });
  }

  function google() {
    void attempt(async () => {
      const { error: failed } = await signIn.sso({ strategy: "oauth_google", redirectUrl: "/", redirectCallbackUrl: "/sign-in/sso-callback" });
      if (failed) throw failed;
    });
  }

  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-end px-5 pb-[max(2.125rem,env(safe-area-inset-bottom))] md:justify-center md:pb-10">
      <canvas ref={canvas} width={560} height={560} aria-hidden className="my-auto size-[16.25rem] shrink-0 md:my-0 md:mb-2.5 md:size-70" />
      <div ref={form} className={`flex w-full max-w-[23.75rem] flex-col gap-3 motion-safe:transition-opacity motion-safe:duration-200 ${done ? "pointer-events-none opacity-0" : ""}`}>
        {step === "email" ? (
          <>
            <h1 className="text-[2rem] leading-[1.1] font-semibold tracking-tight md:text-4xl md:leading-[1.1]">{title}</h1>
            <p className="mb-2 text-[0.9375rem] leading-normal text-muted-foreground">{lead}</p>
            <button type="button" className={plain} onClick={google} disabled={busy}>
              <Google />
              Continue with Google
            </button>
            <div className="flex items-center gap-3 text-[0.8125rem] text-muted-foreground">
              <span aria-hidden className="h-px flex-1 bg-border" />
              or
              <span aria-hidden className="h-px flex-1 bg-border" />
            </div>
            <form className="flex flex-col gap-3" onSubmit={sendCode} noValidate>
              <input
                type="email"
                aria-label="Email address"
                placeholder="Email address"
                autoComplete="email"
                className={field}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <p role="alert" className="text-sm empty:hidden">
                {error}
              </p>
              <button type="submit" className={primary} disabled={busy}>
                Continue
              </button>
            </form>
            {footer}
          </>
        ) : (
          <>
            <h1 className="text-[2rem] leading-[1.1] font-semibold tracking-tight md:text-4xl md:leading-[1.1]">Check your email.</h1>
            <p className="mb-2 text-[0.9375rem] leading-normal break-words text-muted-foreground">
              We sent a code to <span className="text-foreground">{email.trim()}</span>.
            </p>
            <div className="relative grid grid-cols-6 gap-2 rounded-[0.875rem] focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-background">
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className={`flex h-15 items-center justify-center rounded-[0.875rem] border font-mono text-2xl font-medium ${i < code.length ? "border-brand/80 bg-brand/10" : i === code.length ? "border-foreground bg-white/5" : "border-white/30 bg-white/5"}`}
                >
                  {code[i]}
                </span>
              ))}
              <input
                ref={codeInput}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Six digit code"
                className="absolute inset-0 size-full cursor-text text-base opacity-0"
                value={code}
                readOnly={busy}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(value);
                  setError("");
                  if (value.length === 6) verify(value);
                }}
              />
            </div>
            <p role="alert" className="min-h-5 text-sm">
              {error}
            </p>
            <button type="button" className={link} onClick={() => sendCode()} disabled={busy}>
              Send a new code
            </button>
            <button
              type="button"
              className={link}
              onClick={() => {
                setStep("email");
                setCode("");
                setError("");
              }}
            >
              Use another address
            </button>
          </>
        )}
        {/* Where Clerk puts its bot check when the instance turns one on. */}
        <div id="clerk-captcha" />
      </div>
    </main>
  );
}

export const demoLink = (
  <Link href="/" className={`${link} flex items-center`}>
    Just looking? See the demo
  </Link>
);

export const signInLink = (
  <p className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
    Already have an account?
    <Link href="/sign-in" className="hit-44 inline-flex min-h-11 items-center px-1 font-semibold text-foreground underline underline-offset-4">
      Sign in
    </Link>
  </p>
);
