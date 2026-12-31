"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LoginForm } from "@/features/commerce/components/LoginForm";
import { shop } from "@/features/commerce/browser";
import { PageLoading } from "@/components/ui/PageLoading";

/** Shows OTP login until the shopper is signed in, then the children. */
export function SignInGate({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    shop.signedIn().then(setSignedIn, (e: Error) => setError(e.message));
  }, []);
  if (error)
    return (
      <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        {error}
      </p>
    );
  if (signedIn === null) return <PageLoading label="Checking your session…" />;
  if (!signedIn) return <LoginForm client={shop} onDone={() => setSignedIn(true)} />;
  return <>{children}</>;
}
