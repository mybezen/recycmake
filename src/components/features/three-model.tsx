"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import * as THREE from "three";
import WebGL from "three/addons/capabilities/WebGL.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { useReducedMotion } from "motion/react";

let webGLAvailable: boolean | undefined;

type ThreeModelProps = {
  src: string;
  label: string;
  className?: string;
  interactive?: boolean;
  style?: CSSProperties;
  fallback?: ReactNode;
};

export function ThreeModel({
  src,
  label,
  className,
  interactive = false,
  style,
  fallback,
}: ThreeModelProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [useFallback, setUseFallback] = useState(webGLAvailable === false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (webGLAvailable === undefined)
      webGLAvailable = WebGL.isWebGL2Available();
    if (!webGLAvailable) {
      window.setTimeout(() => setUseFallback(true), 0);
      return;
    }

    let disposed = false;
    let frame = 0;
    let visible = false;
    let model: THREE.Group | null = null;
    let modelBaseY = 0;
    let controls: OrbitControls | null = null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    camera.position.z = 3.6;
    scene.add(new THREE.HemisphereLight(0xe9f2dd, 0x18251d, 1.35));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.8);
    key.position.set(-3, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xb8d4a7, 1.5);
    rim.position.set(2, 2, -4);
    scene.add(rim);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      webGLAvailable = false;
      window.setTimeout(() => setUseFallback(true), 0);
      return;
    }
    const timer = new THREE.Timer();
    timer.connect(document);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const render = () => renderer.render(scene, camera);
    if (interactive) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.autoRotate = false;
      controls.cursorStyle = "grab";
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.enableDamping = !reduceMotion;
      if (reduceMotion) controls.addEventListener("change", render);
    }
    const animate = (time: number) => {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      timer.update(time);
      if (model) {
        model.position.y = modelBaseY + Math.sin(timer.getElapsed() * 0.8) * 0.035;
      }
      controls?.update();
      render();
      if (!reduceMotion) frame = window.requestAnimationFrame(animate);
    };
    const start = () => {
      if (disposed || frame || !visible || document.hidden) return;
      if (reduceMotion) render();
      else frame = window.requestAnimationFrame(animate);
    };
    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    });
    intersectionObserver.observe(host);
    const onVisibilityChange = () => {
      if (document.hidden && frame) window.cancelAnimationFrame(frame);
      frame = 0;
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    new GLTFLoader().load(
      src,
      ({ scene: loadedScene }) => {
        if (disposed) {
          disposeModel(loadedScene);
          return;
        }
        model = loadedScene;
        if (src.endsWith("3darrow.glb")) {
          model.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            for (const material of materials) {
              if (!(material instanceof THREE.MeshStandardMaterial)) continue;
              material.emissive.set("#a3b18a");
              material.emissiveIntensity = 0.12;
              material.metalness = 0.12;
              material.roughness = 0.38;
            }
          });
        }
        const bounds = new THREE.Box3().setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const maxSize = Math.max(size.x, size.y, size.z) || 1;
        model.scale.setScalar(1.8 / maxSize);
        model.position.copy(center.multiplyScalar(-model.scale.x));
        modelBaseY = model.position.y;
        scene.add(model);
        resize();
        start();
      },
      undefined,
      () => {
        if (!disposed) host.dataset.loadError = "true";
      },
    );
    resize();

    return () => {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controls?.dispose();
      timer.dispose();
      if (model) disposeModel(model);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [interactive, reduceMotion, src]);

  const modelStyle = { position: "absolute" as const, inset: 0, ...style };
  return useFallback ? (
    <div
      className={`${className ?? ""} webgl-model-fallback`}
      style={modelStyle}
      role="img"
      aria-label={label}
    >
      {fallback}
    </div>
  ) : (
    <div
      ref={hostRef}
      className={className}
      style={modelStyle}
      role="img"
      aria-label={label}
    />
  );
}

function disposeModel(model: THREE.Object3D) {
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}
