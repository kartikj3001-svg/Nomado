import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Plane, TrainFront } from 'lucide-react';
import {
  createAirplaneGroup,
  createCloudCluster,
  createTrainGroup,
  detectSoftwareGl,
} from '../three/worldBuilder';
import { estimateDistanceKm, resolveCityCoords } from '../data/cityCoords';

interface RouteMap3DProps {
  startingCity: string;
  destination: string;
  suggestedTransportMode: string;
  reduceMotion?: boolean;
  isDark?: boolean;
}

const _pos = new THREE.Vector3();
const _next = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _look = new THREE.Matrix4();
const _quat = new THREE.Quaternion();

function isTrainRoute(mode: string): boolean {
  return /train|rail|vande|shatabdi|rajdhani|konkan|express|sleeper/i.test(mode);
}

function buildMapTexture(isDark: boolean, useTrain: boolean): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isDark) {
    bg.addColorStop(0, '#132629');
    bg.addColorStop(0.5, '#172A2D');
    bg.addColorStop(1, '#102022');
  } else {
    bg.addColorStop(0, '#E3D7C3');
    bg.addColorStop(0.5, '#EDE3D2');
    bg.addColorStop(1, '#CFDCCF');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle topographic contours
  ctx.strokeStyle = isDark ? 'rgba(79, 163, 165, 0.14)' : 'rgba(20, 87, 92, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(260, 260, 90 + i * 56, 60 + i * 34, -0.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(760, 250, 85 + i * 50, 58 + i * 30, 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cartographic grid
  ctx.strokeStyle = isDark ? 'rgba(237, 227, 210, 0.06)' : 'rgba(31, 42, 46, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 64; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle terrain corridor tint
  ctx.strokeStyle = useTrain
    ? isDark
      ? 'rgba(79, 163, 165, 0.2)'
      : 'rgba(20, 87, 92, 0.16)'
    : isDark
      ? 'rgba(217, 130, 95, 0.14)'
      : 'rgba(196, 101, 63, 0.14)';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(220, 256);
  ctx.quadraticCurveTo(512, 168, 804, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface RouteMapContentProps {
  useTrain: boolean;
  isDark: boolean;
  reduceMotion: boolean;
  isCompact: boolean;
  yawRef: React.MutableRefObject<number>;
}

function RouteMapContent({
  useTrain,
  isDark,
  reduceMotion,
  isCompact,
  yawRef,
}: RouteMapContentProps) {
  const worldRef = useRef<THREE.Group>(null);
  const vehicleRef = useRef<THREE.Group>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const startRingRef = useRef<THREE.Mesh>(null);
  const endRingRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0.18);

  const mapTexture = useMemo(() => buildMapTexture(isDark, useTrain), [isDark, useTrain]);

  // Route curve: high arch for plane, gentle ground-hugging scenic curve for train
  const { curve, tubeGeo, tieMatrices } = useMemo(() => {
    const startPt = new THREE.Vector3(-2.65, 0.08, 0.25);
    const endPt = new THREE.Vector3(2.65, 0.08, 0.15);

    const pts: THREE.Vector3[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = THREE.MathUtils.lerp(startPt.x, endPt.x, t);
      const z = useTrain
        ? THREE.MathUtils.lerp(startPt.z, endPt.z, t) - Math.sin(t * Math.PI) * 0.72
        : THREE.MathUtils.lerp(startPt.z, endPt.z, t) - Math.sin(t * Math.PI) * 0.35;
      const y = useTrain ? 0.14 : 0.16 + Math.sin(t * Math.PI) * 1.15;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(c, isCompact ? 40 : 64, useTrain ? 0.045 : 0.028, 8, false);

    // Railway sleeper ties along ground curve
    const ties: Array<{ pos: THREE.Vector3; rotY: number }> = [];
    if (useTrain) {
      const tieCount = isCompact ? 18 : 28;
      for (let i = 1; i < tieCount; i++) {
        const t = i / tieCount;
        const p = c.getPointAt(t);
        const n = c.getPointAt(Math.min(0.999, t + 0.01));
        const rotY = Math.atan2(n.x - p.x, n.z - p.z);
        ties.push({ pos: new THREE.Vector3(p.x, 0.09, p.z), rotY });
      }
    }

    return { curve: c, tubeGeo: g, tieMatrices: ties };
  }, [useTrain, isCompact]);

  const vehicle = useMemo(() => {
    if (useTrain) {
      const train = createTrainGroup(isDark);
      train.scale.setScalar(1.02);
      return train;
    }
    const plane = createAirplaneGroup(isDark);
    plane.scale.setScalar(1.85);
    return plane;
  }, [useTrain, isDark]);

  const clouds = useMemo(() => {
    const defs = [
      { pos: [-1.7, 1.35, -0.9], scale: 1.05 },
      { pos: [1.5, 1.55, -0.8], scale: 0.9 },
      { pos: [0.1, 1.7, -1.2], scale: 0.8 },
    ];
    const tint = isDark ? 0x314e52 : 0xf6f0e4;
    return defs.slice(0, isCompact ? 2 : 3).map((d) => {
      const c = createCloudCluster(d.scale, tint, isDark ? 0.55 : 0.86);
      c.position.set(d.pos[0], d.pos[1], d.pos[2]);
      return c;
    });
  }, [isDark, isCompact]);

  useEffect(() => {
    return () => {
      mapTexture.dispose();
      tubeGeo.dispose();
    };
  }, [mapTexture, tubeGeo]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(0.05, rawDelta);
    const tClock = state.clock.getElapsedTime();

    if (worldRef.current) {
      worldRef.current.rotation.y = THREE.MathUtils.lerp(
        worldRef.current.rotation.y,
        yawRef.current,
        0.08
      );
    }

    if (!reduceMotion) {
      progressRef.current = (progressRef.current + delta * (useTrain ? 0.14 : 0.18)) % 1;
    }
    const t = reduceMotion ? 0.45 : progressRef.current;
    const nextT = Math.min(0.999, t + 0.015);
    curve.getPointAt(t, _pos);
    curve.getPointAt(nextT, _next);

    if (vehicleRef.current) {
      vehicleRef.current.position.copy(_pos);
      _look.lookAt(_next, _pos, _up);
      _quat.setFromRotationMatrix(_look);
      vehicleRef.current.quaternion.copy(_quat);
      vehicleRef.current.rotateY(Math.PI);
    }

    if (cloudGroupRef.current && !reduceMotion) {
      cloudGroupRef.current.position.x = Math.sin(tClock * 0.25) * 0.28;
    }

    if (startRingRef.current && !reduceMotion) {
      const s = 1 + Math.sin(tClock * 2.4) * 0.14;
      startRingRef.current.scale.set(s, s, 1);
    }
    if (endRingRef.current && !reduceMotion) {
      const s = 1 + Math.cos(tClock * 2.4) * 0.16;
      endRingRef.current.scale.set(s, s, 1);
    }
  });

  const primaryHex = isDark ? '#4FA3A5' : '#14575C';
  const accentHex = isDark ? '#D9825F' : '#C4653F';

  return (
    <>
      <ambientLight intensity={isDark ? 0.85 : 1.25} color={isDark ? '#B7D4D6' : '#F6F0E4'} />
      <directionalLight
        position={[4, 7, 5]}
        intensity={isDark ? 1.1 : 1.35}
        color={isDark ? '#CFE7EA' : '#FFF8EC'}
      />
      <directionalLight
        position={[-4, 3, -3]}
        intensity={isDark ? 0.5 : 0.45}
        color={isDark ? '#D9825F' : '#CFDCCF'}
      />

      <group ref={worldRef} position={[0, -0.35, 0]}>
        {/* Raised terrain map slab */}
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[7.4, 0.28, 3.8]} />
          <meshStandardMaterial color={isDark ? '#102022' : '#CBBFA9'} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.4, 3.8]} />
          <meshStandardMaterial map={mapTexture} roughness={0.9} metalness={0.05} />
        </mesh>

        {/* Subtle topographic hill bumps */}
        <mesh position={[-1.4, 0.05, -0.85]} scale={[1.4, 0.35, 1.0]}>
          <dodecahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial
            color={isDark ? '#1F373A' : '#CFDCCF'}
            flatShading
            roughness={0.92}
          />
        </mesh>
        <mesh position={[1.45, 0.05, 0.95]} scale={[1.25, 0.3, 0.95]}>
          <dodecahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial
            color={isDark ? '#213B3E' : '#C4D3C4'}
            flatShading
            roughness={0.92}
          />
        </mesh>

        {/* Route curve / rail track */}
        <mesh geometry={tubeGeo}>
          <meshStandardMaterial
            color={useTrain ? primaryHex : accentHex}
            emissive={isDark ? (useTrain ? primaryHex : accentHex) : '#000000'}
            emissiveIntensity={isDark ? 0.45 : 0}
            roughness={0.4}
          />
        </mesh>

        {/* Railway ties */}
        {useTrain &&
          tieMatrices.map((tie, i) => (
            <mesh
              key={i}
              position={tie.pos}
              rotation={[0, tie.rotY, 0]}
            >
              <boxGeometry args={[0.26, 0.025, 0.05]} />
              <meshStandardMaterial color={isDark ? '#A9BAB6' : '#5E4B3C'} roughness={0.85} />
            </mesh>
          ))}

        {/* Start beacon */}
        <group position={[-2.65, 0.02, 0.25]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.28, 12]} />
            <meshStandardMaterial color={primaryHex} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial
              color={primaryHex}
              emissive={isDark ? primaryHex : '#000000'}
              emissiveIntensity={isDark ? 0.5 : 0}
            />
          </mesh>
          <mesh ref={startRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <ringGeometry args={[0.19, 0.28, 28]} />
            <meshBasicMaterial color={primaryHex} transparent opacity={0.45} />
          </mesh>
        </group>

        {/* Destination beacon */}
        <group position={[2.65, 0.02, 0.15]}>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.32, 12]} />
            <meshStandardMaterial color={accentHex} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.125, 14, 14]} />
            <meshStandardMaterial
              color={accentHex}
              emissive={isDark ? accentHex : '#000000'}
              emissiveIntensity={isDark ? 0.55 : 0}
            />
          </mesh>
          <mesh ref={endRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <ringGeometry args={[0.21, 0.31, 28]} />
            <meshBasicMaterial color={accentHex} transparent opacity={0.5} />
          </mesh>
        </group>

        {/* Moving plane or train */}
        <group ref={vehicleRef}>
          <primitive object={vehicle} />
        </group>

        {/* Subtle drifting clouds */}
        <group ref={cloudGroupRef}>
          {clouds.map((c, i) => (
            <primitive key={i} object={c} />
          ))}
        </group>
      </group>
    </>
  );
}

