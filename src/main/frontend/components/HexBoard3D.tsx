import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Environment, Float, Sparkles, Ring } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Compass, Eye, RotateCcw } from 'lucide-react';
import type CellDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/CellDto';
import type HexCoord from 'Frontend/generated/com/lucadani/trapthemouse/model/HexCoord';
import CellState from 'Frontend/generated/com/lucadani/trapthemouse/model/CellState';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';
import GameStatus from 'Frontend/generated/com/lucadani/trapthemouse/model/GameStatus';
import { soundEngine } from '../utils/soundEffects';
import type { HintSuggestion } from '../utils/tacticalHint';

export type CameraPreset = 'ISOMETRIC' | 'TOP_DOWN';

interface HexBoard3DProps {
  boardSize: number;
  cells: CellDto[];
  mousePos: HexCoord;
  lastMouseMove?: HexCoord;
  hint?: HintSuggestion | null;
  status: GameStatus;
  canInteract: boolean;
  playerRole: PlayerRole;
  onCellClick: (row: number, col: number) => void;
}

const HEX_RADIUS = 0.62;
const HEX_WIDTH = Math.sqrt(3) * HEX_RADIUS;
const VERT_SPACING = 1.5 * HEX_RADIUS;

function gridToWorld(row: number, col: number, boardSize: number): [number, number] {
  const isOddRow = (row & 1) === 1;
  const centerOffset = ((boardSize - 1) * HEX_WIDTH) / 2;
  const centerZOffset = ((boardSize - 1) * VERT_SPACING) / 2;

  const x = col * HEX_WIDTH + (isOddRow ? HEX_WIDTH / 2 : 0) - centerOffset;
  const z = row * VERT_SPACING - centerZOffset;
  return [x, z];
}

interface CameraRigProps {
  preset: CameraPreset;
  resetCounter: number;
}

const CameraRig: React.FC<CameraRigProps> = ({ preset, resetCounter }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const isTransitioning = useRef(false);
  const targetCamPos = useRef(new THREE.Vector3(0, 9.5, 8.8));

  React.useEffect(() => {
    if (preset === 'TOP_DOWN') {
      targetCamPos.current.set(0, 13.8, 0.01);
    } else {
      targetCamPos.current.set(0, 9.5, 8.8);
    }
    isTransitioning.current = true;
  }, [preset, resetCounter]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;

    camera.position.lerp(targetCamPos.current, Math.min(1, delta * 7));
    controlsRef.current.target.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, delta * 7));
    controlsRef.current.update();

    if (camera.position.distanceTo(targetCamPos.current) < 0.05) {
      camera.position.copy(targetCamPos.current);
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      minDistance={5.5}
      maxDistance={19}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI / 2.25}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
};

interface HexTileMeshProps {
  cell: CellDto;
  boardSize: number;
  isMouseHere: boolean;
  isLastMove: boolean;
  hintRank: 'PRIMARY' | 'SECONDARY' | null;
  canInteract: boolean;
  playerRole: PlayerRole;
  onCellClick: (row: number, col: number) => void;
}

