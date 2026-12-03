"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Edges } from "@react-three/drei";
import * as THREE from "three";
import {
  ROOM_COLORS,
  SLAB_T,
  UPPER_BASE,
  WALL_HEIGHT,
  WALL_T_EXTERIOR,
  WALL_T_INTERIOR,
  type HouseSpec,
  type Opening,
  type Plan,
  type Room,
  type WallSeg,
} from "@/lib/house";

export type CameraMode = "auto" | "massing" | "three-quarter" | "final";

type Props = {
  plan: Plan;
  spec: HouseSpec;
  build: RefObject<number>;
  mode: CameraMode;
  massing?: boolean;
};

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const wx = (plan: Plan, x: number) => x - plan.houseW / 2;
const wz = (plan: Plan, z: number) => plan.houseD / 2 - z;

/* Lecture des matières depuis les CSS custom properties (règle 11 du skill).
   Re-lu à chaque changement de prefers-color-scheme. Lors du SSR, on utilise
   les valeurs par défaut (clair). */
const readMat = (): Record<string, string> => {
  if (typeof document === "undefined") {
    return {
      cream: "#ece4d5",
      creamSoft: "#f3ece0",
      navy: "#2e3a47",
      navyDeep: "#24303c",
      ink: "#23282d",
      glass: "#7c95a1",
      frame: "#252b30",
      wood: "#a87c52",
      concrete: "#d2c9b9",
      roof: "#e7dfd0",
      lawn: "#dde4d0",
      paving: "#d9d2c3",
      hedge: "#7d9271",
    };
  }
  const s = getComputedStyle(document.documentElement);
  const g = (k: string) => s.getPropertyValue(`--mat-${k}`).trim() || "#000000";
  return {
    cream: g("cream"),
    creamSoft: g("creamSoft"),
    navy: g("navy"),
    navyDeep: g("navyDeep"),
    ink: g("ink"),
    glass: g("glass"),
    frame: g("frame"),
    wood: g("wood"),
    concrete: g("concrete"),
    roof: g("roof"),
    lawn: g("lawn"),
    paving: g("paving"),
    hedge: g("hedge"),
  };
};

let MAT = readMat();

if (typeof window !== "undefined") {
  const mediaDark = window.matchMedia("(prefers-color-scheme: dark)");
  mediaDark.addEventListener("change", () => {
    MAT = readMat();
  });
}

export default function HouseCanvas({
  plan,
  spec,
  build,
  mode,
  massing = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paused = useRef(false);

  // Règle 9 : suspendre le rendu quand la section quitte le viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        paused.current = !entry.isIntersecting;
      },
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [16, 14, 24], fov: 32, near: 0.1, far: 320 }}
        aria-label="Villa contemporaine générée en trois dimensions"
      >
      <FramingCamera />
      <Lights spec={spec} />
      <CameraRig plan={plan} spec={spec} build={build} mode={mode} paused={paused} />
      <Site plan={plan} spec={spec} build={build} massing={massing} />
      {massing ? (
        <Massing plan={plan} spec={spec} />
      ) : (
        <Villa plan={plan} spec={spec} build={build} />
      )}
      <ContactShadows
        position={[0, 0.03, 0]}
        opacity={0.3}
        scale={Math.max(spec.terrainW, spec.terrainD) * 1.7}
        blur={2.4}
        far={9}
        resolution={512}
        color="#3a3125"
      />
    </Canvas>
    </div>
  );
}

function FramingCamera() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(15));
    cam.fov = THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(2 * Math.atan(halfTan / aspect)),
      20,
      58,
    );
    cam.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

function Lights({ spec }: { spec: HouseSpec }) {
  const span = Math.max(spec.terrainW, spec.terrainD);
  const far = span * 2.4;
  return (
    <>
      <hemisphereLight args={["#fff8ec", "#c6bca7", 0.82]} />
      <directionalLight
        castShadow
        position={[span * 0.7, span * 1.05, span * 0.55]}
        intensity={2.05}
        color="#fff2dc"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-far / 2, far / 2, far / 2, -far / 2, 0.5, far * 3]}
        />
      </directionalLight>
      <directionalLight
        position={[-span * 0.6, span * 0.4, -span * 0.5]}
        intensity={0.5}
        color="#dbe6f1"
      />
      <pointLight
        position={[0, 4, span * 0.3]}
        intensity={12}
        distance={span}
        color="#ffe3bd"
      />
    </>
  );
}

function CameraRig({
  plan,
  spec,
  build,
  mode,
  paused,
}: {
  plan: Plan;
  spec: HouseSpec;
  build: RefObject<number>;
  mode: CameraMode;
  paused: RefObject<boolean>;
}) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const desired = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(0, 2, 0), []);
  const clock = useRef(0);
  const lastP = useRef(-1);
  const settled = useRef(false);

  const span = Math.max(spec.terrainW, spec.terrainD);
  const portrait = size.height > size.width;

  useFrame((state, delta) => {
    const p = THREE.MathUtils.clamp(build.current, 0, 1);

    // Règle 9 : suspendre complètement quand la section est hors viewport
    if (paused.current) {
      lastP.current = -1;
      settled.current = false;
      return;
    }

    // Règle 9 : arrêter le travail quand p ne bouge plus et que la caméra est installée
    if (p === lastP.current && settled.current) {
      return;
    }
    lastP.current = p;
    const houseMid = 0;

    const topLook = new THREE.Vector3(-3.2, 0, 0.4);
    const topPos = new THREE.Vector3(
      -3.2,
      span * (portrait ? 1.75 : 1.5),
      span * 0.18 + 0.6,
    );
    const shotPos = new THREE.Vector3(
      span * 0.95,
      span * 0.55,
      span * (portrait ? 1.7 : 1.4),
    );
    const shotLook = new THREE.Vector3(-1.4, 2.8, 0.2);
    const massingPos = new THREE.Vector3(
      span * 0.8,
      span * 0.58,
      span * (portrait ? 1.55 : 1.25),
    );
    const massingLook = new THREE.Vector3(0, 2.2, 0);

    if (mode === "auto") {
      const k = smoothstep(0.16, 0.74, p);
      desired.copy(topPos).lerp(shotPos, k);
      target.copy(topLook).lerp(shotLook, k);

      const drift = smoothstep(0.74, 1, p) * 0.42;
      const dx = desired.x - target.x;
      const dz = desired.z - target.z;
      const cos = Math.cos(drift);
      const sin = Math.sin(drift);
      desired.x = target.x + dx * cos - dz * sin;
      desired.z = target.z + dx * sin + dz * cos;

      const damp = 1 - Math.exp(-delta * 3.6);
      camera.position.lerp(desired, damp);
      look.lerp(target, damp);
      camera.up.set(0, 1, 0);
      camera.lookAt(look);

      settled.current =
        camera.position.distanceTo(desired) < 0.02 &&
        look.distanceTo(target) < 0.02;

      debug(store => {
        store.auto = {
          camera,
          scene: state.scene,
          build: build.current,
          desired: desired.toArray(),
          look: look.toArray(),
          span,
          k,
        };
      });
      return;
    }

    if (mode === "massing") {
      desired.copy(massingPos);
      target.copy(massingLook);
    } else if (mode === "three-quarter") {
      desired.copy(shotPos);
      target.copy(shotLook);
    } else {
      const t = clock.current * 0.14;
      desired.set(
        span * (0.95 + Math.sin(t) * 0.05),
        span * 0.55,
        span * (1.4 + Math.cos(t) * 0.05),
      );
      target.set(houseMid - 1.4, 2.8, 0.2);
    }

    camera.up.set(0, 1, 0);
    const damp = 1 - Math.exp(-delta * 3.6);
    camera.position.lerp(desired, damp);
    look.lerp(target, damp);
    camera.lookAt(look);

    settled.current =
      camera.position.distanceTo(desired) < 0.02 &&
      look.distanceTo(target) < 0.02;

    debug(store => {
      store[mode] = {
        camera,
        scene: state.scene,
        build: build.current,
        desired: desired.toArray(),
        look: look.toArray(),
        span,
      };
    });
  });

  return null;
}

