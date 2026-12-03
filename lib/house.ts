export type HouseSpec = {
  terrainW: number;
  terrainD: number;
  surface: number;
  bedrooms: number;
  terrace: boolean;
};

export const DEFAULT_SPEC: HouseSpec = {
  terrainW: 26,
  terrainD: 32,
  surface: 300,
  bedrooms: 4,
  terrace: true,
};

export type RoomKind =
  | "sejour"
  | "cuisine"
  | "entree"
  | "chambre"
  | "sdb"
  | "dressing"
  | "garage"
  | "bureau"
  | "hall"
  | "service"
  | "terrasse";

export type Room = {
  id: string;
  name: string;
  kind: RoomKind;
  x: number;
  z: number;
  w: number;
  d: number;
};

export type WallSeg = {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  exterior: boolean;
};

export type Opening = {
  id: string;
  roomId: string;
  side: "front" | "back" | "left" | "right";
  /** coordonnée du mur : z pour front/back, x pour left/right */
  at: number;
  /** coordonnée le long du mur : x pour front/back, z pour left/right */
  center: number;
  width: number;
  sill: number;
  height: number;
  kind: "window" | "door" | "garage" | "sliding";
};

export type Rect = { x: number; z: number; w: number; d: number };

export type FloorId = "rdc" | "etage";

export type FloorPlan = {
  id: FloorId;
  name: string;
  rooms: Room[];
  walls: WallSeg[];
  openings: Opening[];
  surface: number;
};

export type Plan = {
  houseW: number;
  houseD: number;
  terrainW: number;
  terrainD: number;
  floors: FloorPlan[];
  /** rez-de-chaussée, pour compatibilité */
  rooms: Room[];
  walls: WallSeg[];
  openings: Opening[];
  surface: number;
  floorSurfaces: number[];
  footprint: number;
  height: number;
  levels: number;
  garage: Rect;
  porch: Rect;
  stair: Rect;
  coveredTerrace: Rect | null;
  upperTerrace: Rect | null;
  balcony: Rect | null;
};

export const ROOM_COLORS: Record<RoomKind, string> = {
  sejour: "#e4c59a",
  cuisine: "#c9d3bc",
  entree: "#ded5c5",
  chambre: "#e6b8a4",
  sdb: "#b6ccd5",
  dressing: "#d5c6b0",
  garage: "#cdc6b7",
  bureau: "#d8cfa6",
  hall: "#e9e2d4",
  service: "#c3d0c4",
  terrasse: "#d6cab4",
};

export const ROOM_LABELS: Record<RoomKind, string> = {
  sejour: "Séjour",
  cuisine: "Cuisine",
  entree: "Entrée",
  chambre: "Chambre",
  sdb: "Salle d'eau",
  dressing: "Dressing",
  garage: "Garage",
  bureau: "Bureau",
  hall: "Palier",
  service: "Service",
  terrasse: "Terrasse",
};

export const WALL_HEIGHT = 3;
export const WALL_T_EXTERIOR = 0.24;
export const WALL_T_INTERIOR = 0.12;
export const LEVEL_H = 3.15;
export const SLAB_T = 0.32;
export const UPPER_BASE = LEVEL_H + SLAB_T;
export const ROOF_Y = UPPER_BASE + WALL_HEIGHT;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const near = (a: number, b: number, eps = 0.006) => Math.abs(a - b) < eps;

const num = (v: number) => Math.round(v * 1000) / 1000;

const rect = (x: number, z: number, w: number, d: number, s: number): Rect => ({
  x: num(x * s),
  z: num(z * s),
  w: num(w * s),
  d: num(d * s),
});

/**
 * Villa contemporaine sur deux niveaux, d'après le plan de référence :
 * garage double au sud-ouest, séjour double hauteur au sud-est,
 * cuisine ouverte au nord, suite parentale à l'étage ouest,
 * trois chambres à l'est, terrasse couverte au rez-de-chaussée
 * et terrasse plein ciel au niveau 1.
 */
