import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createAirplaneGroup,
  createCloudCluster,
  createGlobeTexture,
  createSoftGlowMaterial,
  detectSoftwareGl,
  latLonToVec3,
} from '../three/worldBuilder';
import { resolveCityCoords } from '../data/cityCoords';

interface GlobeSceneProps {
  startingCity: string;
  destination: string;
  mode?: 'hero' | 'loading';
  reduceMotion?: boolean;
  isDark?: boolean;
  className?: string;
}

const GLOBE_RADIUS = 1.28;
const FIT_RADIUS = 2.02;

const _vStart = new THREE.Vector3();
const _vEnd = new THREE.Vector3();
const _planePos = new THREE.Vector3();
const _planeNext = new THREE.Vector3();
const _up = new THREE.Vector3();
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();

function computeFitDistance(fovDeg: number, aspect: number, fitRadius: number, padding = 1.14): number {
  const safeAspect = Math.max(0.55, aspect || 1);
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);
  const distV = fitRadius / Math.sin(vFov / 2);
  const distH = fitRadius / Math.sin(hFov / 2);
  return Math.max(distV, distH) * padding;
}

function latLonToOrbitAngles(lat: number, lon: number): { rotX: number; rotY: number } {
  const theta = ((lon + 180) * Math.PI) / 180;
  const baseAngle = Math.atan2(-Math.cos(theta), Math.sin(theta));
  const rotY = -baseAngle + Math.PI;
  const rotX = ((lat - 6) * Math.PI) / 180;
  return { rotX, rotY };
}

function buildArcCurve(
  startLat: number,
  startLon: number,
  endLat: number,
  endLon: number
): THREE.CatmullRomCurve3 {
  latLonToVec3(startLat, startLon, GLOBE_RADIUS, _vStart);
  latLonToVec3(endLat, endLon, GLOBE_RADIUS, _vEnd);

  const chord = _vStart.distanceTo(_vEnd);
  const archHeight = Math.min(0.46, Math.max(0.18, chord * 0.3));
  const points: THREE.Vector3[] = [];
  const steps = 48;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = new THREE.Vector3().lerpVectors(_vStart, _vEnd, t).normalize();
    const lift = Math.sin(t * Math.PI) * archHeight;
    p.multiplyScalar(GLOBE_RADIUS + lift + 0.015);
    points.push(p);
  }
  return new THREE.CatmullRomCurve3(points);
}

