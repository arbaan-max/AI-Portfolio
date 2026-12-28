import { CanvasTexture, SRGBColorSpace } from 'three';

/*
 * Procedural textures drawn once on a 2D canvas: baked contact shadows, the deck's
 * occlusion and roughness, and the antenna bands on the phone frames. Nothing here is
 * fetched from the network.
 */

type Ctx = CanvasRenderingContext2D;

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('DeviceScene: a 2D canvas context is unavailable');
  return { canvas, ctx };
}

/** Colour textures are sRGB; data textures (occlusion, roughness) stay linear. */
function toTexture(canvas: HTMLCanvasElement, colour: boolean): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Adds a little noise to the alpha channel so wide, soft gradients do not band. */
function dither(ctx: Ctx, width: number, height: number, amount = 3): void {
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 0) continue;
    data[i] += (Math.random() - 0.5) * amount; // Uint8ClampedArray clamps and rounds
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * A round, gaussian-falloff blob. White with alpha, so the material colour tints it.
 * Used for the floating phones and the wide ambient shadow under the laptop.
 */
export function createSoftShadowTexture(size = 256): CanvasTexture {
  const { canvas, ctx } = createCanvas(size, size);
  const c = size / 2;
  const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
  const sigma = 0.36;
  for (let i = 0; i <= 10; i += 1) {
    const r = i / 10;
    const alpha = i === 10 ? 0 : Math.exp(-(r * r) / (2 * sigma * sigma));
    gradient.addColorStop(r, `rgba(255,255,255,${alpha.toFixed(4)})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  dither(ctx, size, size);
  return toTexture(canvas, true);
}

/**
 * A blurred rounded rectangle for the laptop: a dense core right under the footprint
 * (the contact) fading into a wider penumbra. The texture covers the footprint plus
 * `pad` world units on every side; map it on a plane of that size.
 */
export function createContactShadowTexture(
  width: number,
  depth: number,
  pad: number,
  radius: number,
): CanvasTexture {
  const ppu = 128; // canvas pixels per world unit
  const cw = Math.round((width + pad * 2) * ppu);
  const ch = Math.round((depth + pad * 2) * ppu);
  const { canvas, ctx } = createCanvas(cw, ch);

  // The shape is drawn off-canvas; only its blurred shadow lands inside. Canvas
  // shadowBlur works in every browser, unlike ctx.filter.
  const offset = cw + 2000;
  const passes = [
    { inset: -0.08, blur: 0.42, alpha: 0.38 }, // penumbra
    { inset: 0.02, blur: 0.12, alpha: 0.75 }, // occlusion under the body
    { inset: 0.06, blur: 0.035, alpha: 0.95 }, // the contact line itself
  ];

  for (const pass of passes) {
    ctx.save();
    ctx.shadowColor = `rgba(255,255,255,${pass.alpha})`;
    ctx.shadowBlur = pass.blur * ppu;
    ctx.shadowOffsetX = offset;
    ctx.fillStyle = '#ffffff';
    roundRectPath(
      ctx,
      (pad + pass.inset) * ppu - offset,
      (pad + pass.inset) * ppu,
      (width - pass.inset * 2) * ppu,
      (depth - pass.inset * 2) * ppu,
      radius * ppu,
    );
    ctx.fill();
    ctx.restore();
  }

  dither(ctx, cw, ch);
  return toTexture(canvas, true);
}

/** A rectangle on the deck, centred on (x, z) in deck space; -z is the hinge side. */
export type DeckRect = { x: number; z: number; w: number; d: number; r: number };

export type DeckSpec = {
  width: number;
  depth: number;
  trackpad: DeckRect;
  grilles: DeckRect[];
  /** Depth of the occlusion band the lid casts along the hinge. */
  hingeShadow: number;
  /** Base roughness of the bead-blasted aluminium. */
  roughness: number;
  /** Roughness of the glass trackpad. */
  trackpadRoughness: number;
};

/**
 * The laptop deck's occlusion (red) and roughness (green) in one linear texture, for
 * `aoMap` and `roughnessMap` on the same material. Occlusion darkens the speaker
 * perforations, the gap around the trackpad and the strip under the hinge; roughness
 * carries a fine grain so the metal never looks airbrushed.
 */
export function createDeckTexture(spec: DeckSpec): CanvasTexture {
  const width = 1024;
  const height = Math.round((width * spec.depth) / spec.width);
  const ppu = width / spec.width;
  const px = (x: number) => (x + spec.width / 2) * ppu;
  const pz = (z: number) => (z + spec.depth / 2) * ppu; // canvas top = hinge side

  const ao = createCanvas(width, height);
  ao.ctx.fillStyle = '#ffffff';
  ao.ctx.fillRect(0, 0, width, height);

  // The lid shades the deck right in front of the hinge.
  const hinge = ao.ctx.createLinearGradient(0, 0, 0, spec.hingeShadow * ppu);
  hinge.addColorStop(0, 'rgba(0,0,0,0.55)');
  hinge.addColorStop(1, 'rgba(0,0,0,0)');
  ao.ctx.fillStyle = hinge;
  ao.ctx.fillRect(0, 0, width, spec.hingeShadow * ppu);

  // Speaker perforations: a fine grid of dark dots.
  ao.ctx.fillStyle = 'rgba(0,0,0,0.75)';
  for (const grille of spec.grilles) {
    const step = 0.018 * ppu;
    const dot = Math.max(0.8, 0.0055 * ppu);
    for (let y = pz(grille.z - grille.d / 2); y <= pz(grille.z + grille.d / 2); y += step) {
      for (let x = px(grille.x - grille.w / 2); x <= px(grille.x + grille.w / 2); x += step) {
        ao.ctx.beginPath();
        ao.ctx.arc(x, y, dot, 0, Math.PI * 2);
        ao.ctx.fill();
      }
    }
  }

  // A hairline gap around the trackpad, slightly soft.
  const pad = spec.trackpad;
  ao.ctx.save();
  ao.ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ao.ctx.lineWidth = Math.max(1, 0.006 * ppu);
  ao.ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ao.ctx.shadowBlur = 0.01 * ppu;
  roundRectPath(ao.ctx, px(pad.x - pad.w / 2), pz(pad.z - pad.d / 2), pad.w * ppu, pad.d * ppu, pad.r * ppu);
  ao.ctx.stroke();
  ao.ctx.restore();

  const rough = createCanvas(width, height);
  const base = Math.round(spec.roughness * 255);
  rough.ctx.fillStyle = `rgb(${base},${base},${base})`;
  rough.ctx.fillRect(0, 0, width, height);
  const glass = Math.round(spec.trackpadRoughness * 255);
  rough.ctx.fillStyle = `rgb(${glass},${glass},${glass})`;
  roundRectPath(rough.ctx, px(pad.x - pad.w / 2), pz(pad.z - pad.d / 2), pad.w * ppu, pad.d * ppu, pad.r * ppu);
  rough.ctx.fill();

  // Pack: R = occlusion, G = roughness with grain, B unused.
  const aoData = ao.ctx.getImageData(0, 0, width, height).data;
  const out = rough.ctx.getImageData(0, 0, width, height);
  const data = out.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 18;
    data[i + 1] = data[i] + grain; // rough canvas is grey, so its red channel is the roughness
    data[i] = aoData[i];
    data[i + 2] = 255;
    data[i + 3] = 255;
  }
  rough.ctx.putImageData(out, 0, 0);
  return toTexture(rough.canvas, false);
}

/**
 * Antenna bands for a phone frame. The frame's u coordinate runs once around the
 * outline; each entry in `bands` is the centre of a band in that 0..1 range.
 */
export function createFrameTexture(bands: number[], bandWidth: number): CanvasTexture {
  const width = 2048;
  const height = 8;
  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#3a3a3c';
  for (const band of bands) {
    ctx.fillRect((band - bandWidth / 2) * width, 0, Math.max(2, bandWidth * width), height);
  }
  return toTexture(canvas, true);
}
