"use client";

import { useEffect, useMemo, useState } from "react";
import { useGLTF, Decal } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { textureBridge } from "../engine/textureBridge";
import { sceneCapture } from "../engine/sceneCapture";
import { reshapeGarment } from "../geometry/reshapeGarment";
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
  // `modelScene` is the raw GLB (default material, no lights). `scene` is the
  // live R3F root — the colored mesh, decals and lighting the shopper sees.
  const { scene: modelScene } = useGLTF(product.modelUrl);
  const { gl, camera, scene } = useThree();

  // Find the first mesh in the GLB so we don't hardcode a node name.
  const source = useMemo<THREE.Mesh | null>(() => {
    let found: THREE.Mesh | null = null;
    modelScene.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
    return found;
  }, [modelScene]);

  // Apply the product's fit (e.g. oversized cut) to a copy of the geometry so
  // the cached GLB stays untouched. Original normals are kept: recomputing
  // them would expose hard seams along the mesh's UV splits.
  const geometry = useMemo<THREE.BufferGeometry | null>(() => {
    if (!source) return null;
    if (!product.fit) return source.geometry;
    const reshaped = source.geometry.clone();
    const pos = reshaped.getAttribute("position");
    const flat = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      flat[i * 3] = pos.getX(i);
      flat[i * 3 + 1] = pos.getY(i);
      flat[i * 3 + 2] = pos.getZ(i);
    }
    reshaped.setAttribute(
      "position",
      new THREE.BufferAttribute(reshapeGarment(flat, product.fit), 3),
    );
    reshaped.computeBoundingBox();
    reshaped.computeBoundingSphere();
    return reshaped;
  }, [source, product.fit]);

  useEffect(() => {
    return () => {
      if (geometry && geometry !== source?.geometry) geometry.dispose();
    };
  }, [geometry, source]);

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

  // Register a clean-view capture for the export engine. It renders the live
  // R3F root scene (colored shirt + decals + lighting) — not the raw GLB, which
  // has no lights and would read back as a flat black silhouette.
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

  if (!geometry || !material) return null;

  return (
    <group
      scale={product.model.scale}
      position={product.model.position}
      dispose={null}
    >
      <mesh
        geometry={geometry}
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
