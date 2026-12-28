/** A pre-softened colour pool: a radial gradient instead of a blurred box, so it costs no filter repaint. */
const pool = (token: string, alpha: number) =>
  `radial-gradient(closest-side, rgb(var(${token}) / ${alpha}), rgb(var(${token}) / ${alpha * 0.45}) 45%, transparent)`;

/** Soft watercolour wash behind a section. Static by design: no endless motion. Decorative only. */
export function Wash({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        className="absolute -left-[22%] -top-[18%] h-[100%] w-[74%]"
        style={{ background: pool('--c-wash-a', 0.95) }}
      />
      <div
        className="absolute -right-[20%] -top-[30%] h-[96%] w-[68%]"
        style={{ background: pool('--c-wash-c', 0.85) }}
      />
      <div
        className="absolute -bottom-[16%] left-[20%] h-[80%] w-[66%]"
        style={{ background: pool('--c-wash-b', 0.75) }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-paper" />
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-t from-transparent to-paper" />
    </div>
  );
}
