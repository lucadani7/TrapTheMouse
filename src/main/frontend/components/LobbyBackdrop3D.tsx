import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles, Environment } from '@react-three/drei';

const DEMO_RADIUS = 0.72;
const DEMO_WIDTH = Math.sqrt(3) * DEMO_RADIUS;
const DEMO_VERT = 1.5 * DEMO_RADIUS;

const DEMO_WALLS = new Set(['1-1', '1-3', '2-4', '3-1', '4-2', '4-4']);

const RotatingShowcaseBoard: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);

  const tiles = useMemo(() => {
    const items: { key: string; x: number; z: number; isWall: boolean; isCenter: boolean }[] = [];
    const size = 6;
    const offsetX = ((size - 1) * DEMO_WIDTH) / 2;
    const offsetZ = ((size - 1) * DEMO_VERT) / 2;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isOdd = (r & 1) === 1;
        const x = c * DEMO_WIDTH + (isOdd ? DEMO_WIDTH / 2 : 0) - offsetX;
        const z = r * DEMO_VERT - offsetZ;
        const key = `${r}-${c}`;
        items.push({
          key,
          x,
          z,
          isWall: DEMO_WALLS.has(key),
          isCenter: r === 2 && c === 2,
        });
      }
    }
    return items;
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.15 - 0.6;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.15, 0.4, -0.08]}>
      {tiles.map((t) => (
        <group key={t.key} position={[t.x, 0, t.z]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[DEMO_RADIUS * 0.93, DEMO_RADIUS * 0.95, 0.22, 6]} />
            <meshStandardMaterial
              color={t.isCenter ? '#be123c' : '#10352b'}
              roughness={0.35}
              metalness={0.25}
            />
          </mesh>
          {t.isWall && (
            <mesh position={[0, 0.38, 0]} castShadow>
              <cylinderGeometry args={[DEMO_RADIUS * 0.65, DEMO_RADIUS * 0.76, 0.58, 6]} />
              <meshStandardMaterial
                color="#d97706"
                roughness={0.25}
                metalness={0.4}
                emissive="#92400e"
                emissiveIntensity={0.25}
              />
            </mesh>
          )}
          {t.isCenter && (
            <Float speed={3} floatIntensity={0.25} rotationIntensity={0.2}>
              <group position={[0, 0.34, 0]}>
                <mesh>
                  <sphereGeometry args={[0.28, 20, 20]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
                </mesh>
                <mesh position={[-0.14, 0.22, 0.05]}>
                  <sphereGeometry args={[0.11, 16, 16]} />
                  <meshStandardMaterial color="#fda4af" roughness={0.4} />
                </mesh>
                <mesh position={[0.14, 0.22, 0.05]}>
                  <sphereGeometry args={[0.11, 16, 16]} />
                  <meshStandardMaterial color="#fda4af" roughness={0.4} />
                </mesh>
              </group>
            </Float>
          )}
        </group>
      ))}
    </group>
  );
};

export const LobbyBackdrop3D: React.FC = () => {
  return (
    <div
      style={{ pointerEvents: 'none' }}
      className="fixed inset-0 z-0 overflow-hidden select-none"
    >
      <Canvas
        style={{ pointerEvents: 'none' }}
        dpr={[1, 1.5]}
        camera={{ position: [0, 6.5, 7.5], fov: 45 }}
      >
        <color attach="background" args={['#030712']} />
        <fog attach="fog" args={['#030712', 8, 22]} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 10, 6]} intensity={1.3} />
        <pointLight position={[-5, 4, -5]} intensity={0.8} color="#10b981" />
        <pointLight position={[5, 4, 5]} intensity={0.7} color="#f59e0b" />
        <Environment preset="city" />
        <Sparkles count={70} scale={16} size={2.2} speed={0.25} opacity={0.4} color="#34d399" />
        <RotatingShowcaseBoard />
      </Canvas>
      <div
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0.35) 0%, rgba(2,6,23,0.8) 65%, rgba(2,6,23,0.96) 100%)',
        }}
        className="absolute inset-0"
      />
    </div>
  );
};
