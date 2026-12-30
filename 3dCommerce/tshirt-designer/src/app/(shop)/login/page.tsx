"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "@/features/commerce/components/LoginForm";
import { shop } from "@/features/commerce/browser";

export default function LoginPage() {
  const router = useRouter();
  return (
    <div className="py-6">
      <LoginForm client={shop} onDone={() => router.push("/orders")} />
    </div>
  );
}
