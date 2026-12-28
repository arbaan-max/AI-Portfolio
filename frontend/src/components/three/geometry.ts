import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three';

/*
 * A machined slab: a rounded rectangle seen from above, with rounded top and bottom
 * edges and flat sides. Every normal is analytic, so highlights run cleanly along the
 * edges and the flat faces stay perfectly flat (no faceting, no shading creep). This is
 * the base, lid and phone body. Side UVs run around the outline (u) and up the profile
 * (v), which gives brushed-metal anisotropy its direction.
 */

export type RoundedSlabOptions = {
  /** Size along X. */
  width: number;
  /** Size along Z (the outline's second axis). */
  depth: number;
  /** Size along Y. */
  thickness: number;
  /** Corner radius of the outline seen from above. */
  cornerRadius: number;
  /** Rounding of the top (+Y) edge. */
  topRadius: number;
  /** Rounding of the bottom (−Y) edge. */
  bottomRadius: number;
  /** Segments per quarter corner. */
  cornerSegments?: number;
  /** Segments per edge rounding. */
  edgeSegments?: number;
};

type OutlinePoint = { x: number; z: number; nx: number; nz: number; s: number };
type ProfilePoint = { offset: number; y: number; cos: number; sin: number; v: number };

function outline(hx: number, hz: number, r: number, segments: number): OutlinePoint[] {
  const corners = [
    { cx: hx - r, cz: hz - r, start: 0 },
    { cx: -(hx - r), cz: hz - r, start: Math.PI / 2 },
    { cx: -(hx - r), cz: -(hz - r), start: Math.PI },
    { cx: hx - r, cz: -(hz - r), start: Math.PI * 1.5 },
  ];
  const points: OutlinePoint[] = [];
  for (const corner of corners) {
    for (let i = 0; i <= segments; i += 1) {
      const angle = corner.start + (i / segments) * (Math.PI / 2);
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      points.push({ x: corner.cx + nx * r, z: corner.cz + nz * r, nx, nz, s: 0 });
    }
  }
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    points[i].s = length;
  }
  // Close the loop with a copy of the first point so u runs 0 → 1 without a wrap seam.
  const first = points[0];
  const last = points[points.length - 1];
  length += Math.hypot(first.x - last.x, first.z - last.z);
  points.push({ ...first, s: length });
  return points;
}

function profile(thickness: number, top: number, bottom: number, segments: number): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const phi = -Math.PI / 2 + (i / segments) * (Math.PI / 2);
    points.push({
      offset: -bottom + bottom * Math.cos(phi),
      y: -thickness / 2 + bottom + bottom * Math.sin(phi),
      cos: Math.cos(phi),
      sin: Math.sin(phi),
      v: 0,
    });
  }
  for (let i = 0; i <= segments; i += 1) {
    const phi = (i / segments) * (Math.PI / 2);
    points.push({
      offset: -top + top * Math.cos(phi),
      y: thickness / 2 - top + top * Math.sin(phi),
      cos: Math.cos(phi),
      sin: Math.sin(phi),
      v: 0,
    });
  }
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i].offset - points[i - 1].offset, points[i].y - points[i - 1].y);
    points[i].v = length;
  }
  for (const point of points) point.v /= Math.max(length, 1e-6);
  return points;
}

export function roundedSlabGeometry(options: RoundedSlabOptions): BufferGeometry {
  const cornerSegments = options.cornerSegments ?? 12;
  const edgeSegments = options.edgeSegments ?? 6;
  const corner = Math.min(options.cornerRadius, options.width / 2, options.depth / 2);
  const limit = Math.min(corner * 0.95, options.thickness / 2);
  const top = Math.max(0.0005, Math.min(options.topRadius, limit));
  const bottom = Math.max(0.0005, Math.min(options.bottomRadius, limit, options.thickness - top));

  const ring = outline(options.width / 2, options.depth / 2, corner, cornerSegments);
  const rows = profile(options.thickness, top, bottom, edgeSegments);
  const perimeter = ring[ring.length - 1].s;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (const p of ring) {
    for (const q of rows) {
      positions.push(p.x + p.nx * q.offset, q.y, p.z + p.nz * q.offset);
      normals.push(p.nx * q.cos, q.sin, p.nz * q.cos);
      uvs.push(p.s / perimeter, q.v);
    }
  }

  const rowCount = rows.length;
  const index = (i: number, j: number) => i * rowCount + j;
  const sides: number[] = [];
  for (let i = 0; i < ring.length - 1; i += 1) {
    for (let j = 0; j < rowCount - 1; j += 1) {
      const a = index(i, j);
      const b = index(i + 1, j);
      const c = index(i + 1, j + 1);
      const d = index(i, j + 1);
      sides.push(a, b, d, b, c, d);
    }
  }

  // Caps reuse the outermost rows: their normals already point straight up or down.
  const contour = ring.slice(0, -1).map((p) => new Vector2(p.x, p.z));
  const triangles = ShapeUtils.triangulateShape(contour, []);
  const topCap: number[] = [];
  const bottomCap: number[] = [];
  for (const [a, b, c] of triangles) {
    topCap.push(index(a, rowCount - 1), index(b, rowCount - 1), index(c, rowCount - 1));
    bottomCap.push(index(a, 0), index(b, 0), index(c, 0));
  }

  // Wind every group so its faces point along its normals.
  const vertex = (i: number) => new Vector3(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
  const normal = (i: number) => new Vector3(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]);
  const facesOut = (list: number[], probe = 0) => {
    const a = vertex(list[probe]);
    const b = vertex(list[probe + 1]);
    const c = vertex(list[probe + 2]);
    const face = b.sub(a).cross(c.sub(a));
    return face.dot(normal(list[probe])) >= 0;
  };
  const flip = (list: number[]) => {
    for (let i = 0; i < list.length; i += 3) {
      const t = list[i + 1];
      list[i + 1] = list[i + 2];
      list[i + 2] = t;
    }
  };
  // Probe a quad on a straight stretch of the flat side band, where the normal is clean.
  const sideProbe = (cornerSegments * (rowCount - 1) + edgeSegments) * 6;
  if (!facesOut(sides, Math.min(sideProbe, sides.length - 3))) flip(sides);
  if (topCap.length && !facesOut(topCap)) flip(topCap);
  if (bottomCap.length && !facesOut(bottomCap)) flip(bottomCap);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex([...sides, ...topCap, ...bottomCap]);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
