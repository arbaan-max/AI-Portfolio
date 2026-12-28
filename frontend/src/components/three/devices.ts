import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { roundedSlabGeometry } from './geometry';
import type { DeckRect, DeckSpec } from './textures';

/*
 * Procedural device models, built like the real things: machined aluminium slabs with
 * rounded edges, individual keycaps, a glass trackpad, glass fronts over the displays
 * and titanium phone frames with antenna bands. Units are arbitrary but consistent: the
 * laptop is 3 wide. Every geometry, material and texture created here goes into the
 * ResourceBin so the stage can free it in one call.
 */

export interface Disposable {
  dispose(): void;
}

export class ResourceBin {
  private readonly items = new Set<Disposable>();

  add<T extends Disposable>(item: T): T {
    this.items.add(item);
    return item;
  }

  /** Stops tracking an item without disposing it (its GPU copy died with a lost context). */
  forget(item: Disposable): void {
    this.items.delete(item);
  }

  disposeAll(): void {
    for (const item of this.items) item.dispose();
    this.items.clear();
  }
}

export type DeviceMaterials = {
  /** Bead-blasted anodised aluminium for the laptop shell. */
  aluminium: Material;
  /** The same aluminium with the deck's occlusion and roughness maps. */
  deck: Material;
  /** Black anodised keyboard well. */
  well: Material;
  keycap: Material;
  hinge: Material;
  /** Glossy black cover glass: bezels and the dynamic island. */
  glass: Material;
  /** Clear glass over each display: reflections only, added on top of the picture. */
  screenGlass: Material;
  lens: Material;
};

/** Shared inputs for building devices. */
export type Kit = {
  bin: ResourceBin;
  materials: DeviceMaterials;
  /** Shown on every screen until its screenshot has loaded. */
  placeholder: Texture;
};

/** One display: an opaque picture plane, a plane above it for crossfades, and glass on top. */
export type ScreenSurface = {
  group: Group;
  base: Mesh<BufferGeometry, MeshBasicMaterial>;
  fade: Mesh<BufferGeometry, MeshBasicMaterial>;
  /** Width / height of the visible screen area. */
  aspect: number;
};

export type LaptopModel = {
  root: Group;
  /** Pivot on the hinge line. rotation.x = -(openAngle - 90°). */
  lid: Group;
  screen: ScreenSurface;
  /** Meshes whose bounds frame the camera. */
  solids: Mesh[];
};

export type PhoneModel = {
  root: Group;
  screen: ScreenSurface;
  solids: Mesh[];
};

export const LAPTOP = {
  width: 3,
  depth: 2.06,
  baseHeight: 0.056,
  baseTopRadius: 0.012,
  baseBottomRadius: 0.024,
  lidHeight: 1.98,
  lidThickness: 0.034,
  lidEdgeRadius: 0.011,
  radius: 0.13,
  screenWidth: 2.84,
  screenHeight: 1.775, // 16:10, the shape of a 1280×800 capture
  screenTop: 0.07, // bezel above the screen
} as const;

const PHONE_BASE = {
  width: 0.8,
  thickness: 0.082,
  radius: 0.118,
  frontRadius: 0.012, // rounding where the frame meets the cover glass
  backRadius: 0.014,
  bezel: 0.03, // black border between the edge of the glass and the screen
} as const;

/** Screenshots are 9:16; the screen matches so nothing is cropped. */
export const PHONE_SCREEN_ASPECT = 9 / 16;
const PHONE_SCREEN_WIDTH = PHONE_BASE.width - PHONE_BASE.bezel * 2;
const PHONE_SCREEN_HEIGHT = PHONE_SCREEN_WIDTH / PHONE_SCREEN_ASPECT;

export const PHONE = {
  ...PHONE_BASE,
  height: PHONE_SCREEN_HEIGHT + PHONE_BASE.bezel * 2,
  screenWidth: PHONE_SCREEN_WIDTH,
  screenHeight: PHONE_SCREEN_HEIGHT,
} as const;

/* ── Deck layout (laptop base, top view; -z is the hinge side) ─────────────── */

const DECK_INSET = LAPTOP.baseTopRadius;
const WELL: DeckRect = { x: 0, z: -0.43, w: 2.62, d: 1.0, r: 0.035 };
const TRACKPAD: DeckRect = { x: 0, z: 0.52, w: 1.3, d: 0.74, r: 0.05 };

