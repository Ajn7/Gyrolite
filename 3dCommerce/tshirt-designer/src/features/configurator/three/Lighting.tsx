"use client";

import { Environment, Lightformer } from "@react-three/drei";

/**
 * Studio lighting. The environment is built from procedural Lightformers so it
 * needs no external HDR download — realistic soft reflections on the fabric
 * with no runtime CDN dependency.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight
        intensity={0.35}
        color="#ffffff"
        groundColor="#b0b0b0"
      />
      <directionalLight
        position={[3, 4, 4]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-4, 2, -2]} intensity={0.4} />
      <directionalLight position={[0, -1, -3]} intensity={0.25} />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2}
          position={[0, 2, 3]}
          scale={[6, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1}
          position={[-3, 1, 2]}
          scale={[3, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="ring"
          intensity={0.8}
          position={[4, 2, -2]}
          scale={[3, 3, 1]}
          color="#ffffff"
        />
      </Environment>
    </>
  );
}