function NightStars({ count = 90 }: { count?: number }) {
  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random ring behind the globe
      const seed = i * 137.508;
      const r = 2.4 + ((i * 19) % 14) * 0.1;
      const theta = seed;
      const phi = Math.acos(1 - 2 * ((i + 0.5) / count));
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 0.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [count]);

  useEffect(() => {
    return () => geo.dispose();
  }, [geo]);

  return (
    <points geometry={geo}>
      <pointsMaterial
        color="#EFE4CF"
        size={0.032}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

interface GlobeRigProps {
  startingCity: string;
  destination: string;
  mode: 'hero' | 'loading';
  reduceMotion: boolean;
  isDark: boolean;
  isCompact: boolean;
  isSoftwareGl: boolean;
  dragStateRef: React.MutableRefObject<{
    dragging: boolean;
    lastX: number;
    lastY: number;
    velX: number;
    velY: number;
    rotX: number;
    rotY: number;
    autoSpinResumeAt: number;
  }>;
}

function GlobeRig({
  startingCity,
  destination,
  mode,
  reduceMotion,
  isDark,
  isCompact,
  isSoftwareGl,
  dragStateRef,
}: GlobeRigProps) {
  const { camera, size, gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const orbitRing1Ref = useRef<THREE.Mesh>(null);
  const orbitRing2Ref = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  const isLoading = mode === 'loading';

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const dist = computeFitDistance(
      cam.fov,
      aspect,
      isLoading ? FIT_RADIUS * 1.03 : FIT_RADIUS,
      isLoading ? 1.15 : 1.12
    );
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, isLoading]);

  const globeTexture = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy?.() || 1;
    return createGlobeTexture(maxAniso, isCompact, isDark);
  }, [gl, isCompact, isDark]);

  const glowMaterial = useMemo(() => createSoftGlowMaterial(isDark), [isDark]);
  const airplane = useMemo(() => {
    const p = createAirplaneGroup(isDark);
    p.scale.setScalar(isLoading ? 0.96 : 0.85);
    return p;
  }, [isLoading, isDark]);

  const cloudDefs = useMemo(() => {
    const base: Array<{ lat: number; lon: number; radius: number; scale: number; tint: number }> = [
      { lat: 24, lon: 62, radius: GLOBE_RADIUS + 0.19, scale: 0.72, tint: isDark ? 0x3b4c41 : 0xf6efe0 },
      { lat: -10, lon: 88, radius: GLOBE_RADIUS + 0.21, scale: 0.64, tint: isDark ? 0x2a3830 : 0xd5dccb },
      { lat: 42, lon: 112, radius: GLOBE_RADIUS + 0.22, scale: 0.68, tint: isDark ? 0x46594c : 0xf6efe0 },
      { lat: 8, lon: 22, radius: GLOBE_RADIUS + 0.2, scale: 0.62, tint: isDark ? 0x324238 : 0xa8b89a },
      { lat: -28, lon: 48, radius: GLOBE_RADIUS + 0.21, scale: 0.58, tint: isDark ? 0x3b4c41 : 0xf6efe0 },
      { lat: 36, lon: -18, radius: GLOBE_RADIUS + 0.22, scale: 0.66, tint: isDark ? 0x2a3830 : 0xe2d4b8 },
      { lat: 14, lon: -95, radius: GLOBE_RADIUS + 0.2, scale: 0.6, tint: isDark ? 0x46594c : 0xf6efe0 },
    ];
    return isCompact ? base.slice(0, 4) : base;
  }, [isCompact, isDark]);

  const cloudObjects = useMemo(() => {
    return cloudDefs.map((d) => {
      const g = createCloudCluster(d.scale, d.tint, isDark ? 0.68 : 0.9);
      const pos = latLonToVec3(d.lat, d.lon, d.radius);
      g.position.copy(pos);
      g.lookAt(0, 0, 0);
      return g;
    });
  }, [cloudDefs, isDark]);

  useEffect(() => {
    return () => {
      globeTexture.dispose();
      glowMaterial.dispose();
    };
  }, [globeTexture, glowMaterial]);

  const routeData = useMemo(() => {
    const startCoord = resolveCityCoords(startingCity, [19.076, 72.8777]);
    const endCoord = resolveCityCoords(destination, [15.2993, 74.124]);

    if (isLoading) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            Math.cos(a) * (GLOBE_RADIUS + 0.34),
            Math.sin(a * 2) * 0.16,
            Math.sin(a) * (GLOBE_RADIUS + 0.34)
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const geo = new THREE.TubeGeometry(curve, isCompact ? 56 : 80, 0.011, 8, true);
      return { curve, geo, startPos: null, endPos: null };
    }

    const curve = buildArcCurve(startCoord.lat, startCoord.lon, endCoord.lat, endCoord.lon);
    const geo = new THREE.TubeGeometry(curve, isCompact ? 40 : 64, 0.012, 8, false);
    const startPos = latLonToVec3(startCoord.lat, startCoord.lon, GLOBE_RADIUS + 0.014);
    const endPos = latLonToVec3(endCoord.lat, endCoord.lon, GLOBE_RADIUS + 0.014);
    return { curve, geo, startPos, endPos };
  }, [startingCity, destination, isLoading, isCompact]);

  useEffect(() => {
    return () => {
      routeData.geo.dispose();
    };
  }, [routeData.geo]);

  useEffect(() => {
    const indiaAngles = latLonToOrbitAngles(21, 78);
    dragStateRef.current.rotX = indiaAngles.rotX;
    dragStateRef.current.rotY = indiaAngles.rotY;
    if (rootRef.current) {
      rootRef.current.rotation.set(indiaAngles.rotX, indiaAngles.rotY, 0);
    }
  }, [dragStateRef]);

  const segs = isCompact ? 36 : 56;

  useFrame((_state, rawDelta) => {
    const delta = Math.min(0.05, rawDelta);
    const ds = dragStateRef.current;

    if (!reduceMotion) {
      elapsedRef.current += delta;
    }

    if (!ds.dragging) {
      if (!isSoftwareGl && (Math.abs(ds.velX) > 0.0001 || Math.abs(ds.velY) > 0.0001)) {
        ds.rotY += ds.velX;
        ds.rotX = THREE.MathUtils.clamp(ds.rotX + ds.velY, -0.75, 0.95);
        ds.velX *= 0.92;
        ds.velY *= 0.92;
      } else if (!reduceMotion && performance.now() > ds.autoSpinResumeAt) {
        ds.rotY += delta * (isLoading ? 0.34 : 0.09);
      }
    }

    if (rootRef.current) {
      rootRef.current.rotation.x = ds.rotX;
      rootRef.current.rotation.y = ds.rotY;
    }

    if (orbitRing1Ref.current && !reduceMotion) {
      orbitRing1Ref.current.rotation.z += delta * 0.1;
    }
    if (orbitRing2Ref.current && !reduceMotion) {
      orbitRing2Ref.current.rotation.z -= delta * 0.08;
    }

    if (cloudsRef.current && !reduceMotion) {
      cloudsRef.current.rotation.y -= delta * 0.045;
    }

    if (planeRef.current) {
      const speed = isLoading ? 0.28 : 0.16;
      const t = reduceMotion ? 0.5 : (elapsedRef.current * speed) % 1;
      const nextT = isLoading ? (t + 0.02) % 1 : Math.min(0.999, t + 0.02);
      routeData.curve.getPointAt(t, _planePos);
      routeData.curve.getPointAt(nextT, _planeNext);

      planeRef.current.position.copy(_planePos);
      _up.copy(_planePos).normalize();
      _lookMat.lookAt(_planeNext, _planePos, _up);
      _targetQuat.setFromRotationMatrix(_lookMat);
      planeRef.current.quaternion.copy(_targetQuat);
      planeRef.current.rotateY(Math.PI);
    }
  });

  return (
    <>
      {isDark ? (
        <>
          <ambientLight intensity={0.72} color="#B8C4B0" />
          <directionalLight position={[5, 4, 5]} intensity={1.18} color="#EFE4CF" />
          <directionalLight position={[-4, -2, 3]} intensity={0.55} color="#E3A21A" />
          <NightStars count={isCompact ? 50 : 90} />
        </>
      ) : (
        <>
          <ambientLight intensity={1.28} color="#F6EFE0" />
          <directionalLight position={[5, 4, 5]} intensity={1.38} color="#FFF8EC" />
          <directionalLight position={[-4, -2, 3]} intensity={0.62} color="#A8B89A" />
        </>
      )}

      <group ref={rootRef}>
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS, segs, segs]} />
          <meshStandardMaterial
            map={globeTexture}
            roughness={isDark ? 0.72 : 0.82}
            metalness={isDark ? 0.14 : 0.05}
            emissive={isDark ? '#0D1410' : '#000000'}
            emissiveIntensity={isDark ? 0.35 : 0}
          />
        </mesh>

        <mesh material={glowMaterial}>
          <sphereGeometry args={[GLOBE_RADIUS * 1.14, segs, segs]} />
        </mesh>

        <mesh ref={orbitRing1Ref} rotation={[Math.PI * 0.36, Math.PI * 0.16, 0]}>
          <torusGeometry args={[GLOBE_RADIUS + 0.42, 0.012, 10, isCompact ? 64 : 112]} />
          <meshStandardMaterial
            color={isDark ? '#8EA380' : '#4A5F46'}
            emissive={isDark ? '#8EA380' : '#000000'}
            emissiveIntensity={isDark ? 0.25 : 0}
            roughness={0.5}
            metalness={0.22}
            transparent
            opacity={isDark ? 0.62 : 0.72}
          />
        </mesh>

        <mesh ref={orbitRing2Ref} rotation={[-Math.PI * 0.3, Math.PI * 0.28, Math.PI * 0.1]}>
          <torusGeometry args={[GLOBE_RADIUS + 0.56, 0.0085, 10, isCompact ? 64 : 112]} />
          <meshStandardMaterial
            color={isDark ? '#D67A82' : '#5A1E24'}
            emissive={isDark ? '#D67A82' : '#000000'}
            emissiveIntensity={isDark ? 0.25 : 0}
            roughness={0.48}
            metalness={0.22}
            transparent
            opacity={isDark ? 0.55 : 0.58}
          />
        </mesh>

        <group ref={cloudsRef}>
          {cloudObjects.map((cloud, i) => (
            <primitive key={i} object={cloud} />
          ))}
        </group>

        <mesh geometry={routeData.geo}>
          <meshBasicMaterial
            color={isDark ? '#E3A21A' : '#E3A21A'}
            transparent
            opacity={isLoading ? 0.88 : 0.98}
          />
        </mesh>

        {routeData.startPos && (
          <mesh position={routeData.startPos}>
            <sphereGeometry args={[0.044, 14, 14]} />
            <meshBasicMaterial color={isDark ? '#8EA380' : '#EFE4CF'} />
          </mesh>
        )}
        {routeData.endPos && (
          <mesh position={routeData.endPos}>
            <sphereGeometry args={[0.046, 14, 14]} />
            <meshBasicMaterial color={isDark ? '#E3A21A' : '#5A1E24'} />
          </mesh>
        )}

        <group ref={planeRef}>
          <primitive object={airplane} />
        </group>
      </group>
    </>
  );
}