const HexTileMesh: React.FC<HexTileMeshProps> = ({
  cell,
  boardSize,
  isMouseHere,
  isLastMove,
  hintRank,
  canInteract,
  playerRole,
  onCellClick,
}) => {
  const [hovered, setHovered] = useState(false);
  const tileRef = useRef<THREE.Mesh>(null);
  const wallRef = useRef<THREE.Mesh>(null);
  const hintBeaconRef = useRef<THREE.Mesh>(null);

  const [x, z] = useMemo(
    () => gridToWorld(cell.row, cell.col, boardSize),
    [cell.row, cell.col, boardSize]
  );

  const isWall = cell.state === CellState.WALL;
  const isEmpty = cell.state === CellState.EMPTY;
  const isEdge =
    cell.row === 0 ||
    cell.col === 0 ||
    cell.row === boardSize - 1 ||
    cell.col === boardSize - 1;
  const isClickable = canInteract && isEmpty;

  useFrame((state, delta) => {
    if (tileRef.current) {
      const baseHover = hovered && isClickable ? 0.15 : hintRank === 'PRIMARY' ? 0.07 : 0;
      tileRef.current.position.y = THREE.MathUtils.lerp(
        tileRef.current.position.y,
        baseHover,
        Math.min(1, delta * 15)
      );
    }
    if (wallRef.current) {
      const targetScale = isWall ? 1 : 0.001;
      wallRef.current.scale.y = THREE.MathUtils.lerp(
        wallRef.current.scale.y,
        targetScale,
        Math.min(1, delta * 16)
      );
    }
    if (hintBeaconRef.current && hintRank) {
      hintBeaconRef.current.rotation.y += delta * 2.2;
      hintBeaconRef.current.position.y = 0.24 + Math.sin(state.clock.elapsedTime * 5) * 0.05;
    }
  });

  const tileColor = useMemo(() => {
    if (hovered && isClickable) {
      return playerRole === PlayerRole.TRAPPER ? '#f59e0b' : '#fb7185';
    }
    if (hintRank === 'PRIMARY' && isClickable) return '#0284c7';
    if (hintRank === 'SECONDARY' && isClickable) return '#0f766e';
    if (isMouseHere) return '#be123c';
    if (isLastMove) return '#115e59';
    if (isEdge) return '#0d2620';
    return '#14382e';
  }, [hovered, isClickable, playerRole, hintRank, isMouseHere, isLastMove, isEdge]);

  return (
    <group position={[x, 0, z]}>
      <mesh
        ref={tileRef}
        receiveShadow
        castShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (isClickable) {
            document.body.style.cursor = 'pointer';
            soundEngine.playHover();
          }
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (isClickable) {
            onCellClick(cell.row, cell.col);
          }
        }}
      >
        <cylinderGeometry args={[HEX_RADIUS * 0.94, HEX_RADIUS * 0.96, 0.24, 6]} />
        <meshStandardMaterial
          color={tileColor}
          roughness={0.38}
          metalness={0.18}
          emissive={
            hovered && isClickable
              ? tileColor
              : hintRank === 'PRIMARY'
              ? '#38bdf8'
              : hintRank === 'SECONDARY'
              ? '#2dd4bf'
              : '#000000'
          }
          emissiveIntensity={
            hovered && isClickable ? 0.38 : hintRank === 'PRIMARY' ? 0.45 : hintRank === 'SECONDARY' ? 0.25 : 0
          }
        />
      </mesh>

      {/* Tactical Hint Holographic Marker */}
      {hintRank && isClickable && (
        <mesh ref={hintBeaconRef} position={[0, 0.25, 0]}>
          <cylinderGeometry args={[HEX_RADIUS * 0.56, HEX_RADIUS * 0.62, 0.16, 6, 1, true]} />
          <meshStandardMaterial
            color={hintRank === 'PRIMARY' ? '#38bdf8' : '#2dd4bf'}
            emissive={hintRank === 'PRIMARY' ? '#38bdf8' : '#2dd4bf'}
            emissiveIntensity={0.85}
            wireframe
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {/* Subtle trail ring on the mouse's previous tile */}
      {isLastMove && !isMouseHere && (
        <Ring
          args={[HEX_RADIUS * 0.35, HEX_RADIUS * 0.52, 24]}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.13, 0]}
        >
          <meshBasicMaterial color="#fb7185" transparent opacity={0.55} />
        </Ring>
      )}

      {/* 3D Amber Wall Pillar */}
      {isWall && (
        <mesh ref={wallRef} position={[0, 0.36, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[HEX_RADIUS * 0.68, HEX_RADIUS * 0.78, 0.56, 6]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.25}
            metalness={0.35}
            emissive="#92400e"
            emissiveIntensity={0.2}
          />
        </mesh>
      )}
    </group>
  );
};

interface MouseCharacter3DProps {
  mousePos: HexCoord;
  boardSize: number;
  status: GameStatus;
}

const MouseCharacter3D: React.FC<MouseCharacter3DProps> = ({ mousePos, boardSize, status }) => {
  const groupRef = useRef<THREE.Group>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const prevPosRef = useRef<[number, number] | null>(null);
  const targetRotationRef = useRef(0);

  const [targetX, targetZ] = useMemo(
    () => gridToWorld(mousePos.row, mousePos.col, boardSize),
    [mousePos.row, mousePos.col, boardSize]
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (prevPosRef.current === null) {
      groupRef.current.position.set(targetX, 0.14, targetZ);
      prevPosRef.current = [targetX, targetZ];
      return;
    }

    const dx = targetX - groupRef.current.position.x;
    const dz = targetZ - groupRef.current.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.02) {
      targetRotationRef.current = Math.atan2(dx, dz);
    }

    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX,
      Math.min(1, delta * 10)
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetZ,
      Math.min(1, delta * 10)
    );

    const hopOffset = Math.sin(Math.min(1, dist * 2) * Math.PI) * 0.35;
    const victoryCelebrate =
      status === GameStatus.MOUSE_WON ? Math.abs(Math.sin(state.clock.elapsedTime * 7)) * 0.38 : 0;
    const idleBob = Math.sin(state.clock.elapsedTime * 4) * 0.03;
    groupRef.current.position.y = 0.14 + hopOffset + idleBob + victoryCelebrate;

    if (status === GameStatus.MOUSE_WON) {
      groupRef.current.rotation.y += delta * 5;
    } else {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotationRef.current,
        Math.min(1, delta * 12)
      );
    }

    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * 1.5;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.22, -0.04]} castShadow>
        <sphereGeometry args={[0.26, 24, 24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.24, 0.2]} castShadow>
        <coneGeometry args={[0.16, 0.3, 20]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.24, 0.35]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#fb7185" roughness={0.2} />
      </mesh>
      <mesh position={[-0.14, 0.4, 0.08]} rotation={[0.2, 0.3, 0.3]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.04, 20]} />
        <meshStandardMaterial color="#fda4af" roughness={0.4} />
      </mesh>
      <mesh position={[0.14, 0.4, 0.08]} rotation={[0.2, -0.3, -0.3]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.04, 20]} />
        <meshStandardMaterial color="#fda4af" roughness={0.4} />
      </mesh>
      <mesh position={[-0.07, 0.29, 0.22]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.1} />
      </mesh>
      <mesh position={[0.07, 0.29, 0.22]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.16, -0.34]} rotation={[1.2, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.03, 0.32, 12]} />
        <meshStandardMaterial color="#fda4af" roughness={0.5} />
      </mesh>

      {status === GameStatus.PLAYER_WON && (
        <mesh ref={cageRef} position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.48, 0.54, 0.72, 6, 1, true]} />
          <meshStandardMaterial
            color="#10b981"
            emissive="#10b981"
            emissiveIntensity={0.7}
            wireframe
            transparent
            opacity={0.75}
          />
        </mesh>
      )}
    </group>
  );
};

