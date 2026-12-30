"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "@/features/commerce/components/LoginForm";
import { shop } from "@/features/commerce/browser";

export default function LoginPage() {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-sm">
      <LoginForm client={shop} onDone={() => router.push("/orders")} />
    </div>
  );
}