export default function RouteMap3D({
  startingCity,
  destination,
  suggestedTransportMode,
  reduceMotion = false,
  isDark = false,
}: RouteMap3DProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [isCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isSoftwareGl] = useState(() =>
    typeof window !== 'undefined' ? detectSoftwareGl() : false
  );

  const dragRef = useRef({ active: false, lastX: 0 });
  const yawRef = useRef(0);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const useTrain = useMemo(() => isTrainRoute(suggestedTransportMode), [suggestedTransportMode]);
  const distanceKm = useMemo(() => {
    const a = resolveCityCoords(startingCity, [19.076, 72.8777]);
    const b = resolveCityCoords(destination, [15.2993, 74.124]);
    return estimateDistanceKm(a, b);
  }, [startingCity, destination]);

  const shouldAnimate = inView && pageVisible && !reduceMotion;

  return (
    <section
      aria-label="3D route corridor map"
      className="card-surface rounded-2xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-[#1F2A2E]/10 flex flex-wrap items-center justify-between gap-2 bg-[#F6F0E4]">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#14575C]/12 text-[#14575C] flex items-center justify-center shrink-0">
            {useTrain ? <TrainFront className="w-4 h-4" /> : <Plane className="w-4 h-4" />}
          </span>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F2A2E] leading-tight">
              3D route map · {startingCity} → {destination}
            </h2>
            <p className="text-xs text-[#1F2A2E]/68">
              {useTrain ? 'Rail corridor animation' : 'Air corridor animation'} · Approx. ~{distanceKm.toLocaleString('en-IN')} km
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-[#1F2A2E]/60">
          Drag to tilt angle
        </span>
      </div>

      <div
        ref={wrapperRef}
        onPointerDown={(e) => {
          dragRef.current.active = true;
          dragRef.current.lastX = e.clientX;
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          dragRef.current.lastX = e.clientX;
          yawRef.current = THREE.MathUtils.clamp(yawRef.current + dx * 0.008, -0.55, 0.55);
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        className="relative w-full h-[230px] sm:h-[290px] bg-[#EDE3D2] cursor-grab active:cursor-grabbing touch-pan-y select-none"
      >
        <Canvas
          dpr={isSoftwareGl ? 1 : isCompact ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 3.25, 6.2], fov: 38 }}
          frameloop={shouldAnimate ? 'always' : 'demand'}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
          }}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <RouteMapContent
            useTrain={useTrain}
            isDark={isDark}
            reduceMotion={reduceMotion}
            isCompact={isCompact}
            yawRef={yawRef}
          />
        </Canvas>

        {/* Accessible city labels anchored cleanly on left & right */}
        <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="rounded-lg bg-[#F6F0E4]/92 dark:bg-[#172A2D]/92 border border-[#1F2A2E]/14 px-2.5 py-1 text-[#14575C] shadow-sm">
            {startingCity}
          </span>
          <span className="rounded-lg bg-[#F6F0E4]/92 dark:bg-[#172A2D]/92 border border-[#1F2A2E]/14 px-2.5 py-1 text-[#C4653F] shadow-sm">
            {destination}
          </span>
        </div>
      </div>
    </section>
  );
}
