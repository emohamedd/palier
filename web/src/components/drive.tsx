"use client";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { PartId } from "@/lib/parts";
export type { PartId };
/** Numbers match figure 1 and the spare parts table of the CB-400 manual. */
export const PARTS: { id: PartId; no: number; x: number; out: [number, number, number] }[] = [
  { id: "motor", no: 1, x: -2.75, out: [-1.75, 0, 0] },
  { id: "gearbox", no: 2, x: -1.2, out: [-1.0, 0, 0] },
  { id: "coupling", no: 3, x: -0.2, out: [-0.45, 0, 0] },
  { id: "housing", no: 4, x: 0.62, out: [0.1, 0, 0] },
  { id: "bearing", no: 5, x: 0.62, out: [1.0, 0, 0] },
  { id: "drum", no: 6, x: 2.35, out: [1.35, 0, 0] },
  { id: "guard", no: 7, x: 0.1, out: [0, 1.55, 0] },
];

function useMaterials() {
  return useMemo(() => {
    const m = (color: string, metalness: number, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
    return {
      paint: m("#93a67f", 0.1, 0.42), paintDark: m("#71845f", 0.1, 0.48), steel: m("#c3c8c9", 0.95, 0.27), dark: m("#3b4040", 0.8, 0.42),
      rubber: m("#23282a", 0.05, 0.82), brass: m("#b79a52", 0.9, 0.35), polymer: m("#2f6ea3", 0.05, 0.5), guard: m("#f2b705", 0.1, 0.5, { transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    };
  }, []);
}
type Mats = ReturnType<typeof useMaterials>;
const X: [number, number, number] = [0, 0, Math.PI / 2];

function Box({ s, p, m, r = 0.05 }: { s: [number, number, number]; p?: [number, number, number]; m: THREE.Material; r?: number }) {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 4, r), [s[0], s[1], s[2], r]); // eslint-disable-line
  return <mesh geometry={g} material={m} position={p} castShadow receiveShadow />;
}
function Cyl({ r, h, p, m, r2, seg = 56 }: { r: number; r2?: number; h: number; p?: [number, number, number]; m: THREE.Material; seg?: number }) {
  return <mesh rotation={X} position={p} material={m} castShadow receiveShadow><cylinderGeometry args={[r2 ?? r, r, h, seg]} /></mesh>;
}
function Bolts({ n, r, x, m, size = 0.05 }: { n: number; r: number; x: number; m: THREE.Material; size?: number }) {
  return <>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.4; return <Cyl key={i} r={size} h={0.07} seg={6} p={[x, Math.cos(a) * r, Math.sin(a) * r]} m={m} />; })}</>;
}
function Ring({ outer, inner, w, m, p }: { outer: number; inner: number; w: number; m: THREE.Material; p?: [number, number, number] }) {
  const g = useMemo(() => {
    const b = 0.025, h = w / 2;
    const pts = [[inner, -h + b], [inner + b, -h], [outer - b, -h], [outer, -h + b], [outer, h - b], [outer - b, h], [inner + b, h], [inner, h - b], [inner, -h + b]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 72);
  }, [outer, inner, w]);
  return <mesh geometry={g} rotation={X} position={p} material={m} castShadow receiveShadow />;
}

