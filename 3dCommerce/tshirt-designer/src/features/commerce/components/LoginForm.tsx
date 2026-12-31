"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { CommerceClient } from "../client";
import { normalizeMobile } from "../lib/phone";
import { OTP_LENGTH } from "../lib/otp";

export interface LoginFormProps {
  client: Pick<CommerceClient, "sendOtp" | "verifyOtp" | "saveProfile">;
  onDone: () => void;
}

/** "+919876543210" -> "+91 98765 43210" */
const displayMobile = (e164: string) =>
  `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;

function FieldError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="anim-shake text-sm text-red-600">
      {message}
    </p>
  );
}

/** Compact centered card shared by every login step. */
function LoginCard({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section className="anim-fade-up mx-auto w-full max-w-sm border border-neutral-200 bg-white p-6 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.25)] sm:p-8">
      <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-neutral-500">{note}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Verify errors that are about server setup, not the code typed. */
const SETUP_PROBLEM = /SUPABASE_|setup|unavailable/i;

/** Seconds before another OTP may be requested. */
export const RESEND_AFTER_SECONDS = 30;

export function LoginForm({ client, onDone }: LoginFormProps) {
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [code, setCode] = useState("");
  const [askName, setAskName] = useState(false);
  const [name, setName] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  // Bumped on every error so the <FieldError> remounts and replays its shake.
  const [shakeKey, setShakeKey] = useState(0);
  const showError = (message: string) => {
    setError(message);
    setShakeKey((k) => k + 1);
  };

  const ticking = wait > 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setWait((w) => Math.max(w - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  const send = async (to: string) => {
    const sent = await client.sendOtp(to);
    setDemoCode(sent.demoCode ?? null);
    setPhone(to);
    setWait(RESEND_AFTER_SECONDS);
  };

  const requestOtp = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeMobile(mobile);
    if (!normalized) {
      showError("Enter a valid 10-digit mobile number");
      return;
    }
    setError("");
    setSending(true);
    try {
      await send(normalized);
    } catch (cause) {
      showError(`Couldn't send the code. ${(cause as Error).message}`);
    } finally {
      setSending(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    let isNew: boolean;
    try {
      ({ isNew } = await client.verifyOtp(phone!, code));
    } catch (cause) {
      const message = (cause as Error).message;
      // Server setup problems keep their reason; anything else is a bad code.
      showError(
        SETUP_PROBLEM.test(message)
          ? message
          : "Incorrect or expired code. Try again.",
      );
      setVerifying(false);
      return;
    }
    setError("");
    setVerifying(false);
    if (isNew) setAskName(true);
    else onDone();
  };

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await client.saveProfile(name.trim());
    } catch (cause) {
      showError((cause as Error).message);
      setSaving(false);
      return;
    }
    onDone();
  };

  if (askName) {
    return (
      <LoginCard
        key="name"
        title="What's your name?"
        note="We'll use it on your orders."
      >
        <form onSubmit={saveName} className="space-y-4">
          <div>
            <label htmlFor="login-name" className="meta text-neutral-500">
              Your name
            </label>
            <input
              id="login-name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 h-11 w-full border border-neutral-300 px-3 text-sm outline-none focus:border-neutral-900"
            />
          </div>
          <FieldError key={shakeKey} message={error} />
          <Button type="submit" size="lg" className="w-full" loading={saving}>
            Continue
          </Button>
        </form>
      </LoginCard>
    );
  }

  if (phone) {
    return (
      <LoginCard
        key="otp"
        title="Verify your number"
        note="Enter the 6-digit code we sent you."
      >
        <form onSubmit={verify} noValidate className="space-y-4">
          <p className="text-sm text-neutral-600">
            Sent to {displayMobile(phone)}
          </p>
          {demoCode && (
            <p
              role="status"
              className="anim-fade-up border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              Demo mode: use OTP {demoCode}
            </p>
          )}
          <div>
            <label htmlFor="login-otp" className="meta text-neutral-500">
              Enter OTP
            </label>
            <input
              id="login-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_LENGTH}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="mt-2 h-11 w-full border border-neutral-300 px-3 text-center font-mono text-lg tracking-[0.5em] outline-none focus:border-neutral-900"
            />
          </div>
          <FieldError key={shakeKey} message={error} />
          <Button type="submit" size="lg" className="w-full" loading={verifying}>
            Verify
          </Button>
          <button
            type="button"
            disabled={wait > 0 || sending}
            onClick={() => {
              setSending(true);
              send(phone)
                .catch((cause) =>
                  showError(
                    `Couldn't send the code. ${(cause as Error).message}`,
                  ),
                )
                .finally(() => setSending(false));
            }}
            className="text-sm font-semibold underline underline-offset-4 disabled:text-neutral-400 disabled:no-underline"
          >
            {wait > 0 ? `Resend OTP in ${wait}s` : "Resend OTP"}
          </button>
        </form>
      </LoginCard>
    );
  }

  return (
    <LoginCard
      key="mobile"
      title="Log in or sign up"
      note="We'll text a 6-digit code to your mobile."
    >
      <form onSubmit={requestOtp} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-mobile" className="meta text-neutral-500">
            Mobile number
          </label>
          <div className="mt-2 flex border border-neutral-300 focus-within:border-neutral-900">
            <span
              aria-hidden
              className="flex items-center border-r border-neutral-300 px-3 text-sm text-neutral-500"
            >
              +91
            </span>
            <input
              id="login-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="h-11 flex-1 px-3 text-sm outline-none"
            />
          </div>
        </div>
        <FieldError key={shakeKey} message={error} />
        <Button type="submit" size="lg" className="w-full" loading={sending}>
          Get OTP
        </Button>
      </form>
    </LoginCard>
  );
}
