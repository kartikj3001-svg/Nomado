import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCompassDialTexture, detectSoftwareGl } from '../three/worldBuilder';

function CompassModel({ reduceMotion, isDark }: { reduceMotion: boolean; isDark: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const needleRef = useRef<THREE.Group>(null);
  const dialTex = useMemo(() => createCompassDialTexture(isDark), [isDark]);

  useEffect(() => {
    return () => {
      dialTex.dispose();
    };
  }, [dialTex]);

  useFrame((state, delta) => {
    if (reduceMotion) return;
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.7) * 0.35;
      groupRef.current.rotation.x = 0.25 + Math.cos(t * 0.55) * 0.1;
      groupRef.current.position.y = Math.sin(t * 1.4) * 0.08;
    }
    if (needleRef.current) {
      needleRef.current.rotation.y += Math.min(0.05, delta) * 0.12;
      needleRef.current.rotation.y = Math.sin(t * 1.15) * 0.48 + 0.12;
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.75 : 1.15} color={isDark ? '#B7D4D6' : '#F6F0E4'} />
      <directionalLight position={[4, 5, 5]} intensity={isDark ? 1.4 : 1.6} color={isDark ? '#DCEEEF' : '#FFF8EA'} />
      <directionalLight position={[-4, -2, 3]} intensity={isDark ? 0.65 : 0.7} color={isDark ? '#D9825F' : '#CFDCCF'} />

      <group ref={groupRef} scale={1.18}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.22, 36]} />
          <meshStandardMaterial color={isDark ? '#4FA3A5' : '#14575C'} roughness={0.38} metalness={0.45} />
        </mesh>

        <mesh position={[0, 0, 0.11]}>
          <torusGeometry args={[0.88, 0.065, 14, 48]} />
          <meshStandardMaterial color={isDark ? '#D9825F' : '#C4653F'} roughness={0.32} metalness={0.55} />
        </mesh>

        <mesh position={[0, 1.04, 0]}>
          <torusGeometry args={[0.14, 0.032, 10, 24]} />
          <meshStandardMaterial color={isDark ? '#D9825F' : '#C4653F'} roughness={0.35} metalness={0.55} />
        </mesh>

        <mesh position={[0, 0, 0.112]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.81, 0.81, 0.02, 36]} />
          <meshStandardMaterial map={dialTex} roughness={0.75} metalness={0.05} />
        </mesh>

        <group ref={needleRef} position={[0, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0, -0.28]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.075, 0.54, 4]} />
            <meshStandardMaterial color={isDark ? '#D9825F' : '#C4653F'} roughness={0.3} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.075, 0.54, 4]} />
            <meshStandardMaterial color={isDark ? '#4FA3A5' : '#14575C'} roughness={0.3} metalness={0.3} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.08, 16]} />
            <meshStandardMaterial color="#C89B54" roughness={0.25} metalness={0.7} />
          </mesh>
        </group>

        <mesh position={[0, 0, 0.15]}>
          <circleGeometry args={[0.82, 36]} />
          <meshStandardMaterial
            color="#E8F1EE"
            transparent
            opacity={0.14}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
      </group>
    </>
  );
}

export default function AuthCompassScene({
  reduceMotion = false,
  isDark = false,
}: {
  reduceMotion?: boolean;
  isDark?: boolean;
}) {
  const [isSoftwareGl] = useState(() =>
    typeof window !== 'undefined' ? detectSoftwareGl() : false
  );

  return (
    <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 overflow-hidden" aria-hidden="true">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 36, position: [0, 0, 3.6] }}
        frameloop={reduceMotion ? 'demand' : 'always'}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <CompassModel reduceMotion={reduceMotion} isDark={isDark} />
      </Canvas>
    </div>
  );
}