export function generatePlan(spec: HouseSpec): Plan {
  const target = clamp(spec.surface, 180, 420);
  const usableW = Math.max(9, spec.terrainW - 8);
  const usableD = Math.max(9, spec.terrainD - 13);
  const fit = Math.min(usableW / 15.2, usableD / 11);
  const s = clamp(Math.min(Math.sqrt(target / 300), fit), 0.62, 1.28);

  const houseW = num(15.2 * s);
  const houseD = num(11 * s);

  const ground: Room[] = [
    { id: "garage", name: "Garage", kind: "garage", x: 0, z: 0, w: 5.6, d: 6 },
    { id: "entree", name: "Entrée", kind: "entree", x: 5.6, z: 1.4, w: 3.2, d: 4.6 },
    { id: "sejour", name: "Séjour", kind: "sejour", x: 8.8, z: 0, w: 6.4, d: 6 },
    { id: "cellier", name: "Cellier", kind: "service", x: 0, z: 6, w: 3.4, d: 1.8 },
    { id: "buanderie", name: "Buanderie", kind: "service", x: 0, z: 7.8, w: 3.4, d: 1.6 },
    { id: "garde-manger", name: "Garde-manger", kind: "service", x: 0, z: 9.4, w: 3.4, d: 1.6 },
    { id: "cuisine", name: "Cuisine / repas", kind: "cuisine", x: 3.4, z: 6, w: 8.5, d: 5 },
  ];

  const upper: Room[] = [
    { id: "suite", name: "Suite parentale", kind: "chambre", x: 0, z: 0, w: 5.6, d: 3.6 },
    { id: "sdb-suite", name: "Bain parentale", kind: "sdb", x: 0, z: 3.6, w: 2.8, d: 2.4 },
    { id: "dressing-suite", name: "Dressing", kind: "dressing", x: 2.8, z: 3.6, w: 2.8, d: 2.4 },
    { id: "chambre-2", name: "Chambre 2", kind: "chambre", x: 0, z: 6, w: 3, d: 5 },
    { id: "sdb-2", name: "Salle d'eau 2", kind: "sdb", x: 3, z: 6, w: 2.6, d: 2 },
    { id: "dressing-2", name: "Dressing 2", kind: "dressing", x: 3, z: 8, w: 2.6, d: 3 },
    { id: "palier", name: "Palier", kind: "hall", x: 5.6, z: 1.4, w: 3.2, d: 9.6 },
    { id: "chambre-3", name: "Chambre 3", kind: "chambre", x: 8.8, z: 0, w: 3.2, d: 5 },
    { id: "chambre-4", name: "Chambre 4", kind: "chambre", x: 12, z: 0, w: 3.2, d: 8 },
    { id: "sdb-3", name: "Salle d'eau 3", kind: "sdb", x: 8.8, z: 5, w: 1.6, d: 3 },
    { id: "dressing-3", name: "Dressing 3", kind: "dressing", x: 10.4, z: 5, w: 1.6, d: 3 },
    { id: "couloir", name: "Couloir", kind: "hall", x: 8.8, z: 8, w: 3.2, d: 3 },
  ];

  if (spec.bedrooms <= 3) {
    const office = upper.find((r) => r.id === "chambre-4");
    if (office) {
      office.name = "Bureau";
      office.kind = "bureau";
    }
  }

  const scaledGround = ground.map((r) => ({
    ...r,
    x: num(r.x * s),
    z: num(r.z * s),
    w: num(r.w * s),
    d: num(r.d * s),
  }));
  const scaledUpper = upper.map((r) => ({
    ...r,
    x: num(r.x * s),
    z: num(r.z * s),
    w: num(r.w * s),
    d: num(r.d * s),
  }));

  const stair = rect(6.4, 1.8, 1.8, 3.2, s);
  const porch = rect(5.6, 0, 3.2, 1.4, s);
  const garage = rect(0, 0, 5.6, 6, s);
  const coveredTerrace = rect(11.9, 6, 3.3, 5, s);
  const upperTerrace = spec.terrace ? rect(12, 8, 3.2, 3, s) : null;
  const balcony = rect(12, -1.4, 3.2, 1.4, s);

  const openingsGround = buildGroundOpenings(scaledGround, s);
  const openingsUpper = buildUpperOpenings(scaledUpper, s, spec.terrace);

  const rdc: FloorPlan = {
    id: "rdc",
    name: "Rez-de-chaussée",
    rooms: scaledGround,
    walls: buildWalls(scaledGround, houseW, houseD),
    openings: openingsGround,
    surface: Math.round(
      scaledGround.reduce((sum, r) => sum + r.w * r.d, 0) * 10,
    ) / 10,
  };

  const etage: FloorPlan = {
    id: "etage",
    name: "Étage",
    rooms: scaledUpper,
    walls: buildWalls(scaledUpper, houseW, houseD),
    openings: openingsUpper,
    surface: Math.round(
      scaledUpper.reduce((sum, r) => sum + r.w * r.d, 0) * 10,
    ) / 10,
  };

  return {
    houseW,
    houseD,
    terrainW: spec.terrainW,
    terrainD: spec.terrainD,
    floors: [rdc, etage],
    rooms: rdc.rooms,
    walls: rdc.walls,
    openings: rdc.openings,
    surface: Math.round((rdc.surface + etage.surface) * 10) / 10,
    floorSurfaces: [rdc.surface, etage.surface],
    footprint: Math.round(houseW * houseD * 10) / 10,
    height: Math.round((ROOF_Y + 0.5) * 10) / 10,
    levels: 2,
    garage,
    porch,
    stair,
    coveredTerrace,
    upperTerrace,
    balcony,
  };
}