function Motor({ M }: { M: Mats }) {
  return <>
    <Cyl r={0.6} h={1.5} m={M.paint} />
    {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return <mesh key={i} position={[0.02, Math.cos(a) * 0.63, Math.sin(a) * 0.63]} rotation={[a, 0, 0]} material={M.paint} castShadow><boxGeometry args={[1.3, 0.16, 0.035]} /></mesh>; })}
    <Cyl r={0.72} h={0.36} p={[-0.86, 0, 0]} m={M.paintDark} r2={0.62} />
    <Cyl r={0.42} h={0.03} p={[-1.05, 0, 0]} m={M.dark} />
    {[0.16, 0.26, 0.36].map((r) => <mesh key={r} rotation={[0, Math.PI / 2, 0]} position={[-1.07, 0, 0]} material={M.paintDark}><torusGeometry args={[r, 0.018, 8, 48]} /></mesh>)}
    <Cyl r={0.74} h={0.14} p={[0.82, 0, 0]} m={M.paint} /><Bolts n={6} r={0.65} x={0.91} m={M.steel} />
    <Box s={[0.62, 0.34, 0.56]} p={[0.02, 0.82, 0]} m={M.paintDark} /><Box s={[0.5, 0.05, 0.44]} p={[0.02, 1.0, 0]} m={M.paint} r={0.02} />
    <mesh position={[0.02, 0.82, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={M.brass}><cylinderGeometry args={[0.075, 0.075, 0.14, 6]} /></mesh>
    <Cyl r={0.13} h={0.4} p={[1.05, 0, 0]} m={M.steel} />
    <Box s={[1.1, 0.1, 1.05]} p={[0.05, -0.74, 0]} m={M.paintDark} r={0.03} />
  </>;
}
function Gearbox({ M }: { M: Mats }) {
  return <>
    <Box s={[0.82, 1.32, 1.12]} p={[0, -0.06, 0]} m={M.paint} r={0.13} />
    <Cyl r={0.56} h={0.12} p={[0.45, 0, 0]} m={M.paintDark} /><Bolts n={8} r={0.48} x={0.53} m={M.steel} size={0.04} />
    <Cyl r={0.17} h={0.5} p={[0.65, 0, 0]} m={M.steel} />
    {[-0.36, -0.18, 0, 0.18, 0.36].map((y) => <Box key={y} s={[0.62, 0.045, 1.22]} p={[0, y + 0.02, 0]} m={M.paintDark} r={0.015} />)}
    <mesh position={[0, 0.66, 0]} material={M.brass} castShadow><cylinderGeometry args={[0.07, 0.07, 0.14, 6]} /></mesh>
    <mesh position={[0.12, -0.2, 0.6]} rotation={[Math.PI / 2, 0, 0]} material={M.polymer}><cylinderGeometry args={[0.1, 0.1, 0.06, 32]} /></mesh>
    <Box s={[1.04, 0.12, 1.36]} p={[0, -0.74, 0]} m={M.paintDark} r={0.03} />
  </>;
}
function Coupling({ M }: { M: Mats }) {
  return <>
    <Cyl r={0.36} h={0.16} p={[-0.13, 0, 0]} m={M.dark} /><Cyl r={0.36} h={0.16} p={[0.13, 0, 0]} m={M.dark} /><Cyl r={0.31} h={0.1} m={M.polymer} />
    <Cyl r={0.22} h={0.14} p={[-0.26, 0, 0]} m={M.dark} /><Cyl r={0.22} h={0.14} p={[0.26, 0, 0]} m={M.dark} /><Bolts n={6} r={0.28} x={0.23} m={M.steel} size={0.032} />
  </>;
}
function Housing({ M }: { M: Mats }) {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.95, -0.8); s.lineTo(0.95, -0.8); s.lineTo(0.95, -0.56); s.lineTo(0.7, -0.52); s.lineTo(0.62, -0.1);
    s.absarc(0, 0, 0.66, -0.15, Math.PI + 0.15, false); s.lineTo(-0.7, -0.52); s.lineTo(-0.95, -0.56); s.closePath();
    const h = new THREE.Path(); h.absarc(0, 0, 0.455, 0, Math.PI * 2, true); s.holes.push(h);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 });
    e.translate(0, 0, -0.2); e.rotateY(Math.PI / 2); return e;
  }, []);
  return <><mesh geometry={g} material={M.paint} castShadow receiveShadow />
    {[-0.82, 0.82].map((z) => <mesh key={z} position={[0, -0.5, z]} material={M.steel} castShadow><cylinderGeometry args={[0.085, 0.085, 0.12, 6]} /></mesh>)}
    <mesh position={[0, 0.74, 0]} material={M.brass}><cylinderGeometry args={[0.03, 0.045, 0.16, 12]} /></mesh></>;
}
function BearingPart({ M, hot }: { M: Mats; hot: React.RefObject<number> }) {
  const balls = useRef<THREE.Group>(null);
  const steel = useMemo(() => M.steel.clone(), [M]);
  const red = useMemo(() => new THREE.Color("#c01f16"), []);
  const warm = useRef(0);
  useFrame((_, dt) => {
    if (balls.current) balls.current.rotation.x += dt * 0.5;
    warm.current = THREE.MathUtils.damp(warm.current, hot.current, 4, dt);
    steel.color.copy(M.steel.color).lerp(red, warm.current);
    steel.metalness = 0.95 - 0.75 * warm.current;
    steel.emissive.setRGB(0.5 * warm.current, 0.02 * warm.current, 0.01 * warm.current);
  });
  return <>
    <Ring outer={0.45} inner={0.36} w={0.26} m={steel} /><Ring outer={0.25} inner={0.165} w={0.26} m={steel} />
    <group ref={balls}>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[0, Math.cos(a) * 0.305, Math.sin(a) * 0.305]} material={steel} castShadow><sphereGeometry args={[0.078, 28, 20]} /></mesh>; })}</group>
  </>;
}
function Drum({ M }: { M: Mats }) {
  return <><Cyl r={0.15} h={3.2} p={[-0.3, 0, 0]} m={M.steel} /><Cyl r={0.7} h={1.9} p={[0.3, 0, 0]} m={M.rubber} /><Cyl r={0.71} h={0.05} p={[-0.67, 0, 0]} m={M.steel} /><Cyl r={0.71} h={0.05} p={[1.27, 0, 0]} m={M.steel} />
    {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <mesh key={i} position={[0.3, Math.cos(a) * 0.7, Math.sin(a) * 0.7]} rotation={[a, 0, 0]} material={M.rubber}><boxGeometry args={[1.86, 0.03, 0.05]} /></mesh>; })}</>;
}
function Guard({ M }: { M: Mats }) {
  const g = useMemo(() => { const c = new THREE.CylinderGeometry(0.98, 0.98, 1.5, 48, 1, true, 0, Math.PI); c.rotateZ(Math.PI / 2); return c; }, []);
  return <group><mesh geometry={g} material={M.guard} castShadow />
    {[-0.72, 0.72].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={M.guard}><torusGeometry args={[0.98, 0.03, 8, 40, Math.PI]} /></mesh>)}</group>;
}