function debug(update: (store: Record<string, unknown>) => void) {
  if (process.env.NODE_ENV === "production") return;
  const store = ((window as unknown as Record<string, unknown>).__elevation ??
    {}) as Record<string, unknown>;
  update(store);
  (window as unknown as Record<string, unknown>).__elevation = store;
}

function Site({
  plan,
  spec,
  build,
  massing,
}: {
  plan: Plan;
  spec: HouseSpec;
  build: RefObject<number>;
  massing: boolean;
}) {
  const hw = spec.terrainW / 2;
  const hd = spec.terrainD / 2;
  const drivewayX = wx(plan, plan.garage.x + plan.garage.w / 2);
  const drivewayW = plan.garage.w;
  const entryX = wx(plan, plan.porch.x + plan.porch.w / 2);
  const frontZ = wz(plan, 0);
  const streetZ = hd - 1.2;
  const driveLen = Math.max(1, streetZ - frontZ);

  const trees = useMemo(
    () => [
      { x: -hw + 3.2, z: hd - 4.2, s: 1.15 },
      { x: hw - 3.1, z: hd - 5.4, s: 0.95 },
      { x: -hw + 2.6, z: -hd + 3.8, s: 1.05 },
      { x: hw - 3.6, z: -hd + 3.1, s: 0.9 },
      { x: hw - 1.8, z: 1.2, s: 0.7 },
    ],
    [hw, hd],
  );

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[spec.terrainW + 42, spec.terrainD + 42]} />
        <meshStandardMaterial color="#e8e1d4" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[spec.terrainW, spec.terrainD]} />
        <meshStandardMaterial color={MAT.lawn} roughness={1} />
      </mesh>

      <lineSegments
        position={[0, 0.012, 0]}
        geometry={borderGeometry(spec.terrainW, spec.terrainD)}
      >
        <lineBasicMaterial color="#a79b84" transparent opacity={0.7} />
      </lineSegments>

      {/* rue */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.006, hd - 0.55]}
        receiveShadow
      >
        <planeGeometry args={[spec.terrainW + 8, 1.1]} />
        <meshStandardMaterial color="#cfc9bd" roughness={1} />
      </mesh>

      {/* driveway */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[drivewayX, 0.014, frontZ + driveLen / 2]}
        receiveShadow
      >
        <planeGeometry args={[drivewayW + 0.5, driveLen]} />
        <meshStandardMaterial color={MAT.paving} roughness={1} />
      </mesh>
      {[0.34, 0.67].map((t) => (
        <mesh
          key={t}
          rotation-x={-Math.PI / 2}
          position={[drivewayX, 0.016, frontZ + driveLen * t]}
        >
          <planeGeometry args={[drivewayW, 0.05]} />
          <meshStandardMaterial color="#c2b9a8" roughness={1} />
        </mesh>
      ))}

      {/* chemin d'entrée */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[entryX, 0.015, frontZ + driveLen / 2]}
        receiveShadow
      >
        <planeGeometry args={[2.8, driveLen]} />
        <meshStandardMaterial color="#ded6c6" roughness={1} />
      </mesh>

      {/* haie sur rue */}
      <Hedge x={0} z={hd - 1.05} w={spec.terrainW - 1} d={0.9} count={12} />
      <Hedge x={-hw + 0.9} z={0} w={0.9} d={spec.terrainD - 4} count={10} rotationY />
      <Hedge x={hw - 0.9} z={0} w={0.9} d={spec.terrainD - 4} count={10} rotationY />

      {/* terrasse couverte */}
      {plan.coveredTerrace ? (
        <GroundTerrace plan={plan} build={build} />
      ) : null}

      {trees.map((tree, i) => (
        <Tree key={i} x={tree.x} z={tree.z} scale={tree.s} />
      ))}

      {!massing ? <DrivewayPlanting plan={plan} spec={spec} /> : null}
    </group>
  );
}

function borderGeometry(w: number, d: number) {
  const hw = w / 2;
  const hd = d / 2;
  const pts = [
    -hw, 0, -hd, hw, 0, -hd,
    hw, 0, -hd, hw, 0, hd,
    hw, 0, hd, -hw, 0, hd,
    -hw, 0, hd, -hw, 0, -hd,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

function Hedge({
  x,
  z,
  w,
  d,
  count,
  rotationY,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  count: number;
  rotationY?: boolean;
}) {
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: count }, (_, i) => {
        const t = count === 1 ? 0 : i / (count - 1) - 0.5;
        return (
          <mesh
            key={i}
            position={rotationY ? [0, 0.5, t * d] : [t * w, 0.5, 0]}
            castShadow
          >
            <boxGeometry
              args={
                rotationY
                  ? [w, 1, d / count + 0.1]
                  : [w / count + 0.1, 1, d]
              }
            />
            <meshStandardMaterial color={MAT.hedge} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}

function Tree({
  x,
  z,
  scale,
}: {
  x: number;
  z: number;
  scale: number;
}) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.18, 2.2, 8]} />
        <meshStandardMaterial color="#7c6649" roughness={1} />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow>
        <icosahedronGeometry args={[1.3, 1]} />
        <meshStandardMaterial color="#84987a" roughness={1} flatShading />
      </mesh>
      <mesh position={[0.35, 3.35, 0.12]} castShadow>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color="#97a98a" roughness={1} flatShading />
      </mesh>
      <mesh position={[-0.3, 3.1, -0.2]} castShadow>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#8ea283" roughness={1} flatShading />
      </mesh>
    </group>
  );
}

