"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useDesignerStore } from "../store/designerStore";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

import { sceneCapture } from "../engine/sceneCapture";

interface Anim {
  nonce: number;
  elapsed: number;
  duration: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
}

interface OrbitLike {
  target: THREE.Vector3;
  update: () => void;
}

/**
 * Smoothly animates the camera between named presets (~500ms eased) whenever
 * the store's cameraView changes. Works with frameloop="demand" by requesting
 * frames only while a transition is in flight.
 */
export function CameraController() {
  const view = useDesignerStore((s) => s.cameraView);
  const cameraNonce = useDesignerStore((s) => s.cameraNonce);
  const product = useDesignerStore((s) => s.product);
  const controls = useThree((s) => s.controls) as OrbitLike | null;
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const anim = useRef<Anim | null>(null);

  useEffect(() => {
    const preset = product.cameraPresets.find((p) => p.view === view);
    if (!preset || !controls) return;
    anim.current = {
      nonce: cameraNonce,
      elapsed: 0,
      duration: 0.5,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...preset.position),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...preset.target),
    };
    invalidate();
  }, [view, cameraNonce, controls, product, camera, invalidate]);

  useFrame((_, delta) => {
    const a = anim.current;
    if (!a || !controls) return;
    a.elapsed = Math.min(a.duration, a.elapsed + delta);
    const t = easeInOutCubic(a.elapsed / a.duration);
    camera.position.lerpVectors(a.fromPos, a.toPos, t);
    controls.target.lerpVectors(a.fromTarget, a.toTarget, t);
    controls.update();
    if (a.elapsed >= a.duration) {
      sceneCapture.markSettled(a.nonce);
      anim.current = null;
    } else {
      invalidate();
    }
  });

  return null;
}
