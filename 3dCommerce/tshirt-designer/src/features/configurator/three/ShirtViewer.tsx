"use client";

import { Component, ReactNode, Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { Loader2, TriangleAlert } from "lucide-react";
import { useDesignerStore } from "../store/designerStore";
import { textureBridge } from "../engine/textureBridge";
import { Lighting } from "./Lighting";
import { ShirtModel } from "./ShirtModel";
import { CameraController } from "./CameraController";
import { STUDIO_BACKDROP } from "./studio";

/** Wire R3F's invalidate() into the texture bridge for on-demand rendering. */
function InvalidateBridge() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    textureBridge.setInvalidate(invalidate);
    return () => textureBridge.setInvalidate(null);
  }, [invalidate]);
  return null;
}

function Loader() {
  return (
    <Html center>
      <div className="flex flex-col items-center gap-3 text-neutral-500">
        <Loader2 className="h-7 w-7 animate-spin" />
        <span className="text-sm font-medium">Loading shirt…</span>
      </div>
    </Html>
  );
}

class ModelErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <Html center>
          <div className="flex w-56 flex-col items-center gap-2 border border-red-200 bg-white p-4 text-center text-red-600">
            <TriangleAlert className="h-6 w-6" />
            <span className="text-sm font-medium">
              Couldn&apos;t load the 3D model.
            </span>
          </div>
        </Html>
      );
    }
    return this.props.children;
  }
}

class ViewerBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed ? <p role="status" className="p-4 text-sm">3D preview unavailable. You can continue in the 2D editor.</p> : this.props.children;}
}

export function ShirtViewer() {
  const product = useDesignerStore((s) => s.product);
  const color = useDesignerStore((s) => s.shirtColor);

  return (
    <ViewerBoundary><Canvas
      shadows
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      camera={{ position: [0, -0.1, 1.9], fov: 30, near: 0.1, far: 100 }}
    >
      <InvalidateBridge />
      <color attach="background" args={[STUDIO_BACKDROP]} />
      <Lighting />
      <Suspense fallback={<Loader />}>
        <ModelErrorBoundary>
          <ShirtModel product={product} color={color} />
        </ModelErrorBoundary>
        <ContactShadows
          position={[0, -0.5, 0]}
          opacity={0.45}
          scale={1.6}
          blur={3}
          far={1}
          resolution={512}
          color="#000000"
        />
      </Suspense>
      <CameraController />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={0.8}
        maxDistance={3}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={(Math.PI * 3) / 4}
        enableDamping
        dampingFactor={0.1}
      />
    </Canvas></ViewerBoundary>
  );
}
