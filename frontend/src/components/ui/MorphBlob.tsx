import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/** Closed, smooth blob through points at the given radii (equal angles), as one cubic-Bezier path. */
export function blobPath(radii: number[], size = 200): string {
  const centre = size / 2;
  const points = radii.map((r, i) => {
    const angle = (i / radii.length) * Math.PI * 2 - Math.PI / 2;
    return [centre + Math.cos(angle) * r * centre, centre + Math.sin(angle) * r * centre];
  });
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  // Catmull-Rom through every point, converted to cubic Beziers. Every shape has the same commands,
  // so framer-motion can interpolate between any two of them.
  let d = `M ${at(0)[0].toFixed(2)} ${at(0)[1].toFixed(2)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

/** A soft pebble, a rounded square and a petal: shapes with the same structure. */
export const BLOB_SHAPES = [
  blobPath([0.92, 0.78, 0.95, 0.74, 0.9, 0.8, 0.96, 0.76]),
  blobPath([0.97, 0.97, 0.97, 0.97, 0.97, 0.97, 0.97, 0.97].map((r, i) => (i % 2 ? r : r * 0.82))),
  blobPath([0.82, 0.95, 0.7, 0.98, 0.78, 0.92, 0.72, 0.99]),
  blobPath([0.95, 0.72, 0.88, 0.95, 0.7, 0.9, 0.98, 0.74]),
];

type MorphBlobProps = {
  className?: string;
  color: string;
  /** Seconds for a full cycle through every shape; the entrance plays one step of it. */
  period?: number;
  /** Optional 0–1 scroll progress that also bends the shape. */
  progress?: MotionValue<number>;
  shapes?: string[];
};

/** A colour-block shape that morphs between blob forms as the page scrolls. Decorative. */
export function MorphBlob({ className = '', color, period = 18, progress, shapes = BLOB_SHAPES }: MorphBlobProps) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { margin: '200px' });
  const clock = useMotionValue(0);
  const fallback = useMotionValue(0);
  const scroll = progress ?? fallback;
  const count = shapes.length;

  // One morph step when the shape first comes into view (under 5 s, so it never needs a pause
  // control); after that the shape only changes with the visitor's own scrolling.
  const played = useRef(false);
  useEffect(() => {
    if (reduced || !inView || played.current) {
      return;
    }
    played.current = true;
    const start = clock.get();
    const controls = animate(clock, start + 1, { duration: Math.min(period / count, 4.5), ease: 'easeInOut' });
    return () => controls.stop();
  }, [clock, period, reduced, inView, count]);

  // Clock and scroll both move through the loop of shapes; the first shape is repeated to close the loop.
  const loop = [...shapes, shapes[0]];
  const stops = loop.map((_, i) => i);
  const position = useTransform<number, number>([clock, scroll], ([t, s]) => {
    const raw = t + (reduced ? 0 : s * 1.5);
    return ((raw % count) + count) % count;
  });
  const d = useTransform(position, stops, loop);
  // Rotate out and back within one loop so the wrap from the last shape to the first never snaps.
  const rotate = useTransform(position, [0, count / 2, count], [0, 20, 0]);

  return (
    <motion.svg ref={ref} aria-hidden="true" viewBox="0 0 200 200" className={className} style={{ rotate }}>
      <motion.path d={d} fill={color} />
    </motion.svg>
  );
}