function buildGroundOpenings(rooms: Room[], s: number): Opening[] {
  const openings: Opening[] = [];
  const room = (id: string) => rooms.find((r) => r.id === id);
  const add = (o: Opening) => openings.push(o);

  const garage = room("garage");
  const entree = room("entree");
  const sejour = room("sejour");
  const cuisine = room("cuisine");
  const cellier = room("cellier");

  if (garage) {
    add({
      id: "porte-garage",
      roomId: garage.id,
      side: "front",
      at: garage.z,
      center: num(garage.x + garage.w / 2),
      width: num(garage.w * 0.8),
      sill: 0,
      height: 2.35,
      kind: "garage",
    });
  }

  if (entree) {
    add({
      id: "porte-entree",
      roomId: entree.id,
      side: "front",
      at: entree.z,
      center: num(entree.x + entree.w / 2),
      width: num(1.5 * s),
      sill: 0,
      height: 2.65,
      kind: "door",
    });
  }

  if (sejour) {
    add({
      id: "baie-sejour",
      roomId: sejour.id,
      side: "front",
      at: sejour.z,
      center: num(sejour.x + sejour.w * 0.56),
      width: num(sejour.w * 0.74),
      sill: 0.08,
      height: 2.7,
      kind: "window",
    });
    add({
      id: "baie-sejour-est",
      roomId: sejour.id,
      side: "right",
      at: num(sejour.x + sejour.w),
      center: num(sejour.z + sejour.d * 0.52),
      width: num(sejour.d * 0.66),
      sill: 0.08,
      height: 2.7,
      kind: "window",
    });
    add({
      id: "baie-terrasse",
      roomId: sejour.id,
      side: "back",
      at: num(sejour.z + sejour.d),
      center: num(sejour.x + sejour.w * 0.62),
      width: num(sejour.w * 0.48),
      sill: 0,
      height: 2.45,
      kind: "sliding",
    });
  }

  if (cuisine) {
    add({
      id: "fenetre-cuisine",
      roomId: cuisine.id,
      side: "back",
      at: num(cuisine.z + cuisine.d),
      center: num(cuisine.x + cuisine.w * 0.38),
      width: num(2.6 * s),
      sill: 0.95,
      height: 1.35,
      kind: "window",
    });
  }

  if (cellier) {
    add({
      id: "fenetre-cellier",
      roomId: cellier.id,
      side: "left",
      at: cellier.x,
      center: num(cellier.z + cellier.d * 0.5),
      width: num(0.9 * s),
      sill: 1.45,
      height: 0.75,
      kind: "window",
    });
  }

  return openings;
}

