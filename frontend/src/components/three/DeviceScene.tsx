import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DeviceStage } from './stage';
import { supportsWebGL } from './webgl';

export { supportsWebGL };

export type DeviceSceneProps = {
  /** Phone screenshots (9:16), at least one. The phones step through them with a crossfade. */
  phoneScreens: string[];
  /** Laptop screenshots (16:10, e.g. 1280×800), at least one. Cropped to fill, top-aligned. */
  laptopScreens: string[];
  /** Sizes and places the host box. The canvas fills it. */
  className?: string;
  /**
   * Freezes the idle float, pointer tilt and screen stepping (WCAG 2.2.2 pause control).
   * One frame is drawn, then nothing renders until it is false again.
   */
  paused?: boolean;
  /** Called once the first frame with textures has rendered, and again after a lost GPU context returns. */
  onReady?: () => void;
  /** Called when the GPU drops the WebGL context; show a fallback until `onReady` fires again. */
  onLost?: () => void;
};

// Decorative layer: never takes clicks. Strict containment keeps the box's size from
// depending on the canvas inside it, so the canvas can never feed back into its size.
const HOST_STYLE: CSSProperties = { pointerEvents: 'none', contain: 'strict' };
const SEPARATOR = '\n';

/**
 * A transparent WebGL "product render": a laptop and two phones showing real
 * screenshots, lit like a studio shot, floating over soft contact shadows.
 * Renders nothing when WebGL 2 is unavailable. Load it with React.lazy: three.js is large.
 */
export default function DeviceScene({
  phoneScreens,
  laptopScreens,
  className,
  paused = false,
  onReady,
  onLost,
}: DeviceSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<DeviceStage | null>(null);
  const [supported] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  const onReadyRef = useRef(onReady);
  const onLostRef = useRef(onLost);
  const pausedRef = useRef(paused);
  const readyCalled = useRef(false);

  useEffect(() => {
    onReadyRef.current = onReady;
    onLostRef.current = onLost;
  }, [onReady, onLost]);

  // Rebuild only when the screenshot lists change, not on every new array identity.
  const phoneKey = phoneScreens.join(SEPARATOR);
  const laptopKey = laptopScreens.join(SEPARATOR);

  useEffect(() => {
    const host = hostRef.current;
    if (!supported || failed || !host) return undefined;

    const split = (key: string) => key.split(SEPARATOR).filter((url) => url.length > 0);
    let stage: DeviceStage;
    try {
      stage = new DeviceStage(host, {
        phoneScreens: split(phoneKey),
        laptopScreens: split(laptopKey),
        paused: pausedRef.current,
        onReady: () => {
          if (readyCalled.current) return;
          readyCalled.current = true;
          onReadyRef.current?.();
        },
        onLost: () => {
          readyCalled.current = false;
          onLostRef.current?.();
        },
      });
    } catch (error: unknown) {
      if (import.meta.env.DEV) console.warn('DeviceScene could not start', error);
      setFailed(true);
      return undefined;
    }
    stageRef.current = stage;
    return () => {
      stageRef.current = null;
      stage.dispose();
    };
  }, [supported, failed, phoneKey, laptopKey]);

  useEffect(() => {
    pausedRef.current = paused;
    stageRef.current?.setPaused(paused);
  }, [paused]);

  if (!supported || failed) return null;
  return <div ref={hostRef} className={className} style={HOST_STYLE} aria-hidden="true" />;
}