export const DECK_SPEC: DeckSpec = {
  width: LAPTOP.width - DECK_INSET * 2,
  depth: LAPTOP.depth - DECK_INSET * 2,
  trackpad: TRACKPAD,
  grilles: [
    { x: -1.4, z: -0.45, w: 0.1, d: 0.88, r: 0 },
    { x: 1.4, z: -0.45, w: 0.1, d: 0.88, r: 0 },
  ],
  hingeShadow: 0.09,
  roughness: 0.38,
  trackpadRoughness: 0.31,
};

type Key = { x: number; z: number; w: number; d: number };

/** Six rows of keys, each fifteen key-units wide, laid out inside the well. */
function keyLayout(): Key[] {
  const margin = 0.03;
  const gap = 0.022;
  const unit = (WELL.w - margin * 2) / 15;
  const rows: { keys: number[]; height: number }[] = [
    { keys: [1.5, ...Array<number>(12).fill(1), 1.5], height: 0.62 },
    { keys: [...Array<number>(13).fill(1), 2], height: 1 },
    { keys: [1.5, ...Array<number>(12).fill(1), 1.5], height: 1 },
    { keys: [1.8, ...Array<number>(11).fill(1), 2.2], height: 1 },
    { keys: [2.35, ...Array<number>(10).fill(1), 2.65], height: 1 },
    { keys: [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, 1, 1], height: 1 },
  ];
  const rowUnit = (WELL.d - margin * 2) / rows.reduce((sum, row) => sum + row.height, 0);
  const keys: Key[] = [];
  let z = WELL.z - WELL.d / 2 + margin;
  rows.forEach((row, rowIndex) => {
    const rowDepth = row.height * rowUnit;
    let x = WELL.x - WELL.w / 2 + margin;
    row.keys.forEach((size, keyIndex) => {
      const w = size * unit - gap;
      const d = rowDepth - gap;
      const cx = x + (size * unit) / 2;
      const last = rowIndex === rows.length - 1;
      if (last && keyIndex === row.keys.length - 2) {
        // Up and down arrows share one slot.
        const half = (d - gap / 2) / 2;
        keys.push({ x: cx, z: z + gap / 2 + half / 2, w, d: half });
        keys.push({ x: cx, z: z + gap / 2 + half + gap / 2 + half / 2, w, d: half });
      } else if (last && keyIndex >= row.keys.length - 3) {
        const half = (d - gap / 2) / 2;
        keys.push({ x: cx, z: z + gap / 2 + half + gap / 2 + half / 2, w, d: half });
      } else {
        keys.push({ x: cx, z: z + rowDepth / 2, w, d });
      }
      x += size * unit;
    });
    z += rowDepth;
  });
  return keys;
}

/* ── Geometry helpers ──────────────────────────────────────────────────────── */

export function roundedRectShape(width: number, height: number, radius: number): Shape {
  const r = Math.max(0.001, Math.min(radius, width / 2, height / 2));
  const x = -width / 2;
  const y = -height / 2;
  const shape = new Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - r);
  shape.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + height);
  shape.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** A flat rounded rectangle in the XY plane, facing +Z, with UVs spanning 0..1. */
export function roundedPanelGeometry(
  width: number,
  height: number,
  radius: number,
  segments = 12,
): ShapeGeometry {
  const geometry = new ShapeGeometry(roundedRectShape(width, height, radius), segments);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i += 1) {
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  }
  uv.needsUpdate = true;
  return geometry;
}