function buildUpperOpenings(
  rooms: Room[],
  s: number,
  terrace: boolean,
): Opening[] {
  const openings: Opening[] = [];
  const room = (id: string) => rooms.find((r) => r.id === id);
  const add = (o: Opening) => openings.push(o);

  const suite = room("suite");
  const chambre2 = room("chambre-2");
  const chambre3 = room("chambre-3");
  const chambre4 = room("chambre-4");
  const sdbSuite = room("sdb-suite");
  const sdb2 = room("sdb-2");
  const sdb3 = room("sdb-3");
  const couloir = room("couloir");

  if (suite) {
    add({
      id: "baie-suite",
      roomId: suite.id,
      side: "front",
      at: suite.z,
      center: num(suite.x + suite.w * 0.54),
      width: num(suite.w * 0.72),
      sill: 0.14,
      height: 2.55,
      kind: "window",
    });
    add({
      id: "baie-suite-ouest",
      roomId: suite.id,
      side: "left",
      at: suite.x,
      center: num(suite.z + suite.d * 0.5),
      width: num(suite.d * 0.62),
      sill: 0.14,
      height: 2.55,
      kind: "window",
    });
  }

  if (chambre2) {
    add({
      id: "fenetre-chambre-2",
      roomId: chambre2.id,
      side: "back",
      at: num(chambre2.z + chambre2.d),
      center: num(chambre2.x + chambre2.w * 0.5),
      width: num(1.6 * s),
      sill: 0.95,
      height: 1.25,
      kind: "window",
    });
  }

  if (chambre3) {
    add({
      id: "baie-chambre-3",
      roomId: chambre3.id,
      side: "front",
      at: chambre3.z,
      center: num(chambre3.x + chambre3.w * 0.5),
      width: num(chambre3.w * 0.7),
      sill: 0.12,
      height: 2.55,
      kind: "window",
    });
  }

  if (chambre4) {
    add({
      id: "baie-chambre-4",
      roomId: chambre4.id,
      side: "front",
      at: chambre4.z,
      center: num(chambre4.x + chambre4.w * 0.5),
      width: num(chambre4.w * 0.7),
      sill: 0.12,
      height: 2.55,
      kind: "window",
    });
    add({
      id: "fenetre-chambre-4",
      roomId: chambre4.id,
      side: "right",
      at: num(chambre4.x + chambre4.w),
      center: num(chambre4.z + chambre4.d * 0.42),
      width: num(2.2 * s),
      sill: 0.95,
      height: 1.25,
      kind: "window",
    });
  }

  for (const bath of [sdbSuite, sdb2, sdb3]) {
    if (!bath) continue;
    const side = bath.z + bath.d >= 11 * s - 0.4 ? "back" : "right";
    add({
      id: `fenetre-${bath.id}`,
      roomId: bath.id,
      side,
      at: side === "back" ? num(bath.z + bath.d) : num(bath.x + bath.w),
      center:
        side === "back"
          ? num(bath.x + bath.w * 0.5)
          : num(bath.z + bath.d * 0.5),
      width: num(0.9 * s),
      sill: 1.4,
      height: 0.8,
      kind: "window",
    });
  }

  if (couloir && terrace) {
    add({
      id: "porte-terrasse",
      roomId: couloir.id,
      side: "right",
      at: num(couloir.x + couloir.w),
      center: num(couloir.z + couloir.d * 0.55),
      width: num(1.3 * s),
      sill: 0,
      height: 2.4,
      kind: "door",
    });
  }

  return openings;
}