function DrivewayPlanting({ plan, spec }: { plan: Plan; spec: HouseSpec }) {
  const hw = spec.terrainW / 2;
  const hd = spec.terrainD / 2;
  const frontZ = wz(plan, 0);
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          {Array.from({ length: 4 }, (_, i) => (
            <mesh
              key={i}
              position={[
                side * (hw - 2.1),
                0.3,
                frontZ + 1.4 + i * 1.9,
              ]}
              castShadow
            >
              <icosahedronGeometry args={[0.42, 1]} />
              <meshStandardMaterial color="#93a486" roughness={1} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      <mesh
        position={[wx(plan, plan.garage.x + plan.garage.w / 2), 0.02, hd - 2.2]}
        rotation-x={-Math.PI / 2}
      >
        <planeGeometry args={[plan.garage.w + 0.5, 2.2]} />
        <meshStandardMaterial color="#d3ccbd" roughness={1} />
      </mesh>
    </group>
  );
}

function GroundTerrace({
  plan,
  build,
}: {
  plan: Plan;
  build: RefObject<number>;
}) {
  const t = plan.coveredTerrace!;
  const cx = wx(plan, t.x + t.w / 2);
  const cz = wz(plan, t.z + t.d / 2);
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    if (group.current) {
      group.current.visible = build.current > 0.42;
    }
  });

  return (
    <group ref={group} position={[cx, 0.15, cz]}>
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[t.w, 0.16, t.d]} />
        <meshStandardMaterial color="#d7cbb6" roughness={0.95} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh
          key={i}
          position={[-t.w / 2 + 0.3 + (i * (t.w - 0.6)) / 6, 0.125, 0]}
        >
          <boxGeometry args={[0.03, 0.01, t.d]} />
          <meshStandardMaterial color="#b7a88f" roughness={1} />
        </mesh>
      ))}
      {/* jardinière de bord */}
      <mesh position={[0, 0.35, t.d / 2 - 0.2]} castShadow>
        <boxGeometry args={[t.w - 0.4, 0.7, 0.45]} />
        <meshStandardMaterial color="#c9c0af" roughness={1} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh
          key={`p${i}`}
          position={[-t.w / 2 + 0.6 + i * (t.w - 1.2) / 4, 0.85, t.d / 2 - 0.2]}
          castShadow
        >
          <icosahedronGeometry args={[0.34, 1]} />
          <meshStandardMaterial color="#8ba07e" roughness={1} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.32, -t.d * 0.16]} castShadow>
        <boxGeometry args={[1.9, 0.1, 0.95]} />
        <meshStandardMaterial color={MAT.wood} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.2, -t.d * 0.16]}>
        <boxGeometry args={[1.5, 0.6, 0.6]} />
        <meshStandardMaterial color="#8b6c4d" roughness={0.8} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 0.32, -t.d * 0.05]} castShadow>
          <boxGeometry args={[0.5, 0.42, 0.5]} />
          <meshStandardMaterial color="#c8bca8" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Villa({
  plan,
  spec,
  build,
}: {
  plan: Plan;
  spec: HouseSpec;
  build: RefObject<number>;
}) {
  const ground = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const slab = useRef<THREE.Group>(null);
  const roof = useRef<THREE.Group>(null);
  const detail = useRef<THREE.Group>(null);
  const furniture = useRef<THREE.Group>(null);
  const outline = useRef<THREE.LineBasicMaterial>(null);

  useFrame(() => {
    const p = THREE.MathUtils.clamp(build.current, 0, 1);
    const g = smoothstep(0.03, 0.3, p);
    const u = smoothstep(0.3, 0.62, p);
    const r = smoothstep(0.62, 0.88, p);

    if (ground.current) {
      ground.current.scale.y = Math.max(0.018, g);
      ground.current.visible = g > 0.001;
    }
    if (upper.current) {
      upper.current.scale.y = Math.max(0.001, u);
      upper.current.visible = u > 0.001;
    }
    if (slab.current) {
      slab.current.visible = p > 0.26;
    }
    if (roof.current) {
      roof.current.visible = p > 0.6;
      roof.current.position.y = ROOF_Y_LOCAL + (1 - r) * 2.6;
    }
    if (detail.current) {
      detail.current.visible = p > 0.52;
    }
    if (furniture.current) {
      furniture.current.visible = p > 0.8;
    }
    if (outline.current) {
      outline.current.opacity = 0.9 * (1 - smoothstep(0.08, 0.48, p));
    }
  });

  return (
    <group>
      <GroundSlab plan={plan} />
      <lineSegments
        position={[0, 0.18, 0]}
        geometry={outlineGeometry(plan)}
      >
        <lineBasicMaterial
          ref={outline}
          color="#2b2620"
          transparent
          opacity={0.9}
        />
      </lineSegments>

      <group ref={ground} position={[0, 0.15, 0]}>
        <GroundWalls plan={plan} />
        <GroundOpenings plan={plan} />
        <Stair plan={plan} />
      </group>

      <group ref={slab}>
        <UpperSlab plan={plan} />
      </group>

      <group ref={upper} position={[0, UPPER_BASE, 0]}>
        <UpperShell plan={plan} spec={spec} />
      </group>

      <group ref={detail}>
        <UpperDetails plan={plan} spec={spec} />
        <TerraceDeck plan={plan} />
      </group>

      <group ref={roof}>
        <Roofs plan={plan} spec={spec} />
      </group>

      <CurtainWall plan={plan} build={build} />

      <group ref={furniture}>
        <Furniture plan={plan} />
      </group>
    </group>
  );
}

const ROOF_Y_LOCAL = UPPER_BASE + WALL_HEIGHT + 0.36;

function GroundSlab({ plan }: { plan: Plan }) {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[plan.houseW + 0.36, 0.22, plan.houseD + 0.36]} />
        <meshStandardMaterial color={MAT.concrete} roughness={0.95} />
      </mesh>
      {plan.floors[0].rooms.map((room) => (
        <mesh
          key={room.id}
          position={[
            wx(plan, room.x + room.w / 2),
            0.155,
            wz(plan, room.z + room.d / 2),
          ]}
          receiveShadow
        >
          <boxGeometry args={[room.w - 0.04, 0.05, room.d - 0.04]} />
          <meshStandardMaterial
            color={ROOM_COLORS[room.kind]}
            roughness={0.9}
          />
        </mesh>
      ))}
    </group>
  );
}

function GroundWalls({ plan }: { plan: Plan }) {
  const floor = plan.floors[0];
  return (
    <group>
      {floor.walls.map((wall, i) => {
        if (isEntryWall(plan, wall)) return null;
        return (
          <WallBlock
            key={`${i}-${wall.x1}-${wall.z1}`}
            plan={plan}
            wall={wall}
            openings={floor.openings}
          />
        );
      })}
    </group>
  );
}

