import { motion, useReducedMotion } from 'framer-motion';
import { ease } from '../../lib/motion';

type CareerTrackProps = {
  /** Where I come from, for example "Senior software engineer". */
  from: string;
  /** Where I am heading, for example "Forward deployed engineer". */
  to: string;
  /** Plays the line once the intro has finished. */
  start: boolean;
  /** How far along the road the "you are here" dot stops, from 0 to 1. */
  progress?: number;
  /** A short line under the journey, saying what the new role means. */
  note?: string;
  className?: string;
};

/**
 * "Was, becoming": a line draws from the old title towards the new one and stops where I am now,
 * with a dot that pulses a few times. Plays once; reduced motion shows the finished state.
 */
export function CareerTrack({ from, to, start, progress = 0.72, note, className = '' }: CareerTrackProps) {
  const reduced = Boolean(useReducedMotion());
  const done = start || reduced;
  const at = `${(progress * 100).toFixed(0)}%`;

  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>
      <span className="label text-muted">{from}</span>
      <span className="sr-only">, now becoming a</span>
      <span aria-hidden="true" className="relative inline-flex h-3 w-16 shrink-0 items-center text-ink sm:w-24">
        <svg viewBox="0 0 96 12" preserveAspectRatio="none" className="h-3 w-full overflow-visible">
          {/* The whole road, dashed; the part already travelled draws over it. */}
          <line x1="3" y1="6" x2="93" y2="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2" strokeDasharray="2 4" />
          <motion.line
            x1="3"
            y1="6"
            x2="93"
            y2="6"
            stroke="rgb(var(--c-tile-saffron))"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? progress : 0 }}
            animate={{ pathLength: done ? progress : 0 }}
            transition={{ duration: reduced ? 0 : 1.6, ease: ease.soft, delay: 0.35 }}
          />
          <circle cx="3" cy="6" r="3" fill="currentColor" />
          <circle cx="93" cy="6" r="3" fill="rgb(var(--c-bg))" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <motion.span
          className="absolute top-1/2 -ml-[5px] -mt-[5px] h-2.5 w-2.5"
          initial={{ left: reduced ? at : '3%' }}
          animate={{ left: done ? at : '3%' }}
          transition={{ duration: reduced ? 0 : 1.6, ease: ease.soft, delay: 0.35 }}
        >
          <span className="absolute inset-0 animate-[ping_1.6s_cubic-bezier(0,0,0.2,1)_3] rounded-full bg-tile-saffron opacity-70 motion-reduce:hidden" />
          <span className="relative block h-2.5 w-2.5 rounded-full bg-tile-saffron ring-2 ring-paper" />
        </motion.span>
      </span>
      <span className="label text-ink">{to}</span>
      <span className="sr-only">, in progress</span>
      <span
        aria-hidden="true"
        className="rounded-full bg-ink px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-tile-saffron"
      >
        In progress
      </span>
      {note && <span className="basis-full text-[0.85rem] leading-snug text-muted">{note}</span>}
    </p>
  );
}
