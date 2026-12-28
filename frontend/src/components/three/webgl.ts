let cached: boolean | null = null;

/**
 * True when the browser can give us a hardware-accelerated WebGL 2 context.
 *
 * three r163+ renders with WebGL 2 only, so WebGL 1 counts as unsupported. Software
 * fallbacks (SwiftShader, WARP) are reported as unsupported on purpose through
 * `failIfMajorPerformanceCaveat`: a decorative scene is not worth a stuttering page.
 * The probe context is released straight away so it does not count against the
 * browser's live-context limit.
 */
export function supportsWebGL(): boolean {
  if (cached !== null) return cached;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  let ok = false;
  try {
    if (typeof window.WebGL2RenderingContext !== 'undefined') {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
      if (gl) {
        ok = true;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    }
  } catch {
    ok = false;
  }

  cached = ok;
  return ok;
}