type Props = {
  /** 0 assembled, 1 taken apart. Read on each frame, so it can follow the scroll. */
  open: React.RefObject<number>;
  hot?: React.RefObject<number>;
  turning?: React.RefObject<number>;
  active?: PartId | null; onPick?: (id: PartId) => void; orbit?: boolean; view?: [number, number, number]; fit?: number; y?: number;
};

const clock = { zero: { current: 0 } as React.RefObject<number> };

function Scene({ open, hot = clock.zero, turning = clock.zero, active, onPick, fit = 9.4, y = 0 }: Props) {
  const M = useMaterials();
  const groups = useRef<Partial<Record<PartId, THREE.Group | null>>>({});
  const root = useRef<THREE.Group>(null);
  const now = useRef(0), at = useRef(0);
  const { gl, scene, viewport, invalidate } = useThree();
  const [over, setOver] = useState<PartId | null>(null);
  useEffect(() => {
    const p = new THREE.PMREMGenerator(gl);
    const env = p.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = env; scene.environmentIntensity = 0.55; invalidate();
    return () => { env.dispose(); p.dispose(); scene.environment = null; };
  }, [gl, scene, invalidate]);
  useEffect(() => { if (!onPick) return; document.body.style.cursor = over ? "pointer" : ""; return () => { document.body.style.cursor = ""; }; }, [over, onPick]);
  useFrame((_, dt) => {
    now.current = THREE.MathUtils.damp(now.current, open.current, 5, Math.min(dt, 0.05));
    at.current += dt * turning.current * 1.6;
    for (const p of PARTS) {
      const g = groups.current[p.id];
      if (!g) continue;
      const k = THREE.MathUtils.smoothstep(now.current, p.id === "guard" ? 0 : 0.12, p.id === "guard" ? 0.55 : 1);
      const lift = active === p.id || over === p.id ? 0.14 : 0;
      g.position.set(p.x + p.out[0] * k, THREE.MathUtils.damp(g.position.y - p.out[1] * (g.userData.k ?? 0), lift, 8, dt) + p.out[1] * k, 0);
      g.userData.k = k;
      if (p.id === "drum" || p.id === "coupling") g.rotation.x = at.current;
    }
    if (root.current) {
      const s = Math.min(1, viewport.width / (fit + now.current * 2.6));
      root.current.scale.setScalar(s); root.current.position.y = y;
    }
  });
  const comp: Record<PartId, React.ReactNode> = { motor: <Motor M={M} />, gearbox: <Gearbox M={M} />, coupling: <Coupling M={M} />, housing: <Housing M={M} />, bearing: <BearingPart M={M} hot={hot} />, drum: <Drum M={M} />, guard: <Guard M={M} /> };
  return (
    <group ref={root}>
      <group position={[0, 0.05, 0]}>
        {PARTS.map((p) => (
          <group key={p.id} ref={(g) => { groups.current[p.id] = g; }} position={[p.x, 0, 0]}
            onClick={onPick ? (e) => { e.stopPropagation(); onPick(p.id); } : undefined}
            onPointerOver={onPick ? (e) => { e.stopPropagation(); setOver(p.id); } : undefined} onPointerOut={onPick ? () => setOver(null) : undefined}>
            {comp[p.id]}
          </group>
        ))}
      </group>
      <ContactShadows position={[0, -0.86, 0]} opacity={0.42} scale={14} blur={2.2} far={2.4} resolution={512} color="#1c2420" />
    </group>
  );
}

export default function Drive(props: Props) {
  const [on, setOn] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "80px" });
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={box} className="h-full w-full" data-testid="drive">
      <Canvas shadows="percentage" dpr={[1, 1.75]} frameloop={on ? "always" : "never"} camera={{ position: props.view ?? [4.4, 2.9, 8.2], fov: 32 }} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
        <directionalLight position={[4, 7, 5]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0004} />
        <directionalLight position={[-6, 3, -4]} intensity={0.5} />
        <Scene {...props} />
        {props.orbit && <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.7} maxPolarAngle={1.5} minAzimuthAngle={-1.1} maxAzimuthAngle={1.4} />}
      </Canvas>
    </div>
  );
}