export const HexBoard3D: React.FC<HexBoard3DProps> = ({
  boardSize,
  cells,
  mousePos,
  lastMouseMove,
  hint,
  status,
  canInteract,
  playerRole,
  onCellClick,
}) => {
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('ISOMETRIC');
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <div className="relative h-[550px] w-full overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-b from-slate-900 via-slate-950 to-black shadow-2xl">
      <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-950/80 p-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setCameraPreset('ISOMETRIC')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            cameraPreset === 'ISOMETRIC'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          3D View
        </button>
        <button
          type="button"
          onClick={() => setCameraPreset('TOP_DOWN')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            cameraPreset === 'TOP_DOWN'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Top-Down
        </button>
        <button
          type="button"
          onClick={() => setResetCounter((c) => c + 1)}
          title="Reset Camera Angle"
          className="inline-flex items-center justify-center rounded-xl p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 9.5, 8.8], fov: 42 }}>
        <color attach="background" args={['#040812']} />
        <fog attach="fog" args={['#040812', 16, 36]} />

        <ambientLight intensity={0.55} />
        <directionalLight
          position={[8, 14, 8]}
          intensity={1.6}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <pointLight position={[-6, 6, -6]} intensity={0.7} color="#34d399" />
        <pointLight position={[6, 5, 6]} intensity={0.6} color="#f59e0b" />

        <Environment preset="city" />

        <Sparkles
          count={status === GameStatus.PLAYER_WON ? 95 : 45}
          scale={14}
          size={status === GameStatus.PLAYER_WON ? 2.6 : 1.8}
          speed={status === GameStatus.PLAYER_WON ? 0.8 : 0.3}
          opacity={0.45}
          color={status === GameStatus.MOUSE_WON ? '#fb7185' : '#34d399'}
        />

        <group position={[0, 0, 0]}>
          {cells.map((cell) => {
            const isMouseHere =
              mousePos != null && cell.row === mousePos.row && cell.col === mousePos.col;
            const isLastMove =
              lastMouseMove != null &&
              cell.row === lastMouseMove.row &&
              cell.col === lastMouseMove.col;

            let hintRank: 'PRIMARY' | 'SECONDARY' | null = null;
            if (hint?.primary && cell.row === hint.primary.row && cell.col === hint.primary.col) {
              hintRank = 'PRIMARY';
            } else if (
              hint?.secondary &&
              cell.row === hint.secondary.row &&
              cell.col === hint.secondary.col
            ) {
              hintRank = 'SECONDARY';
            }

            return (
              <HexTileMesh
                key={`${cell.row}-${cell.col}`}
                cell={cell}
                boardSize={boardSize}
                isMouseHere={isMouseHere}
                isLastMove={isLastMove}
                hintRank={hintRank}
                canInteract={canInteract}
                playerRole={playerRole}
                onCellClick={onCellClick}
              />
            );
          })}

          <Float speed={1.5} rotationIntensity={0} floatIntensity={0.04}>
            <MouseCharacter3D mousePos={mousePos} boardSize={boardSize} status={status} />
          </Float>
        </group>

        <ContactShadows position={[0, -0.14, 0]} opacity={0.6} scale={20} blur={2.2} far={4} />

        <CameraRig preset={cameraPreset} resetCounter={resetCounter} />
      </Canvas>

      <div className="pointer-events-none absolute bottom-3 right-4 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md">
        Drag to rotate • Scroll to zoom • Click tile to move
      </div>
    </div>
  );
};
