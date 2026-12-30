"use client";

import { useEffect, useState, type FormEvent } from "react";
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
    <p role="alert" className="text-sm text-red-600">
      {message}
    </p>
  );
}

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

  const ticking = wait > 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setWait((w) => Math.max(w - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  const send = async (to: string) => {
    await client.sendOtp(to);
    setPhone(to);
    setWait(RESEND_AFTER_SECONDS);
  };

  const requestOtp = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeMobile(mobile);
    if (!normalized) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    setError("");
    await send(normalized);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    let isNew: boolean;
    try {
      ({ isNew } = await client.verifyOtp(phone!, code));
    } catch {
      setError("Incorrect or expired code. Try again.");
      return;
    }
    setError("");
    if (isNew) setAskName(true);
    else onDone();
  };

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    await client.saveProfile(name.trim());
    onDone();
  };

  if (askName) {
    return (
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
        <Button type="submit" size="lg" className="w-full">
          Continue
        </Button>
      </form>
    );
  }

  if (phone) {
    return (
      <form onSubmit={verify} noValidate className="space-y-4">
        <p className="text-sm text-neutral-600">
          Sent to {displayMobile(phone)}
        </p>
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
        <FieldError message={error} />
        <Button type="submit" size="lg" className="w-full">
          Verify
        </Button>
        <button
          type="button"
          disabled={wait > 0}
          onClick={() => send(phone)}
          className="text-sm font-semibold underline underline-offset-4 disabled:text-neutral-400 disabled:no-underline"
        >
          {wait > 0 ? `Resend OTP in ${wait}s` : "Resend OTP"}
        </button>
      </form>
    );
  }

  return (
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
      <FieldError message={error} />
      <Button type="submit" size="lg" className="w-full">
        Get OTP
      </Button>
    </form>
  );
}
