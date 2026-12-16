"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

// The configurator is heavy (Three.js + Fabric.js) and browser-only.
const Configurator = dynamic(
  () =>
    import("@/features/configurator/components/Configurator").then(
      (m) => m.Configurator,
    ),
  {
    ssr: false,
    loading: () => <FullscreenLoader />,
  },
);

function FullscreenLoader() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-neutral-50 text-neutral-400">
      <Loader2 className="h-7 w-7 animate-spin" />
    </div>
  );
}

export default function ConfiguratorPage() {
  return (
    <Suspense fallback={<FullscreenLoader />}>
      <Configurator />
    </Suspense>
  );
}
