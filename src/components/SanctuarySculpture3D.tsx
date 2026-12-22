"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { RitualWorld } from "@/data/spa";

interface Props {
  ritual: RitualWorld;
  className?: string;
}

interface Mood {
  water: number;
  deep: number;
  key: number;
  keyIntensity: number;
  rim: number;
  cadence: number;
  elevation: number;
  fog: number;
  stoneTint: number;
}

const MOODS: Record<RitualWorld, Mood> = {
  "Deep Tissue & Basalt Stone": { water: 0x3a2a24, deep: 0x140f10, key: 0xffc58a, keyIntensity: 2.6, rim: 0x9c5b46, cadence: 0.55, elevation: 0.0, fog: 0x1c1618, stoneTint: 0x2b2624 },
  "Botanical Facial & Glow": { water: 0x4a3236, deep: 0x1a1216, key: 0xffd9c2, keyIntensity: 2.9, rim: 0xc98a72, cadence: 0.85, elevation: 0.18, fog: 0x221a1d, stoneTint: 0x3a2f2c },
  "Hair Atelier & Scalp Ritual": { water: 0x2c3a32, deep: 0x101614, key: 0xe8f0dc, keyIntensity: 2.4, rim: 0x7e9a84, cadence: 1.25, elevation: 0.34, fog: 0x171c19, stoneTint: 0x2a2e2a },
  "Half-Day Sanctuary Escape": { water: 0x4a3526, deep: 0x1a120e, key: 0xffb56b, keyIntensity: 3.2, rim: 0xb99566, cadence: 0.42, elevation: 0.55, fog: 0x201713, stoneTint: 0x332a24 },
};