function isEntryWall(plan: Plan, wall: WallSeg) {
  const z = plan.porch.z;
  return (
    Math.abs(wall.z1 - z) < 0.02 &&
    Math.abs(wall.z2 - z) < 0.02 &&
    wall.x1 >= wx(plan, plan.porch.x) + plan.houseW / 2 - 0.03 &&
    wall.x2 <= wx(plan, plan.porch.x + plan.porch.w) + plan.houseW / 2 + 0.03
  );
}

function WallBlock({
  plan,
  wall,
  openings,
}: {
  plan: Plan;
  wall: WallSeg;
  openings: Opening[];
}) {
  const horizontal = Math.abs(wall.z1 - wall.z2) < 0.01;
  const start = horizontal
    ? Math.min(wall.x1, wall.x2)
    : Math.min(wall.z1, wall.z2);
  const end = horizontal
    ? Math.max(wall.x1, wall.x2)
    : Math.max(wall.z1, wall.z2);
  const at = horizontal ? wall.z1 : wall.x1;
  const thickness = wall.exterior ? WALL_T_EXTERIOR : WALL_T_INTERIOR;

  const hits = openings
    .filter((o) => {
      const match = horizontal
        ? (o.side === "front" || o.side === "back") &&
          Math.abs(o.at - at) < 0.02
        : (o.side === "left" || o.side === "right") &&
          Math.abs(o.at - at) < 0.02;
      if (!match) return false;
      return (
        o.center - o.width / 2 >= start - 0.02 &&
        o.center + o.width / 2 <= end + 0.02
      );
    })
    .sort((a, b) => a.center - b.center);

  const pieces: { a: number; b: number; y0: number; y1: number }[] = [];
  let cursor = start;
  for (const hit of hits) {
    const lo = hit.center - hit.width / 2;
    const hi = hit.center + hit.width / 2;
    if (lo > cursor + 0.01) pieces.push({ a: cursor, b: lo, y0: 0, y1: WALL_HEIGHT });
    if (hit.sill > 0.02) {
      pieces.push({ a: lo, b: hi, y0: 0, y1: hit.sill });
    }
    if (hit.sill + hit.height < WALL_HEIGHT - 0.02) {
      pieces.push({
        a: lo,
        b: hi,
        y0: hit.sill + hit.height,
        y1: WALL_HEIGHT,
      });
    }
    cursor = Math.max(cursor, hi);
  }
  if (cursor < end - 0.01) {
    pieces.push({ a: cursor, b: end, y0: 0, y1: WALL_HEIGHT });
  }

  return (
    <group>
      {pieces.map((piece, i) => {
        const len = piece.b - piece.a;
        const h = piece.y1 - piece.y0;
        if (len < 0.02 || h < 0.02) return null;
        const mid = (piece.a + piece.b) / 2;
        const x = horizontal ? wx(plan, mid) : wx(plan, at);
        const z = horizontal ? wz(plan, at) : wz(plan, mid);
        return (
          <mesh
            key={i}
            position={[x, piece.y0 + h / 2, z]}
            castShadow
            receiveShadow
          >
            <boxGeometry
              args={
                horizontal
                  ? [len, h, thickness]
                  : [thickness, h, len]
              }
            />
            <meshStandardMaterial
              color={wall.exterior ? MAT.cream : MAT.creamSoft}
              roughness={0.9}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function GroundOpenings({ plan }: { plan: Plan }) {
  return (
    <group>
      {plan.floors[0].openings.map((opening) => (
        <OpeningMesh key={opening.id} plan={plan} opening={opening} />
      ))}
    </group>
  );
}

function OpeningMesh({
  plan,
  opening,
}: {
  plan: Plan;
  opening: Opening;
}) {
  const horizontal = opening.side === "front" || opening.side === "back";
  const x = horizontal
    ? wx(plan, opening.center)
    : wx(plan, opening.at);
  const z = horizontal
    ? wz(plan, opening.at)
    : wz(plan, opening.center);
  const y = opening.sill + opening.height / 2;
  const offset = 0;

  if (opening.kind === "garage") {
    return (
      <group position={[x, y, z]}>
        <mesh position={[0, 0, horizontal ? -0.04 : 0.04]}>
          <boxGeometry
            args={
              horizontal
                ? [opening.width - 0.08, opening.height, 0.1]
                : [0.1, opening.height, opening.width - 0.08]
            }
          />
          <meshStandardMaterial
            color={MAT.navyDeep}
            roughness={0.6}
            metalness={0.3}
          />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh
            key={i}
            position={[
              0,
              -opening.height / 2 + ((i + 1) * opening.height) / 7,
              horizontal ? -0.1 : 0.1,
            ]}
          >
            <boxGeometry
              args={
                horizontal
                  ? [opening.width - 0.16, 0.035, 0.04]
                  : [0.04, 0.035, opening.width - 0.16]
              }
            />
            <meshStandardMaterial color="#46505a" roughness={0.5} metalness={0.4} />
          </mesh>
        ))}
      </group>
    );
  }

  const vertical = !horizontal;
  const panelW = horizontal ? opening.width - 0.1 : 0.06;
  const panelD = horizontal ? 0.06 : opening.width - 0.1;

  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0, horizontal ? 0.035 : 0]}>
        <boxGeometry args={[panelW, opening.height - 0.1, panelD]} />
        <meshStandardMaterial
          color={MAT.glass}
          metalness={0.45}
          roughness={0.12}
          transparent
          opacity={opening.kind === "window" ? 0.74 : 0.58}
        />
      </mesh>
      {/* cadre */}
      <mesh position={[0, opening.height / 2 - 0.03, 0]}>
        <boxGeometry
          args={
            horizontal
              ? [opening.width, 0.07, 0.14]
              : [0.14, 0.07, opening.width]
          }
        />
        <meshStandardMaterial color={MAT.frame} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, -opening.height / 2 + 0.03, 0]}>
        <boxGeometry
          args={
            horizontal
              ? [opening.width, 0.07, 0.14]
              : [0.14, 0.07, opening.width]
          }
        />
        <meshStandardMaterial color={MAT.frame} roughness={0.5} metalness={0.4} />
      </mesh>
      {vertical ? null : (
        <>
          <mesh position={[-opening.width / 2 + 0.03, 0, 0]}>
            <boxGeometry args={[0.06, opening.height, 0.14]} />
            <meshStandardMaterial color={MAT.frame} roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[opening.width / 2 - 0.03, 0, 0]}>
            <boxGeometry args={[0.06, opening.height, 0.14]} />
            <meshStandardMaterial color={MAT.frame} roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.05, opening.height, 0.1]} />
            <meshStandardMaterial color={MAT.frame} roughness={0.5} metalness={0.4} />
          </mesh>
        </>
      )}
      {opening.kind === "door" ? (
        <mesh position={[opening.width * 0.28, 0, horizontal ? 0.1 : 0]}>
          <boxGeometry args={[0.05, 0.5, 0.05]} />
          <meshStandardMaterial color="#c7a66a" metalness={0.8} roughness={0.3} />
        </mesh>
      ) : null}
    </group>
  );
}