export default function GlobeScene({
  startingCity,
  destination,
  mode = 'hero',
  reduceMotion = false,
  isDark = false,
  className = '',
}: GlobeSceneProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [isCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isSoftwareGl] = useState(() =>
    typeof window !== 'undefined' ? detectSoftwareGl() : false
  );

  const dragStateRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    rotX: 0.26,
    rotY: -1.36,
    autoSpinResumeAt: 0,
  });

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((e) => e.isIntersecting));
      },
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

  const canDrag = mode === 'hero';
  const shouldAnimate = inView && pageVisible && !reduceMotion;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag) return;
    dragStateRef.current.dragging = true;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.velX = 0;
    dragStateRef.current.velY = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag || !dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.rotY += dx * 0.0075;
    dragStateRef.current.rotX = THREE.MathUtils.clamp(
      dragStateRef.current.rotX + dy * 0.006,
      -0.75,
      0.95
    );
    dragStateRef.current.velX = dx * 0.0075;
    dragStateRef.current.velY = dy * 0.006;
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.dragging) return;
    dragStateRef.current.dragging = false;
    dragStateRef.current.autoSpinResumeAt = performance.now() + 2600;
  };

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`w-full h-full touch-pan-y select-none overflow-hidden ${
        canDrag ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <Canvas
        dpr={isSoftwareGl ? 1 : isCompact ? [1, 1.5] : [1, 2]}
        camera={{ fov: 36, near: 0.1, far: 100, position: [0, 0, 7] }}
        frameloop={shouldAnimate ? 'always' : 'demand'}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isDark ? 1.12 : 1.04,
        }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <GlobeRig
          startingCity={startingCity}
          destination={destination}
          mode={mode}
          reduceMotion={reduceMotion}
          isDark={isDark}
          isCompact={isCompact}
          isSoftwareGl={isSoftwareGl}
          dragStateRef={dragStateRef}
        />
      </Canvas>
    </div>
  );
}
