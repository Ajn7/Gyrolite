"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Loader2 } from "lucide-react";
import { Html } from "@react-three/drei";
import { Lighting } from "./Lighting";
import { ShirtModel } from "./ShirtModel";
import { CLASSIC_TEE } from "../config/products";

/** Auto-rotating showcase shirt for the landing hero. */
export function HeroShirt({
  color = "#1c1c1e",
  enableRotate = true,
}: {
  color?: string;
  /** Disable manual drag-rotate (e.g. on touch) so the page can scroll freely. */
  enableRotate?: boolean;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, -0.1, 1.9], fov: 30 }}
      gl={{ antialias: true }}
    >
      <Lighting />
      <Suspense
        fallback={
          <Html center>
            <Loader2 className="h-6 w-6 animate-spin text-neutral-300" />
          </Html>
        }
      >
        <ShirtModel product={CLASSIC_TEE} color={color} />
        <ContactShadows
          position={[0, -0.5, 0]}
          opacity={0.45}
          scale={1.6}
          blur={3}
          far={1}
        />
      </Suspense>
      <OrbitControls
        enableRotate={enableRotate}
        enablePan={false}
        enableZoom={false}
        target={[0, -0.1, 0]}
        autoRotate
        autoRotateSpeed={1.4}
        minPolarAngle={Math.PI / 2.4}
        maxPolarAngle={Math.PI / 2.4}
      />
    </Canvas>
  );
}