function createScreen(kit: Kit, geometry: BufferGeometry, aspect: number): ScreenSurface {
  const { bin } = kit;
  const base = new Mesh(
    geometry,
    bin.add(new MeshBasicMaterial({ map: kit.placeholder, toneMapped: false })),
  );

  const fade = new Mesh(
    geometry,
    bin.add(
      new MeshBasicMaterial({
        map: kit.placeholder,
        toneMapped: false,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    ),
  );
  fade.position.z = 0.0004;
  fade.renderOrder = 2;
  fade.visible = false;

  // The cover glass: only its reflections are added over the picture.
  const glass = new Mesh(geometry, kit.materials.screenGlass);
  glass.position.z = 0.0009;
  glass.renderOrder = 3;

  const group = new Group();
  group.add(base, fade, glass);
  return { group, base, fade, aspect };
}

/* ── Laptop ────────────────────────────────────────────────────────────────── */

export function createLaptop(kit: Kit): LaptopModel {
  const { bin, materials } = kit;
  const L = LAPTOP;
  const root = new Group();

  // Base: a machined slab, bottom on y = 0, softer rounding underneath.
  const baseGeometry = bin.add(
    roundedSlabGeometry({
      width: L.width,
      depth: L.depth,
      thickness: L.baseHeight,
      cornerRadius: L.radius,
      topRadius: L.baseTopRadius,
      bottomRadius: L.baseBottomRadius,
      cornerSegments: 14,
      edgeSegments: 6,
    }),
  );
  baseGeometry.translate(0, L.baseHeight / 2, 0);
  const base = new Mesh(baseGeometry, materials.aluminium);
  root.add(base);

  // The deck: the flat top of the base, with speaker grilles, trackpad and hinge shade baked in.
  const deckY = L.baseHeight + 0.0003;
  const deckGeometry = bin.add(
    roundedPanelGeometry(DECK_SPEC.width, DECK_SPEC.depth, L.radius - DECK_INSET, 14),
  );
  deckGeometry.rotateX(-Math.PI / 2);
  const deck = new Mesh(deckGeometry, materials.deck);
  deck.position.y = deckY;
  root.add(deck);

  const wellGeometry = bin.add(roundedPanelGeometry(WELL.w, WELL.d, WELL.r, 6));
  wellGeometry.rotateX(-Math.PI / 2);
  const well = new Mesh(wellGeometry, materials.well);
  well.position.set(WELL.x, deckY + 0.0004, WELL.z);
  root.add(well);

  // Keycaps: one instanced mesh, each cap a softly rounded slab.
  const keys = keyLayout();
  const capHeight = 0.0075;
  const capGeometry = bin.add(
    roundedSlabGeometry({
      width: 1,
      depth: 1,
      thickness: 1,
      cornerRadius: 0.16,
      topRadius: 0.14,
      bottomRadius: 0.02,
      cornerSegments: 4,
      edgeSegments: 3,
    }),
  );
  const caps = new InstancedMesh(capGeometry, materials.keycap, keys.length);
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const scale = new Vector3();
  const position = new Vector3();
  keys.forEach((key, i) => {
    position.set(key.x, deckY + 0.0008 + capHeight / 2, key.z);
    scale.set(key.w, capHeight, key.d);
    caps.setMatrixAt(i, matrix.compose(position, rotation, scale));
  });
  caps.instanceMatrix.needsUpdate = true;
  caps.computeBoundingSphere();
  root.add(caps);

  const hingeGeometry = bin.add(new CylinderGeometry(0.031, 0.031, L.width - 0.62, 28));
  hingeGeometry.rotateZ(Math.PI / 2);
  const hinge = new Mesh(hingeGeometry, materials.hinge);
  hinge.position.set(0, L.baseHeight + 0.012, -L.depth / 2 + 0.05);
  root.add(hinge);

  // Lid: pivots on the hinge line. In lid space the screen faces +Z, the bottom edge
  // sits on y = 0 and the back face on z = -thickness.
  const lid = new Group();
  lid.position.set(0, L.baseHeight + 0.004, -L.depth / 2 + L.lidThickness + 0.012);
  root.add(lid);

  const lidGeometry = bin.add(
    roundedSlabGeometry({
      width: L.width,
      depth: L.lidHeight,
      thickness: L.lidThickness,
      cornerRadius: L.radius,
      topRadius: L.lidEdgeRadius,
      bottomRadius: L.lidEdgeRadius,
      cornerSegments: 14,
      edgeSegments: 5,
    }),
  );
  // Slab space: +Y is the screen side. Turn it upright, screen toward +Z.
  lidGeometry.rotateX(Math.PI / 2);
  lidGeometry.translate(0, L.lidHeight / 2, -L.lidThickness / 2);
  const shell = new Mesh(lidGeometry, materials.aluminium);
  lid.add(shell);

  const bezelGeometry = bin.add(
    roundedPanelGeometry(
      L.width - L.lidEdgeRadius * 2,
      L.lidHeight - L.lidEdgeRadius * 2,
      L.radius - L.lidEdgeRadius,
      14,
    ),
  );
  const bezel = new Mesh(bezelGeometry, materials.glass);
  bezel.position.set(0, L.lidHeight / 2, 0.0004);
  lid.add(bezel);

  const screenGeometry = bin.add(new PlaneGeometry(L.screenWidth, L.screenHeight));
  const screen = createScreen(kit, screenGeometry, L.screenWidth / L.screenHeight);
  screen.group.position.set(0, L.lidHeight - L.screenTop - L.screenHeight / 2, 0.0008);
  lid.add(screen.group);

  const lensGeometry = bin.add(new CircleGeometry(0.0085, 20));
  const lens = new Mesh(lensGeometry, materials.lens);
  lens.position.set(0, L.lidHeight - L.screenTop / 2, 0.0009);
  lid.add(lens);

  return { root, lid, screen, solids: [base, shell] };
}

/* ── Phone ─────────────────────────────────────────────────────────────────── */

/**
 * Where the antenna bands sit, as fractions of the frame's perimeter. The frame's u
 * coordinate starts on the right side just above the bottom corner and runs along the
 * bottom edge, up the left side, across the top and down the right side.
 */
function antennaBands(): number[] {
  const { width: w, height: h, radius: r } = PHONE;
  const arc = (Math.PI * r) / 2;
  const across = w - 2 * r;
  const along = h - 2 * r;
  const perimeter = 2 * across + 2 * along + 4 * arc;
  const bottomStart = arc;
  const leftStart = bottomStart + across + arc;
  const topStart = leftStart + along + arc;
  const rightStart = topStart + across + arc;
  const inset = 0.09;
  return [
    bottomStart + across * 0.22,
    bottomStart + across * 0.78,
    leftStart + inset,
    leftStart + along - inset,
    topStart + across * 0.5,
    rightStart + inset,
    rightStart + along - inset,
  ].map((s) => s / perimeter);
}

export const PHONE_ANTENNA_BANDS = antennaBands();
/** Band width as a fraction of the perimeter (about 1.2% of the phone's width). */
export const PHONE_ANTENNA_WIDTH = 0.0024;

/**
 * A slim phone, centred on its own origin, screen facing +Z: a titanium frame with flat
 * sides and rounded edges, a glass front, a dynamic island and side buttons.
 */
export function createPhone(kit: Kit, frame: Material, buttons: Material): PhoneModel {
  const { bin, materials } = kit;
  const P = PHONE;
  const root = new Group();
  root.rotation.order = 'YXZ'; // yaw, then lean, then roll

  const bodyGeometry = bin.add(
    roundedSlabGeometry({
      width: P.width,
      depth: P.height,
      thickness: P.thickness,
      cornerRadius: P.radius,
      topRadius: P.frontRadius,
      bottomRadius: P.backRadius,
      cornerSegments: 16,
      edgeSegments: 6,
    }),
  );
  bodyGeometry.rotateX(Math.PI / 2); // slab +Y (the front) now faces +Z
  const body = new Mesh(bodyGeometry, frame);
  root.add(body);

  const front = P.thickness / 2;
  const glassGeometry = bin.add(
    roundedPanelGeometry(
      P.width - P.frontRadius * 2,
      P.height - P.frontRadius * 2,
      P.radius - P.frontRadius,
      16,
    ),
  );
  const glass = new Mesh(glassGeometry, materials.glass);
  glass.position.z = front + 0.0003;
  root.add(glass);

  const screenGeometry = bin.add(
    roundedPanelGeometry(P.screenWidth, P.screenHeight, P.radius - P.bezel, 16),
  );
  const screen = createScreen(kit, screenGeometry, PHONE_SCREEN_ASPECT);
  screen.group.position.z = front + 0.0007;
  root.add(screen.group);

  const islandGeometry = bin.add(roundedPanelGeometry(0.17, 0.05, 0.025));
  const island = new Mesh(islandGeometry, materials.glass);
  island.position.set(0, P.screenHeight / 2 - 0.05, front + 0.0022);
  root.add(island);

  // Side buttons, merged into one mesh.
  const edge = P.width / 2 + 0.0035;
  const parts: [number, number, number, number][] = [
    // x, y, length, thickness (along Z)
    [-edge, 0.38, 0.07, 0.03], // action button
    [-edge, 0.25, 0.12, 0.03], // volume up
    [-edge, 0.1, 0.12, 0.03], // volume down
    [edge, 0.2, 0.2, 0.032], // side button
  ];
  const pieces = parts.map(([x, y, length, depth]) =>
    new RoundedBoxGeometry(0.012, length, depth, 2, 0.005).translate(x, y, 0),
  );
  const buttonGeometry = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  if (buttonGeometry) {
    bin.add(buttonGeometry);
    root.add(new Mesh(buttonGeometry, buttons));
  }

  return { root, screen, solids: [body] };
}