function buildWalls(rooms: Room[], width: number, depth: number): WallSeg[] {
  type Edge = {
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    horizontal: boolean;
  };

  const xs = new Set<number>([0, width]);
  const zs = new Set<number>([0, depth]);
  for (const room of rooms) {
    xs.add(room.x);
    xs.add(room.x + room.w);
    zs.add(room.z);
    zs.add(room.z + room.d);
  }
  const cutsX = [...xs].sort((a, b) => a - b);
  const cutsZ = [...zs].sort((a, b) => a - b);

  const edges = new Map<string, Edge>();
  const addEdge = (x1: number, z1: number, x2: number, z2: number) => {
    const horizontal = near(z1, z2);
    const a = num(horizontal ? Math.min(x1, x2) : x1);
    const b = num(horizontal ? Math.max(x1, x2) : Math.max(z1, z2));
    const c = num(horizontal ? z1 : x1);
    const cuts = horizontal ? cutsX : cutsZ;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const stops = [
      lo,
      ...cuts.filter((v) => v > lo + 0.004 && v < hi - 0.004),
      hi,
    ];
    for (let i = 0; i < stops.length - 1; i += 1) {
      const p = num(stops[i]);
      const q = num(stops[i + 1]);
      if (q - p < 0.02) continue;
      const key = horizontal
        ? `h:${p}:${q}:${num(c)}`
        : `v:${num(c)}:${p}:${q}`;
      if (edges.has(key)) continue;
      edges.set(key, {
        x1: horizontal ? p : c,
        z1: horizontal ? c : p,
        x2: horizontal ? q : c,
        z2: horizontal ? c : q,
        horizontal,
      });
    }
  };

  for (const room of rooms) {
    addEdge(room.x, room.z, room.x + room.w, room.z);
    addEdge(room.x, room.z + room.d, room.x + room.w, room.z + room.d);
    addEdge(room.x, room.z, room.x, room.z + room.d);
    addEdge(room.x + room.w, room.z, room.x + room.w, room.z + room.d);
  }

  const inside = (x: number, z: number) =>
    rooms.some(
      (r) =>
        x > r.x + 0.002 &&
        x < r.x + r.w - 0.002 &&
        z > r.z + 0.002 &&
        z < r.z + r.d - 0.002,
    );

  return [...edges.values()].map((edge) => {
    const mx = (edge.x1 + edge.x2) / 2;
    const mz = (edge.z1 + edge.z2) / 2;
    const nx = edge.horizontal ? 0 : 1;
    const nz = edge.horizontal ? 1 : 0;
    const a = inside(mx + nx * 0.14, mz + nz * 0.14);
    const b = inside(mx - nx * 0.14, mz - nz * 0.14);
    return {
      x1: edge.x1,
      z1: edge.z1,
      x2: edge.x2,
      z2: edge.z2,
      exterior: a !== b,
    };
  });
}

export type Check = {
  id: string;
  label: string;
  detail: string;
  status: "ok" | "warn";
};