function Stair({ plan }: { plan: Plan }) {
  const st = plan.stair;
  const steps = 14;
  const rise = UPPER_BASE / steps;
  const run = st.d / steps;
  const cx = wx(plan, st.x + st.w / 2);
  const z0 = wz(plan, st.z);
  return (
    <group position={[cx, 0, z0]}>
      {Array.from({ length: steps }, (_, i) => {
        const z = -(i + 0.5) * run;
        const y = (i + 0.5) * rise;
        return (
          <mesh key={i} position={[0, y, z]} castShadow receiveShadow>
            <boxGeometry args={[st.w, rise, run + 0.02]} />
            <meshStandardMaterial color="#e7dfd0" roughness={0.9} />
          </mesh>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const z = -0.2 - (i * st.d) / 6;
        const y = ((i * st.d) / 6 + 0.2) * (UPPER_BASE / st.d);
        return (
          <mesh key={`p${i}`} position={[st.w / 2 - 0.05, y + 0.5, z]}>
            <boxGeometry args={[0.03, 1, 0.03]} />
            <meshStandardMaterial
              color="#9aa7aa"
              transparent
              opacity={0.5}
              roughness={0.2}
            />
          </mesh>
        );
      })}
      <mesh
        position={[st.w / 2 - 0.05, UPPER_BASE / 2 + 0.55, -st.d / 2]}
        rotation-x={-Math.atan2(UPPER_BASE, st.d)}
      >
        <boxGeometry args={[0.05, 0.05, Math.hypot(UPPER_BASE, st.d)]} />
        <meshStandardMaterial color="#3a4147" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}

function outlineGeometry(plan: Plan) {
  const hw = plan.houseW / 2;
  const hd = plan.houseD / 2;
  const y = 0.02;
  const pts = [
    -hw, y, -hd, hw, y, -hd,
    hw, y, -hd, hw, y, hd,
    hw, y, hd, -hw, y, hd,
    -hw, y, hd, -hw, y, -hd,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

function UpperSlab({ plan }: { plan: Plan }) {
  const geometry = useMemo(() => {
    const w = plan.houseW;
    const d = plan.houseD;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2);
    shape.lineTo(w / 2, d / 2);
    shape.lineTo(-w / 2, d / 2);
    shape.closePath();

    const st = plan.stair;
    const hole = new THREE.Path();
    const hx = st.x - w / 2;
    const hz0 = st.z - d / 2;
    hole.moveTo(hx, hz0);
    hole.lineTo(hx + st.w, hz0);
    hole.lineTo(hx + st.w, hz0 + st.d);
    hole.lineTo(hx, hz0 + st.d);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: SLAB_T,
      bevelEnabled: false,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  }, [plan]);

  return (
    <mesh
      geometry={geometry}
      position={[0, UPPER_BASE + SLAB_T, 0]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color="#e9e1d2" roughness={0.92} />
    </mesh>
  );
}

function UpperShell({ plan, spec }: { plan: Plan; spec: HouseSpec }) {
  const kx = plan.houseW / 15.2;
  const kz = plan.houseD / 11;
  return (
    <group>
      {/* volume ouest, en encorbellement */}
      <mesh
        position={[
          wx(plan, 2.8 * kx),
          WALL_HEIGHT / 2,
          wz(plan, 5 * kz),
        ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[5.6 * kx, WALL_HEIGHT, 12 * kz]} />
        <meshStandardMaterial color={MAT.navy} roughness={0.55} metalness={0.12} />
        <Edges color="#1e2731" threshold={20} />
      </mesh>

      {/* volume est */}
      <mesh
        position={[wx(plan, 10.4 * kx), WALL_HEIGHT / 2, wz(plan, 5.5 * kz)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[3.2 * kx, WALL_HEIGHT, 11 * kz]} />
        <meshStandardMaterial color={MAT.cream} roughness={0.92} />
        <Edges color="#cfc5b4" threshold={20} />
      </mesh>
      <mesh
        position={[wx(plan, 13.6 * kx), WALL_HEIGHT / 2, wz(plan, 4 * kz)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[3.2 * kx, WALL_HEIGHT, 8 * kz]} />
        <meshStandardMaterial color={MAT.cream} roughness={0.92} />
        <Edges color="#cfc5b4" threshold={20} />
      </mesh>

      {/* bandeau sombre haut du volume est */}
      <mesh position={[wx(plan, 12.2 * kx), WALL_HEIGHT - 0.13, wz(plan, 4 * kz)]}>
        <boxGeometry args={[6.35 * kx, 0.26, 8.02 * kz]} />
        <meshStandardMaterial color={MAT.navyDeep} roughness={0.5} />
      </mesh>

      {/* verrières du volume ouest */}
      <UpperGlazing plan={plan} />

      {/* poteaux blancs du portique */}
      {[5.6, 8.8].map((x) => (
        <mesh
          key={x}
          position={[wx(plan, x * kx), WALL_HEIGHT / 2, wz(plan, 1.55 * kz)]}
          castShadow
        >
          <boxGeometry args={[0.32, WALL_HEIGHT + 0.1, 0.62]} />
          <meshStandardMaterial color={MAT.creamSoft} roughness={0.9} />
        </mesh>
      ))}

      {/* bandeau blanc sous toiture ouest */}
      <mesh position={[wx(plan, 2.8 * kx), WALL_HEIGHT - 0.08, wz(plan, 5 * kz)]}>
        <boxGeometry args={[5.7 * kx, 0.2, 12.02 * kz]} />
        <meshStandardMaterial color={MAT.creamSoft} roughness={0.9} />
      </mesh>

      {/* garde-corps du pont */}
      <GlassRail
        x={wx(plan, plan.porch.x + plan.porch.w / 2)}
        y={0.55}
        z={wz(plan, 0)}
        w={plan.porch.w}
        d={0.05}
      />
      {/* dalle du pont */}
      <mesh
        position={[
          wx(plan, plan.porch.x + plan.porch.w / 2),
          0.06,
          wz(plan, plan.porch.z + plan.porch.d / 2),
        ]}
        castShadow
      >
        <boxGeometry args={[plan.porch.w, 0.14, plan.porch.d]} />
        <meshStandardMaterial color={MAT.creamSoft} roughness={0.9} />
      </mesh>

      {spec.terrace ? null : null}
    </group>
  );
}

function UpperGlazing({ plan }: { plan: Plan }) {
  const kx = plan.houseW / 15.2;
  const kz = plan.houseD / 11;
  const zFront = wz(plan, -1 * kz) + 0.02;
  const zEast = wz(plan, 0) + 0.03;
  const panels = [
    { x: wx(plan, 2.8 * kx), z: zFront, w: 4.2 * kx, h: 2.55, y: 1.68, axis: "x" as const },
    { x: wx(plan, 0) - 0.02, z: wz(plan, 2 * kz), w: 2.5 * kz, h: 2.55, y: 1.68, axis: "z" as const },
    { x: wx(plan, 10.4 * kx), z: zEast, w: 2.2 * kx, h: 2.45, y: 1.62, axis: "x" as const },
    { x: wx(plan, 13.6 * kx), z: zEast, w: 2.2 * kx, h: 2.45, y: 1.68, axis: "x" as const },
    { x: wx(plan, 15.2 * kx) + 0.02, z: wz(plan, 3.4 * kz), w: 2.2 * kz, h: 2.35, y: 1.7, axis: "z" as const },
  ];
  return (
    <group>
      {panels.map((panel, i) => (
        <group key={i} position={[panel.x, 0, panel.z]}>
          <mesh position={[0, panel.y, 0]}>
            <boxGeometry
              args={
                panel.axis === "x"
                  ? [panel.w, panel.h, 0.05]
                  : [0.05, panel.h, panel.w]
              }
            />
            <meshStandardMaterial
              color="#5d7480"
              metalness={0.55}
              roughness={0.1}
              transparent
              opacity={0.88}
            />
          </mesh>
          <mesh position={[0, panel.y + panel.h / 2 + 0.04, 0]}>
            <boxGeometry
              args={
                panel.axis === "x"
                  ? [panel.w + 0.12, 0.08, 0.1]
                  : [0.1, 0.08, panel.w + 0.12]
              }
            />
            <meshStandardMaterial color={MAT.frame} roughness={0.4} />
          </mesh>
          <mesh position={[0, panel.y - panel.h / 2 - 0.04, 0]}>
            <boxGeometry
              args={
                panel.axis === "x"
                  ? [panel.w + 0.12, 0.08, 0.1]
                  : [0.1, 0.08, panel.w + 0.12]
              }
            />
            <meshStandardMaterial color={MAT.frame} roughness={0.4} />
          </mesh>
          {panel.axis === "x" ? (
            <>
              {[-0.5, 0, 0.5].map((t) => (
                <mesh key={t} position={[t * panel.w * 0.9, panel.y, 0]}>
                  <boxGeometry args={[0.05, panel.h, 0.08]} />
                  <meshStandardMaterial color={MAT.frame} roughness={0.4} />
                </mesh>
              ))}
            </>
          ) : (
            <mesh position={[0, panel.y, 0]}>
              <boxGeometry args={[0.09, panel.h, 0.05]} />
              <meshStandardMaterial color={MAT.frame} roughness={0.4} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function GlassRail({
  x,
  y,
  z,
  w,
  d,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
}) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[w, 1, 0.04]} />
        <meshStandardMaterial
          color="#9fb4ba"
          transparent
          opacity={0.34}
          roughness={0.06}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <boxGeometry args={[w, 0.06, 0.08]} />
        <meshStandardMaterial color="#3b444a" metalness={0.5} roughness={0.35} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[-w / 2 + 0.02 + (i * (w - 0.04)) / 4, 0.52, 0]}>
          <boxGeometry args={[0.025, 1, 0.05]} />
          <meshStandardMaterial color="#3b444a" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {d > 0 ? null : null}
    </group>
  );
}

function UpperDetails({ plan, spec }: { plan: Plan; spec: HouseSpec }) {
  const balcony = plan.balcony;
  const terrace = plan.upperTerrace;
  return (
    <group>
      {/* balcon est */}
      {balcony ? (
        <group position={[wx(plan, balcony.x + balcony.w / 2), 0, wz(plan, balcony.z + balcony.d / 2)]}>
          <mesh position={[0, 0.02, 0]} castShadow>
            <boxGeometry args={[balcony.w + 0.1, 0.2, balcony.d]} />
            <meshStandardMaterial color={MAT.creamSoft} roughness={0.9} />
          </mesh>
          <GlassRail
            x={0}
            y={0.12}
            z={balcony.d / 2 - 0.02}
            w={balcony.w}
            d={0}
          />
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * (balcony.w / 2 - 0.02), 0.12, 0]}
              rotation-y={Math.PI / 2}
            >
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[balcony.d, 1, 0.04]} />
                <meshStandardMaterial
                  color="#9fb4ba"
                  transparent
                  opacity={0.34}
                  roughness={0.06}
                  metalness={0.4}
                />
              </mesh>
            </group>
          ))}
          {[-0.9, 0.9].map((x) => (
            <group key={x} position={[x, 0.24, balcony.d / 2 - 0.3]}>
              <mesh castShadow>
                <boxGeometry args={[0.55, 0.45, 0.45]} />
                <meshStandardMaterial color="#c9c0af" roughness={1} />
              </mesh>
              <mesh position={[0, 0.42, 0]} castShadow>
                <icosahedronGeometry args={[0.36, 1]} />
                <meshStandardMaterial color="#8ca17f" roughness={1} flatShading />
              </mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* garde-corps du pont au-dessus du porche */}
      <GlassRail
        x={wx(plan, plan.porch.x + plan.porch.w / 2)}
        y={UPPER_BASE + SLAB_T + 0.02}
        z={wz(plan, 0)}
        w={plan.porch.w}
        d={0}
      />

      {/* pergola de la terrasse d'étage */}
      {spec.terrace && terrace ? (
        <group>
          {[terrace.x + 0.25, terrace.x + terrace.w - 0.25].map(
            (x) => (
              <mesh
                key={x}
                position={[
                  wx(plan, x),
                  UPPER_BASE + 1.4,
                  wz(plan, terrace.z + terrace.d - 0.25),
                ]}
                castShadow
              >
                <boxGeometry args={[0.12, 2.8, 0.12]} />
                <meshStandardMaterial color="#3c4349" roughness={0.5} />
              </mesh>
            ),
          )}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh
              key={i}
              position={[
                wx(plan, terrace.x + terrace.w / 2),
                UPPER_BASE + 2.82,
                wz(plan, terrace.z + 0.3 + (i * (terrace.d - 0.6)) / 6),
              ]}
              castShadow
            >
              <boxGeometry args={[terrace.w + 0.2, 0.1, 0.08]} />
              <meshStandardMaterial color="#8c6d4e" roughness={0.8} />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
}

function TerraceDeck({ plan }: { plan: Plan }) {
  if (!plan.upperTerrace) return null;
  const t = plan.upperTerrace;
  const cx = wx(plan, t.x + t.w / 2);
  const cz = wz(plan, t.z + t.d / 2);
  return (
    <group position={[cx, UPPER_BASE + SLAB_T + 0.02, cz]}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[t.w, 0.07, t.d]} />
        <meshStandardMaterial color="#d5c8b2" roughness={1} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[-t.w / 2 + 0.2 + (i * (t.w - 0.4)) / 9, 0.085, 0]}>
          <boxGeometry args={[0.025, 0.012, t.d]} />
          <meshStandardMaterial color="#b6a78f" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, t.d / 2]} rotation-y={0}>
        <boxGeometry args={[t.w, 1, 0.04]} />
        <meshStandardMaterial
          color="#9fb4ba"
          transparent
          opacity={0.32}
          roughness={0.06}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 1.02, t.d / 2]}>
        <boxGeometry args={[t.w, 0.06, 0.08]} />
        <meshStandardMaterial color="#3b444a" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[t.w / 2, 0.5, 0]} rotation-y={Math.PI / 2}>
        <boxGeometry args={[t.d, 1, 0.04]} />
        <meshStandardMaterial
          color="#9fb4ba"
          transparent
          opacity={0.32}
          roughness={0.06}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
}

function CurtainWall({
  plan,
  build,
}: {
  plan: Plan;
  build: RefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  const width = plan.porch.w;
  const x = wx(plan, plan.porch.x + plan.porch.w / 2);
  const z = wz(plan, plan.porch.z);
  const height = UPPER_BASE + WALL_HEIGHT - 0.2;

  useFrame(() => {
    if (!group.current) return;
    const p = THREE.MathUtils.clamp(build.current, 0, 1);
    const k = smoothstep(0.34, 0.7, p);
    group.current.visible = k > 0.001;
    group.current.scale.y = Math.max(0.001, k);
  });

  return (
    <group ref={group} position={[x, 0.15, z]}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, 0.07]} />
        <meshStandardMaterial
          color="#6f8794"
          metalness={0.55}
          roughness={0.08}
          transparent
          opacity={0.5}
        />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[-width / 2 + (i * width) / 4, height / 2, 0.02]}>
          <boxGeometry args={[0.05, height, 0.12]} />
          <meshStandardMaterial color={MAT.frame} roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      {[0, LEVEL_LINE, height].map((y) => (
        <mesh key={y} position={[0, y, 0.02]}>
          <boxGeometry args={[width, 0.07, 0.12]} />
          <meshStandardMaterial color={MAT.frame} roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.35, 0.06]}>
        <boxGeometry args={[1.5, 2.55, 0.05]} />
        <meshStandardMaterial
          color="#4f6470"
          metalness={0.6}
          roughness={0.07}
          transparent
          opacity={0.72}
        />
      </mesh>
      <mesh position={[0.5, 1.25, 0.11]}>
        <boxGeometry args={[0.04, 0.5, 0.04]} />
        <meshStandardMaterial color="#c7a66a" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

const LEVEL_LINE = UPPER_BASE - 0.15;

function Roofs({ plan, spec }: { plan: Plan; spec: HouseSpec }) {
  const kx = plan.houseW / 15.2;
  const kz = plan.houseD / 11;
  return (
    <group>
      {/* toiture ouest */}
      <group position={[wx(plan, 2.6 * kx), 0, wz(plan, 4.65 * kz)]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[7 * kx, 0.34, 13.1 * kz]} />
          <meshStandardMaterial color={MAT.navyDeep} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[6.7 * kx, 0.14, 12.8 * kz]} />
          <meshStandardMaterial color="#3b4653" roughness={0.7} />
        </mesh>
      </group>

      {/* toiture est */}
      <group position={[wx(plan, 12.2 * kx), 0, wz(plan, 4 * kz)]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[7.8 * kx, 0.34, 9.3 * kz]} />
          <meshStandardMaterial color={MAT.roof} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[7.5 * kx, 0.1, 9 * kz]} />
          <meshStandardMaterial color="#f0e9dc" roughness={0.95} />
        </mesh>
      </group>
      <mesh position={[wx(plan, 10.35 * kx), 0, wz(plan, 9.8 * kz)]} castShadow>
        <boxGeometry args={[4.1 * kx, 0.34, 2.8 * kz]} />
        <meshStandardMaterial color={MAT.roof} roughness={0.9} />
      </mesh>

      {/* casquette du porche */}
      <mesh
        position={[
          wx(plan, plan.porch.x + plan.porch.w / 2),
          0.28,
          wz(plan, 2.2 * kz),
        ]}
        castShadow
      >
        <boxGeometry args={[plan.porch.w + 1.3 * kx, 0.24, 8 * kz]} />
        <meshStandardMaterial color={MAT.creamSoft} roughness={0.9} />
      </mesh>

      {spec.terrace ? null : null}
    </group>
  );
}

function Massing({ plan, spec }: { plan: Plan; spec: HouseSpec }) {
  const kx = plan.houseW / 15.2;
  const kz = plan.houseD / 11;
  return (
    <group>
      <mesh position={[0, 1.65, 0]} castShadow>
        <boxGeometry args={[plan.houseW, 3.3, plan.houseD]} />
        <meshStandardMaterial
          color={MAT.cream}
          transparent
          opacity={0.32}
          depthWrite={false}
          roughness={0.9}
        />
        <Edges color="#8d8270" threshold={10} />
      </mesh>

      <mesh position={[wx(plan, 2.8 * kx), UPPER_BASE + 1.5, wz(plan, 5 * kz)]} castShadow>
        <boxGeometry args={[5.6 * kx, 3, 12 * kz]} />
        <meshStandardMaterial
          color={MAT.navy}
          transparent
          opacity={0.5}
          depthWrite={false}
          roughness={0.6}
        />
        <Edges color="#2a3542" threshold={10} />
      </mesh>

      <mesh position={[wx(plan, 10.4 * kx), UPPER_BASE + 1.5, wz(plan, 5.5 * kz)]} castShadow>
        <boxGeometry args={[3.2 * kx, 3, 11 * kz]} />
        <meshStandardMaterial
          color={MAT.cream}
          transparent
          opacity={0.42}
          depthWrite={false}
          roughness={0.9}
        />
        <Edges color="#a79a84" threshold={10} />
      </mesh>
      <mesh position={[wx(plan, 13.6 * kx), UPPER_BASE + 1.5, wz(plan, 4 * kz)]} castShadow>
        <boxGeometry args={[3.2 * kx, 3, 8 * kz]} />
        <meshStandardMaterial
          color={MAT.cream}
          transparent
          opacity={0.42}
          depthWrite={false}
          roughness={0.9}
        />
        <Edges color="#a79a84" threshold={10} />
      </mesh>

      <mesh position={[wx(plan, 2.6 * kx), ROOF_Y_LOCAL, wz(plan, 4.65 * kz)]}>
        <boxGeometry args={[7 * kx, 0.3, 13.1 * kz]} />
        <meshStandardMaterial
          color={MAT.navy}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
        <Edges color="#2a3542" threshold={10} />
      </mesh>
      <mesh position={[wx(plan, 12.2 * kx), ROOF_Y_LOCAL, wz(plan, 4 * kz)]}>
        <boxGeometry args={[7.8 * kx, 0.3, 9.3 * kz]} />
        <meshStandardMaterial
          color={MAT.cream}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
        <Edges color="#a79a84" threshold={10} />
      </mesh>

      {plan.balcony ? (
        <mesh
          position={[
            wx(plan, plan.balcony.x + plan.balcony.w / 2),
            UPPER_BASE + 0.1,
            wz(plan, plan.balcony.z + plan.balcony.d / 2),
          ]}
        >
          <boxGeometry args={[plan.balcony.w, 0.2, plan.balcony.d]} />
          <meshStandardMaterial
            color={MAT.creamSoft}
            transparent
            opacity={0.6}
            depthWrite={false}
          />
        </mesh>
      ) : null}

      {spec.terrace && plan.upperTerrace ? (
        <mesh
          position={[
            wx(plan, plan.upperTerrace.x + plan.upperTerrace.w / 2),
            UPPER_BASE + 0.12,
            wz(plan, plan.upperTerrace.z + plan.upperTerrace.d / 2),
          ]}
        >
          <boxGeometry args={[plan.upperTerrace.w, 0.2, plan.upperTerrace.d]} />
          <meshStandardMaterial
            color="#d4c6ae"
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </mesh>
      ) : null}

      <Footprint plan={plan} />
    </group>
  );
}

function Footprint({ plan }: { plan: Plan }) {
  const geometry = useMemo(() => {
    const hw = plan.houseW / 2;
    const hd = plan.houseD / 2;
    const y = 0.06;
    const pts = [
      -hw, y, -hd, hw, y, -hd,
      hw, y, -hd, hw, y, hd,
      hw, y, hd, -hw, y, hd,
      -hw, y, hd, -hw, y, -hd,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [plan.houseW, plan.houseD]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#8c7f6a" transparent opacity={0.9} />
    </lineSegments>
  );
}

function Furniture({ plan }: { plan: Plan }) {
  return (
    <group>
      {plan.floors[0].rooms.map((room) => (
        <RoomFurniture key={room.id} plan={plan} room={room} />
      ))}
    </group>
  );
}

function RoomFurniture({ plan, room }: { plan: Plan; room: Room }) {
  const cx = wx(plan, room.x + room.w / 2);
  const cz = wz(plan, room.z + room.d / 2);
  const back = wz(plan, room.z + room.d);

  if (room.kind === "chambre") {
    const bedW = Math.min(1.7, room.w * 0.55);
    const bedD = Math.min(2.1, room.d * 0.55);
    return (
      <group position={[cx, 0, back + bedD / 2 + 0.35]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[bedW, 0.36, bedD]} />
          <meshStandardMaterial color="#c6b9a4" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.5, -0.04]} castShadow>
          <boxGeometry args={[bedW - 0.12, 0.14, bedD - 0.2]} />
          <meshStandardMaterial color="#efe8dc" roughness={1} />
        </mesh>
        <mesh position={[0, 0.6, -bedD * 0.28]}>
          <boxGeometry args={[bedW * 0.66, 0.14, 0.5]} />
          <meshStandardMaterial color="#f7f2e8" roughness={1} />
        </mesh>
        <mesh position={[0, 0.86, -bedD / 2 - 0.04]}>
          <boxGeometry args={[bedW + 0.12, 0.9, 0.08]} />
          <meshStandardMaterial color="#9d7d5c" roughness={0.85} />
        </mesh>
        <mesh position={[bedW / 2 + 0.35, 0.3, 0]} castShadow>
          <boxGeometry args={[0.45, 0.6, 0.4]} />
          <meshStandardMaterial color="#8f7557" roughness={0.8} />
        </mesh>
      </group>
    );
  }

  if (room.kind === "sejour") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[room.w * 0.58, room.d * 0.45]} />
          <meshStandardMaterial color="#cdbfa9" roughness={1} />
        </mesh>
        <mesh position={[-room.w * 0.16, 0.3, -room.d * 0.18]} castShadow>
          <boxGeometry args={[2.4, 0.55, 0.95]} />
          <meshStandardMaterial color="#b3a691" roughness={0.95} />
        </mesh>
        <mesh position={[-room.w * 0.16, 0.66, -room.d * 0.18 - 0.4]} castShadow>
          <boxGeometry args={[2.4, 0.6, 0.16]} />
          <meshStandardMaterial color="#b3a691" roughness={0.95} />
        </mesh>
        <mesh position={[0.1, 0.26, 0.2]} castShadow>
          <boxGeometry args={[1.1, 0.12, 0.6]} />
          <meshStandardMaterial color="#96754f" roughness={0.7} />
        </mesh>
        <mesh position={[room.w * 0.24, 0.24, -room.d * 0.34]} castShadow>
          <boxGeometry args={[1.1, 0.08, 0.62]} />
          <meshStandardMaterial color="#a4815a" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  if (room.kind === "cuisine") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.46, room.d * 0.3]} castShadow>
          <boxGeometry args={[Math.min(4.2, room.w * 0.55), 0.92, 0.68]} />
          <meshStandardMaterial color="#e8e0d1" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.94, room.d * 0.3]}>
          <boxGeometry args={[Math.min(4.25, room.w * 0.55) + 0.06, 0.06, 0.72]} />
          <meshStandardMaterial color="#aca08b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[2.6, 0.92, 1.15]} />
          <meshStandardMaterial color="#e2d9c9" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.94, 0]}>
          <boxGeometry args={[2.66, 0.06, 1.2]} />
          <meshStandardMaterial color="#aca08b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.36, -room.d * 0.28]} castShadow>
          <boxGeometry args={[1.9, 0.08, 1]} />
          <meshStandardMaterial color="#9a7a55" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  if (room.kind === "sdb") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.3, room.d * 0.24]} castShadow>
          <boxGeometry args={[Math.min(1.6, room.w - 0.5), 0.56, 0.66]} />
          <meshStandardMaterial color="#f2eee5" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.03, -room.d * 0.18]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[Math.min(1.3, room.w - 0.7), room.d * 0.4]} />
          <meshStandardMaterial color="#cbd8dd" roughness={0.4} />
        </mesh>
      </group>
    );
  }

  if (room.kind === "dressing") {
    return (
      <group position={[cx, 0, back + 0.28]}>
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[room.w - 0.3, 2.1, 0.5]} />
          <meshStandardMaterial color="#bbaa93" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (room.kind === "bureau") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[1.9, 0.08, 0.8]} />
          <meshStandardMaterial color="#a5825a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.25, 0.7]} castShadow>
          <boxGeometry args={[0.55, 0.5, 0.55]} />
          <meshStandardMaterial color="#8b7458" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  return null;
}
