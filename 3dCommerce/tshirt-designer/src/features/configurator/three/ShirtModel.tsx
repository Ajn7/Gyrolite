"use client";

import { useEffect, useMemo, useState } from "react";
import { useGLTF, Decal } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { textureBridge } from "../engine/textureBridge";
import { sceneCapture } from "../engine/sceneCapture";
import type { ProductConfig, ShirtSide } from "../types";

/** Subscribe to the live CanvasTexture for a side. */
function useSideTexture(side: ShirtSide) {
  const [tex, setTex] = useState<THREE.Texture | null>(() =>
    textureBridge.getTexture(side),
  );
  useEffect(() => {
    setTex(textureBridge.getTexture(side));
    return textureBridge.subscribe(() =>
      setTex(textureBridge.getTexture(side)),
    );
  }, [side]);
  return tex;
}

interface ShirtModelProps {
  product: ProductConfig;
  color: string;
}

export function ShirtModel({ product, color }: ShirtModelProps) {
  const { scene } = useGLTF(product.modelUrl);
  const { gl, camera } = useThree();

  // Find the first mesh in the GLB so we don't hardcode a node name.
  const source = useMemo<THREE.Mesh | null>(() => {
    let found: THREE.Mesh | null = null;
    scene.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
    return found;
  }, [scene]);

  // Clone the material so recolouring never mutates the cached GLB. Keep the
  // original maps/normals so fabric folds and shading survive the tint.
  const material = useMemo<THREE.MeshStandardMaterial | null>(() => {
    if (!source) return null;
    const base = Array.isArray(source.material)
      ? source.material[0]
      : source.material;
    const mat = (base as THREE.MeshStandardMaterial).clone();
    mat.roughness = product.model.roughness;
    mat.metalness = product.model.metalness;
    return mat;
  }, [source, product.model.roughness, product.model.metalness]);

  useEffect(() => {
    if (material) material.color.set(color);
    textureBridge.requestFrame();
  }, [material, color]);

  const frontTex = useSideTexture("front");
  const backTex = useSideTexture("back");

  // Register a clean-view capture for the export engine.
  useEffect(() => {
    sceneCapture.register({
      render: () => {
        // Render two frames so any render-target-based effects (env map,
        // contact shadows) are resolved before we read the framebuffer.
        gl.render(scene, camera as THREE.Camera);
        gl.render(scene, camera as THREE.Camera);
        return gl.domElement.toDataURL("image/png");
      },
    });
    return () => sceneCapture.clear();
  }, [gl, scene, camera]);

  const frontDecal = product.decals.find((d) => d.side === "front");
  const backDecal = product.decals.find((d) => d.side === "back");

  if (!source || !material) return null;

  return (
    <group
      scale={product.model.scale}
      position={product.model.position}
      dispose={null}
    >
      <mesh
        geometry={source.geometry}
        material={material}
        castShadow
        receiveShadow
      >
        {frontTex && frontDecal && (
          <Decal
            position={frontDecal.position}
            rotation={frontDecal.rotation}
            scale={frontDecal.scale}
          >
            <meshStandardMaterial
              map={frontTex}
              transparent
              polygonOffset
              polygonOffsetFactor={-8}
              roughness={0.7}
              depthTest
              alphaTest={0.02}
            />
          </Decal>
        )}
        {backTex && backDecal && (
          <Decal
            position={backDecal.position}
            rotation={backDecal.rotation}
            scale={backDecal.scale}
          >
            <meshStandardMaterial
              map={backTex}
              transparent
              polygonOffset
              polygonOffsetFactor={-8}
              roughness={0.7}
              depthTest
              alphaTest={0.02}
            />
          </Decal>
        )}
      </mesh>
    </group>
  );
}

// Preload the default model for faster first paint.
useGLTF.preload("/models/shirt.glb");