export function validatePlan(spec: HouseSpec, plan: Plan): Check[] {
  const checks: Check[] = [];
  const ground = plan.floors[0];
  const upper = plan.floors[1];
  const bedrooms = upper.rooms.filter((r) => r.kind === "chambre");
  const smallest = bedrooms.reduce<Room | null>(
    (min, r) => (!min || r.w * r.d < min.w * min.d ? r : min),
    null,
  );
  const sejour = ground.rooms.find((r) => r.kind === "sejour");
  const kitchen = ground.rooms.find((r) => r.kind === "cuisine");
  const suite = upper.rooms.find((r) => r.id === "suite");
  const suiteBath = upper.rooms.find((r) => r.id === "sdb-suite");
  const gap = Math.abs(plan.surface - spec.surface) / spec.surface;

  checks.push({
    id: "programme",
    label: "Programme",
    detail:
      gap <= 0.14
        ? `${plan.surface.toFixed(1)} m² sur deux niveaux pour ${spec.surface} m² demandés.`
        : `${plan.surface.toFixed(1)} m² sur deux niveaux : le terrain limite l'emprise à ${plan.houseW.toFixed(1)} × ${plan.houseD.toFixed(1)} m.`,
    status: gap <= 0.14 ? "ok" : "warn",
  });

  checks.push({
    id: "implantation",
    label: "Implantation",
    detail: `Emprise ${plan.footprint.toFixed(1)} m², retraits de 4 m latéraux et 8 m sur rue conservés.`,
    status:
      plan.houseW + 8 <= spec.terrainW && plan.houseD + 13 <= spec.terrainD
        ? "ok"
        : "warn",
  });

  checks.push({
    id: "sejour",
    label: "Séjour double hauteur",
    detail: sejour
      ? `${(sejour.w * sejour.d).toFixed(1)} m², baie plein sud et baie d'angle à l'est, ouverture sur la terrasse couverte.`
      : "Séjour absent du plan.",
    status: sejour && sejour.w * sejour.d >= 28 ? "ok" : "warn",
  });

  checks.push({
    id: "garage",
    label: "Garage double",
    detail: `${(plan.garage.w * plan.garage.d).toFixed(1)} m², deux voitures, accès direct sur le driveway.`,
    status: plan.garage.w >= 4.8 && plan.garage.d >= 5.4 ? "ok" : "warn",
  });

  checks.push({
    id: "chambres",
    label: "Chambres",
    detail: smallest
      ? `${bedrooms.length} chambre${bedrooms.length > 1 ? "s" : ""} à l'étage, la plus petite fait ${(smallest.w * smallest.d).toFixed(1)} m².`
      : "Aucune chambre.",
    status: smallest && smallest.w * smallest.d >= 9 ? "ok" : "warn",
  });

  checks.push({
    id: "suite",
    label: "Suite parentale",
    detail:
      suite && suiteBath
        ? `Chambre de ${(suite.w * suite.d).toFixed(1)} m², salle de bain et dressing attenants, balcon sur le garage.`
        : "Suite parentale incomplète.",
    status: suite && suiteBath ? "ok" : "warn",
  });

  checks.push({
    id: "terrasses",
    label: "Terrasses",
    detail: plan.upperTerrace
      ? `Terrasse couverte de ${(plan.coveredTerrace ? plan.coveredTerrace.w * plan.coveredTerrace.d : 0).toFixed(1)} m² au sud, terrasse plein ciel de ${(plan.upperTerrace.w * plan.upperTerrace.d).toFixed(1)} m² à l'étage.`
      : "Terrasse d'étage désactivée : le volume reste plus compact.",
    status: "ok",
  });

  checks.push({
    id: "orientation",
    label: "Orientation",
    detail:
      "Séjour et terrasse au sud, cuisine au nord, chambres à l'est et à l'ouest : lumière maîtrisée toute la journée.",
    status: "ok",
  });

  if (kitchen) {
    checks.push({
      id: "cuisine",
      label: "Cuisine ouverte",
      detail: `${(kitchen.w * kitchen.d).toFixed(1)} m² avec îlot, prolongée par la salle à manger et ouverte sur le séjour.`,
      status: kitchen.w * kitchen.d >= 22 ? "ok" : "warn",
    });
  }

  return checks;
}

export function planMetrics(spec: HouseSpec, plan: Plan) {
  return {
    surface: plan.surface,
    footprint: plan.footprint,
    height: plan.height,
    levels: plan.levels,
    floorSurfaces: plan.floorSurfaces,
    covered: plan.coveredTerrace
      ? Math.round(plan.coveredTerrace.w * plan.coveredTerrace.d * 10) / 10
      : 0,
    terrace: plan.upperTerrace
      ? Math.round(plan.upperTerrace.w * plan.upperTerrace.d * 10) / 10
      : 0,
    rise: 0,
    wallHeight: WALL_HEIGHT,
  };
}
