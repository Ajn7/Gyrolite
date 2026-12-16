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
export function HeroShirt({ color = "#2f4bd6" }: { color?: string }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, -0.02, 1.35], fov: 30 }}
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
          position={[0, -0.38, 0]}
          opacity={0.3}
          scale={2.2}
          blur={2.6}
          far={1}
        />
      </Suspense>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={1.4}
        minPolarAngle={Math.PI / 2.4}
        maxPolarAngle={Math.PI / 2.4}
      />
    </Canvas>
  );
}
