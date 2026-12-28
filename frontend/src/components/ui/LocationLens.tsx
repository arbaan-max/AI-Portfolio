import { useId } from 'react';
import { motion } from 'framer-motion';
import { LENS_SIZE, type LensShape } from '../../data/placeDots';
import { ease } from '../../lib/motion';

const C = LENS_SIZE / 2;

/**
 * Seconds from `play`: the outline draws, then the dots ripple out from the pin, a ring of
 * light on the wave front. Both finish within 1.5s.
 */
const OUTLINE = { delay: 0.05, duration: 1.2 };
const RIPPLE = { delay: 0.15, duration: 1.25 };
const RINGS = [0.2, 0.5, 0.8];
/** Travels at a steady pace and settles, so the reveal reads as a wave rather than a flash. */
export const WAVE: [number, number, number, number] = [0.32, 0.12, 0.32, 1];

type LocationLensProps = {
  shape: LensShape;
  /** Starts the entrance. */
  play: boolean;
  /** Seconds to wait once `play` turns on. */
  delay?: number;
  /** Show the finished state with no entrance (reduced motion). */
  still?: boolean;
  /** CSS colour for the dots, outline and ring. */
  tint: string;
  className?: string;
};

/**
 * One place drawn large inside a round lens: its dotted shape, outline and pin. Decorative;
 * the place itself is named in the text beside it.
 */
export function LocationLens({ shape, play, delay = 0, still = false, tint, className = '' }: LocationLensProps) {
  const id = useId().replace(/:/g, '');
  const [px, py] = shape.pin;
  // The reveal disc is solid to 84% of its radius, so at full size it must reach the far edge / 0.84.
  const reach = (Math.hypot(px - C, py - C) + C) / 0.84;
  const on = still || play;
  const at = (seconds: number) => (still ? 0 : delay + seconds);
  const grow = { duration: RIPPLE.duration, ease: WAVE, delay: at(RIPPLE.delay) };

  return (
    <svg viewBox={`0 0 ${LENS_SIZE} ${LENS_SIZE}`} aria-hidden="true" className={`block overflow-visible ${className}`}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle cx={C} cy={C} r={C} />
        </clipPath>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" style={{ stopColor: tint, stopOpacity: 0.32 }} />
          <stop offset="1" style={{ stopColor: tint, stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-reveal-fill`}>
          <stop offset="0.84" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-crest-fill`}>
          <stop offset="0.78" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.87" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.95" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {!still && (
          <>
            <mask id={`${id}-in`} maskUnits="userSpaceOnUse" x="0" y="0" width={LENS_SIZE} height={LENS_SIZE}>
              <motion.circle
                cx={px}
                cy={py}
                r={reach}
                fill={`url(#${id}-reveal-fill)`}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                initial={false}
                animate={{ scale: on ? 1 : 0 }}
                transition={grow}
              />
            </mask>
            <mask id={`${id}-crest`} maskUnits="userSpaceOnUse" x="0" y="0" width={LENS_SIZE} height={LENS_SIZE}>
              <motion.circle
                cx={px}
                cy={py}
                r={reach}
                fill={`url(#${id}-crest-fill)`}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                initial={false}
                animate={{ scale: on ? 1 : 0 }}
                transition={grow}
              />
            </mask>
          </>
        )}
      </defs>

      {/* The glass, a shade darker than the section. */}
      <circle cx={C} cy={C} r={C} style={{ fill: 'color-mix(in oklch, rgb(var(--c-fg)) 82%, black)' }} />

      <g clipPath={`url(#${id}-clip)`}>
        <motion.circle
          cx={px}
          cy={py}
          r={C * 0.95}
          fill={`url(#${id}-glow)`}
          initial={false}
          animate={{ opacity: on ? 1 : 0 }}
          transition={{ duration: 1.2, ease: ease.soft, delay: at(0.1) }}
        />
        <motion.path
          d={shape.outline}
          style={{ fill: tint }}
          initial={false}
          animate={{ fillOpacity: on ? 0.1 : 0 }}
          transition={{ duration: 1, ease: ease.soft, delay: at(RIPPLE.delay) }}
        />
        <g mask={still ? undefined : `url(#${id}-in)`}>
          <path
            d={shape.dots}
            fill="none"
            strokeLinecap="round"
            style={{ stroke: tint, strokeWidth: shape.gap * 0.5 }}
          />
        </g>
        {!still && (
          <motion.g
            mask={`url(#${id}-crest)`}
            initial={false}
            animate={{ opacity: on ? [1, 1, 0] : 0 }}
            transition={{ duration: RIPPLE.duration + 0.3, times: [0, 0.75, 1], delay: at(RIPPLE.delay) }}
          >
            <path
              d={shape.dots}
              fill="none"
              strokeLinecap="round"
              className="stroke-surface"
              style={{ strokeWidth: shape.gap * 0.62 }}
            />
          </motion.g>
        )}
        <motion.path
          d={shape.outline}
          fill="none"
          vectorEffect="non-scaling-stroke"
          style={{ stroke: tint, strokeWidth: 1, strokeOpacity: 0.6, strokeLinejoin: 'round' }}
          initial={false}
          animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
          transition={{
            pathLength: { duration: OUTLINE.duration, ease: ease.inOut, delay: at(OUTLINE.delay) },
            opacity: { duration: 0.2, delay: at(OUTLINE.delay) },
          }}
        />
      </g>

      {/* Rim: a hairline and an inner ring of fine dots. */}
      <circle
        cx={C}
        cy={C}
        r={C - 0.5}
        fill="none"
        vectorEffect="non-scaling-stroke"
        style={{ stroke: tint, strokeOpacity: 0.55, strokeWidth: 1.25 }}
      />
      <circle
        cx={C}
        cy={C}
        r={C - 7}
        fill="none"
        strokeLinecap="round"
        strokeDasharray="0 6.1"
        style={{ stroke: tint, strokeOpacity: 0.4, strokeWidth: 1.7 }}
      />

      {/* The pin, with a few rings when it lands. */}
      {!still &&
        RINGS.map((wait) => (
          <motion.circle
            key={wait}
            cx={px}
            cy={py}
            r={6}
            fill="none"
            style={{ stroke: tint, strokeWidth: 1.6, transformBox: 'fill-box', transformOrigin: 'center' }}
            initial={false}
            animate={on ? { scale: [1, 4.2], opacity: [0.8, 0] } : { scale: 1, opacity: 0 }}
            transition={{ duration: 1.3, ease: 'easeOut', delay: at(wait) }}
          />
        ))}
      <circle cx={px} cy={py} r={6.5} className="fill-ink" />
      <circle cx={px} cy={py} r={4.6} className="fill-surface" />
    </svg>
  );
}
