/**
 * Geometry of the square profile photo crop. Everything is in pixels of the source image, so
 * the on-screen preview and the saved file read the same rectangle and cannot disagree.
 */
export interface Size {
  width: number;
  height: number;
}

export interface Crop {
  /** Centre of the crop, in source pixels. */
  cx: number;
  cy: number;
  /** 1 fits the largest possible square. */
  zoom: number;
}

export const MAX_ZOOM = 4;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function cropSide(size: Size, zoom: number): number {
  return Math.min(size.width, size.height) / zoom;
}

/** Keeps the square inside the image, so the photo never ends with an empty strip. */
export function clampCrop(crop: Crop, size: Size): Crop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const half = cropSide(size, zoom) / 2;
  return {
    zoom,
    cx: clamp(crop.cx, half, size.width - half),
    cy: clamp(crop.cy, half, size.height - half),
  };
}

/** Starts centred; on portrait photos, higher up, where the face usually is. */
export function initialCrop(size: Size): Crop {
  const spare = Math.max(0, size.height - size.width);
  return clampCrop({ zoom: 1, cx: size.width / 2, cy: size.height / 2 - spare * 0.2 }, size);
}

/** Drags the photo by a distance measured on a preview `viewport` pixels wide. */
export function moveCrop(crop: Crop, size: Size, dx: number, dy: number, viewport: number): Crop {
  const perPixel = cropSide(size, crop.zoom) / viewport;
  return clampCrop({ ...crop, cx: crop.cx - dx * perPixel, cy: crop.cy - dy * perPixel }, size);
}

/** Zooms while the point under `anchor` (0 to 1 across the preview) stays in place. */
export function zoomCrop(
  crop: Crop,
  size: Size,
  zoom: number,
  anchor: { x: number; y: number } = { x: 0.5, y: 0.5 },
): Crop {
  const next = clamp(zoom, 1, MAX_ZOOM);
  const shift = cropSide(size, crop.zoom) - cropSide(size, next);
  return clampCrop(
    {
      zoom: next,
      cx: crop.cx + (anchor.x - 0.5) * shift,
      cy: crop.cy + (anchor.y - 0.5) * shift,
    },
    size,
  );
}

export function cropRect(crop: Crop, size: Size): { x: number; y: number; side: number } {
  const side = cropSide(size, crop.zoom);
  return { x: crop.cx - side / 2, y: crop.cy - side / 2, side };
}