function stoneTexture(base: string, speck: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = speck;
    ctx.globalAlpha = Math.random() * 0.25;
    const s = Math.random() * 2.2 + 0.4;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s);
  }
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = speck;
    ctx.lineWidth = Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + Math.random() * 14 - 7, 170, y + Math.random() * 14 - 7, 256, y + Math.random() * 8 - 4);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const WATER_VERT = `
  uniform float uTime;
  uniform float uCadence;
  varying vec2 vUv;
  varying float vWave;
  void main() {
    vUv = uv;
    vec3 p = position;
    float r = length(p.xy);
    float w = sin(r * 9.0 - uTime * 1.6 * uCadence) * 0.035 * smoothstep(0.0, 1.2, r) * smoothstep(6.0, 2.0, r);
    p.z += w;
    vWave = w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const WATER_FRAG = `
  uniform float uTime;
  uniform float uCadence;
  uniform vec3 uWater;
  uniform vec3 uDeep;
  uniform vec3 uLight;
  varying vec2 vUv;
  varying float vWave;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    float a = hash(i); float b = hash(i + vec2(1.0, 0.0)); float c = hash(i + vec2(0.0, 1.0)); float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }
  void main() {
    vec2 p = (vUv - 0.5) * 12.0;
    float r = length(p);
    float t = uTime * uCadence;
    // concentric ripple rings emanating from the stones
    float rings = sin(r * 7.5 - t * 2.2) * 0.5 + 0.5;
    rings = pow(rings, 6.0);
    float rings2 = sin(r * 3.2 - t * 1.3 + 1.7) * 0.5 + 0.5;
    rings2 = pow(rings2, 10.0);
    // golden-hour caustic shimmer
    float n1 = noise(p * 1.6 + vec2(t * 0.25, -t * 0.18));
    float n2 = noise(p * 2.3 - vec2(t * 0.2, t * 0.27) + 4.0);
    float caustic = pow(1.0 - abs(n1 - n2), 9.0);
    float fade = smoothstep(6.0, 1.4, r);
    vec3 col = mix(uDeep, uWater, smoothstep(0.0, 3.5, r) * 0.8 + 0.2);
    col += uLight * rings * 0.22 * fade;
    col += uLight * rings2 * 0.14 * fade;
    col += uLight * caustic * 0.42 * fade;
    col += uLight * vWave * 1.2;
    float alpha = smoothstep(6.0, 4.2, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

export default function SanctuarySculpture3D({ ritual, className = "" }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const ritualRef = useRef<RitualWorld>(ritual);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    ritualRef.current = ritual;
  }, [ritual]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 2.6, 8.2);
    camera.lookAt(0, 0.9, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    mount.appendChild(renderer.domElement);

    const initial = MOODS[ritualRef.current];
    scene.fog = new THREE.FogExp2(initial.fog, 0.045);

    // Water
    const waterUniforms = {
      uTime: { value: 0 },
      uCadence: { value: initial.cadence },
      uWater: { value: new THREE.Color(initial.water) },
      uDeep: { value: new THREE.Color(initial.deep) },
      uLight: { value: new THREE.Color(initial.key) },
    };
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(6, 160),
      new THREE.ShaderMaterial({ uniforms: waterUniforms, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.02;
    scene.add(water);

    const basin = new THREE.Mesh(new THREE.CircleGeometry(6.2, 96), new THREE.MeshStandardMaterial({ color: 0x120d0e, roughness: 0.9 }));
    basin.rotation.x = -Math.PI / 2;
    basin.position.y = -0.08;
    basin.receiveShadow = true;
    scene.add(basin);

    // Concentric softly glowing ripple rings (thin tori)
    const ringGroup = new THREE.Group();
    const ringMats: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.MeshBasicMaterial({ color: initial.key, transparent: true, opacity: 0.18, depthWrite: false });
      ringMats.push(m);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 160), m);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.005;
      ringGroup.add(ring);
    }
    scene.add(ringGroup);

    // Stone stack
    const basaltTex = stoneTexture("#2a2624", "#8a7a6a");
    const travTex = stoneTexture("#cdb99b", "#6e5a42");
    const basaltMat = new THREE.MeshStandardMaterial({ map: basaltTex, color: initial.stoneTint, roughness: 0.38, metalness: 0.08 });
    const travMat = new THREE.MeshStandardMaterial({ map: travTex, color: 0xd9c6a8, roughness: 0.82, metalness: 0.0 });

    const sculpture = new THREE.Group();
    const stoneDefs = [
      { r: 1.25, h: 0.42, mat: basaltMat, rot: 0.2 },
      { r: 1.02, h: 0.36, mat: travMat, rot: -0.5 },
      { r: 0.82, h: 0.32, mat: basaltMat, rot: 0.9 },
      { r: 0.62, h: 0.28, mat: travMat, rot: -1.2 },
      { r: 0.42, h: 0.24, mat: basaltMat, rot: 1.6 },
    ];
    const stones: THREE.Mesh[] = [];
    stoneDefs.forEach((d, i) => {
      const geo = new THREE.SphereGeometry(1, 64, 40);
      const m = new THREE.Mesh(geo, d.mat);
      m.scale.set(d.r, d.h, d.r * (0.92 + (i % 2) * 0.08));
      m.rotation.y = d.rot;
      m.castShadow = true;
      m.receiveShadow = true;
      sculpture.add(m);
      stones.push(m);
    });
    // small satellite pebbles
    const pebbles: THREE.Mesh[] = [];
    [[-2.1, 0.7, 0.32], [1.9, -1.1, 0.26], [-1.4, -1.7, 0.2]].forEach(([x, z, r], i) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), i % 2 ? travMat : basaltMat);
      p.scale.set(r * 1.3, r * 0.42, r);
      p.position.set(x, r * 0.2, z);
      p.castShadow = true;
      scene.add(p);
      pebbles.push(p);
    });
    scene.add(sculpture);

    // pedestal slab of travertine just above water
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.16, 72), travMat);
    slab.position.y = 0.05;
    slab.receiveShadow = true;
    scene.add(slab);

    // Lights
    const hemi = new THREE.HemisphereLight(0xf3e6d6, 0x1c1618, 0.55);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(initial.key, initial.keyIntensity);
    key.position.set(3.5, 5.5, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    scene.add(key);
    const rim = new THREE.PointLight(initial.rim, 18, 14, 1.6);
    rim.position.set(-3.2, 1.6, -2.4);
    scene.add(rim);
    const fill = new THREE.PointLight(0xf3ede4, 6, 12, 1.8);
    fill.position.set(-2, 3, 4);
    scene.add(fill);

    // interaction
    let targetRotY = 0.3;
    let rotY = 0.3;
    let targetTilt = 0;
    let tilt = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (dragging) {
        targetRotY += (e.clientX - lastX) * 0.008;
        targetTilt = THREE.MathUtils.clamp(targetTilt + (e.clientY - lastY) * 0.003, -0.25, 0.35);
        lastX = e.clientX; lastY = e.clientY;
      } else if (e.pointerType === "mouse") {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        hoverX = nx; hoverY = ny;
      }
    };
    const onUp = () => { dragging = false; };
    let hoverX = 0;
    let hoverY = 0;
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const narrow = w / h < 0.95;
      camera.fov = narrow ? 42 : 34;
      camera.position.set(0, narrow ? 3.0 : 2.6, narrow ? 9.6 : 8.2);
      camera.lookAt(0, 0.95, 0);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const clock = new THREE.Clock();
    let raf = 0;
    let current = { ...initial };
    const tmpA = new THREE.Color();
    const lerpMood = (dt: number) => {
      const m = MOODS[ritualRef.current];
      const k = 1 - Math.pow(0.08, dt);
      current.cadence += (m.cadence - current.cadence) * k;
      current.elevation += (m.elevation - current.elevation) * k;
      current.keyIntensity += (m.keyIntensity - current.keyIntensity) * k;
      waterUniforms.uCadence.value = current.cadence;
      (waterUniforms.uWater.value as THREE.Color).lerp(tmpA.set(m.water), k);
      (waterUniforms.uDeep.value as THREE.Color).lerp(tmpA.set(m.deep), k);
      (waterUniforms.uLight.value as THREE.Color).lerp(tmpA.set(m.key), k);
      key.color.lerp(tmpA.set(m.key), k);
      key.intensity = current.keyIntensity;
      rim.color.lerp(tmpA.set(m.rim), k);
      ringMats.forEach((rm) => rm.color.lerp(tmpA.set(m.key), k));
      basaltMat.color.lerp(tmpA.set(m.stoneTint), k);
      (scene.fog as THREE.FogExp2).color.lerp(tmpA.set(m.fog), k);
    };

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      waterUniforms.uTime.value = t;
      lerpMood(dt);

      // floating stones with gentle elevation that responds to ritual
      let y = 0.13 + current.elevation;
      stones.forEach((s, i) => {
        const h = stoneDefs[i].h;
        const gap = i === 0 ? 0 : 0.03 + current.elevation * 0.22;
        y += (i === 0 ? h : stoneDefs[i - 1].h) + gap;
        const bob = Math.sin(t * (0.6 + current.cadence * 0.25) + i * 0.7) * (0.018 + i * 0.006);
        s.position.y += ((y + bob) - s.position.y) * Math.min(1, dt * 3);
        s.rotation.y = stoneDefs[i].rot + Math.sin(t * 0.18 + i) * 0.06 + i * t * 0.015 * (i % 2 ? -1 : 1);
      });
      pebbles.forEach((p, i) => { p.position.y = p.scale.y * 0.45 + Math.sin(t * 0.5 + i * 2) * 0.01; });

      ringGroup.children.forEach((ring, i) => {
        const phase = ((t * current.cadence * 0.35 + i / ringGroup.children.length) % 1);
        const radius = 1.5 + phase * 4.2;
        ring.scale.set(radius, radius, 1);
        ringMats[i].opacity = (1 - phase) * 0.28 * Math.min(1, phase * 6);
      });

      rotY += (targetRotY + hoverX * 0.35 + (dragging ? 0 : t * 0.04) - rotY) * Math.min(1, dt * 2.2);
      tilt += (targetTilt + hoverY * 0.12 - tilt) * Math.min(1, dt * 2.2);
      sculpture.rotation.y = rotY;
      scene.rotation.x = tilt * 0.3;

      renderer.render(scene, camera);
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else if (mat) mat.dispose();
      });
      basaltTex.dispose();
      travTex.dispose();
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, []);

  return (
    <div className={`relative h-full w-full ${className}`}>
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" aria-label="Interactive 3D sanctuary stone and water sculpture" role="img" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative h-40 w-40">
            <div className="absolute inset-0 rounded-full border border-[#F3EDE4]/15 animate-breathe" />
            <div className="absolute inset-6 rounded-full border border-[#B99566]/30 animate-breathe" />
            <div className="absolute left-1/2 top-1/2 h-12 w-20 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[#2a2624]" />
            {failed && <p className="absolute -bottom-8 left-1/2 w-56 -translate-x-1/2 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4]/60">Stone & water study</p>}
          </div>
        </div>
      )}
    </div>
  );
}
