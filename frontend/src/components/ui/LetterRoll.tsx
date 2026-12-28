import { motion, useReducedMotion } from 'framer-motion';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type LetterRollProps = {
  word: string;
  /** Starts the roll; until then the first glyph of every strip shows. */
  start: boolean;
  className?: string;
  delay?: number;
  /** Glyphs each letter rolls through before it settles. */
  rolls?: number;
  /** Glow colour per letter when hovered, cycled if shorter than the word. */
  glows?: string[];
};

/**
 * Oversized word whose letters roll like a split-flap board and settle one after another.
 * Each letter lights up in its own colour on hover. Decorative: hidden from assistive tech.
 */
export function LetterRoll({ word, start, className = '', delay = 0, rolls = 7, glows = [] }: LetterRollProps) {
  const reduced = useReducedMotion();
  const letters = word.split('');

  return (
    <span aria-hidden="true" className={`flex select-none ${className}`}>
      {letters.map((target, i) => {
        // Deterministic filler glyphs, so server and client renders match and the roll looks random.
        const strip = Array.from({ length: rolls }, (_, k) => GLYPHS[(target.charCodeAt(0) * 7 + i * 13 + k * 11) % 26]);
        strip.push(target);
        const glow = glows.length ? glows[i % glows.length] : 'rgb(var(--c-accent))';
        return (
          <span
            key={`${target}-${i}`}
            className="roll-letter relative inline-block overflow-hidden"
            style={{ height: '0.84em', lineHeight: '0.84em', ['--glow' as string]: glow }}
          >
            {/* The settled letter sets the box width, so every letter keeps its natural spacing. */}
            <span className="invisible block">{target}</span>
            <motion.span
              className="absolute left-1/2 top-0 flex flex-col items-center"
              style={{ x: '-50%' }}
              initial={{ y: reduced ? `-${(strip.length - 1) * 0.84}em` : '0em' }}
              animate={start || reduced ? { y: `-${(strip.length - 1) * 0.84}em` } : undefined}
              transition={{ duration: reduced ? 0 : 1.15 + i * 0.12, ease: [0.76, 0, 0.18, 1], delay: delay + i * 0.07 }}
            >
              {strip.map((glyph, k) => (
                <span key={k} className="block" style={{ height: '0.84em' }}>
                  {glyph}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
