import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Check, Maximize, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MAX_ZOOM,
  cropRect,
  initialCrop,
  moveCrop,
  zoomCrop,
  type Crop,
} from "@/lib/avatar-crop";
import { cn } from "@/lib/utils";

const OUTPUT_SIZE = 512;
/** Phone photos are far larger than needed; a smaller copy keeps dragging smooth. */
const WORKING_SIZE = 2048;

interface Draft {
  image: HTMLCanvasElement;
  crop: Crop;
}

/** Reads the file upright (the browser applies the camera's rotation tag while drawing). */
async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, WORKING_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function rotateClockwise(image: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.height;
  canvas.height = image.width;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(image, 0, 0);
  return canvas;
}

/** The only drawing routine: preview, thumbnails and the saved file all go through it. */
function drawCrop(canvas: HTMLCanvasElement, size: number, { image, crop }: Draft) {
  if (canvas.width !== size) canvas.width = size;
  if (canvas.height !== size) canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { x, y, side } = cropRect(crop, image);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, x, y, side, side, 0, 0, size, size);
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, 0.9));
}

async function exportCrop(draft: Draft): Promise<Blob> {
  const canvas = document.createElement("canvas");
  drawCrop(canvas, OUTPUT_SIZE, draft);
  const webp = await toBlob(canvas, "image/webp");
  // Safari cannot write WebP and silently returns a heavy PNG instead.
  const blob = webp?.type === "image/webp" ? webp : await toBlob(canvas, "image/jpeg");
  if (!blob) throw new Error("Não foi possível gerar a imagem.");
  return blob;
}

function CropCanvas({ draft, size, className }: { draft: Draft; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) drawCrop(ref.current, Math.round(size * (window.devicePixelRatio || 1)), draft);
  }, [draft, size]);
  return <canvas ref={ref} className={className} style={{ width: size, height: size }} aria-hidden />;
}

interface AvatarCropperProps {
  /** Photo just chosen; null keeps the dialog closed. */
  file: File | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}

export function AvatarCropper({ file, saving, onCancel, onSave }: AvatarCropperProps) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    if (!file) return;
    let current = true;
    setDraft(null);
    pointers.current.clear();
    loadPhoto(file).then(
      (image) => current && setDraft({ image, crop: initialCrop(image) }),
      () => {
        if (!current) return;
        toast.error("Não foi possível abrir esta imagem. Tente outra em JPG, PNG ou WebP.");
        cancelRef.current();
      },
    );
    return () => {
      current = false;
    };
  }, [file]);

  useEffect(() => {
    if (!frame) return;
    const measure = () => setViewport(frame.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    // React's wheel handler is passive, so it could not stop the page from scrolling.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = frame.getBoundingClientRect();
      const anchor = {
        x: (e.clientX - box.left) / box.width,
        y: (e.clientY - box.top) / box.height,
      };
      setDraft(
        (d) =>
          d && {
            ...d,
            crop: zoomCrop(d.crop, d.image, d.crop.zoom * Math.exp(-e.deltaY * 0.0015), anchor),
          },
      );
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      frame.removeEventListener("wheel", onWheel);
    };
  }, [frame]);

  function move(dx: number, dy: number) {
    setDraft((d) => d && { ...d, crop: moveCrop(d.crop, d.image, dx, dy, viewport) });
  }

  function zoomBy(factor: number) {
    setDraft((d) => d && { ...d, crop: zoomCrop(d.crop, d.image, d.crop.zoom * factor) });
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const before = active.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };

    if (active.size === 1) {
      move(now.x - before.x, now.y - before.y);
    } else if (active.size === 2) {
      // Pinch: the spread between the fingers sets the zoom, their midpoint drags the photo.
      const other = [...active].find(([id]) => id !== e.pointerId)![1];
      const spread = (p: typeof now) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
      const ratio = spread(now) / spread(before);
      const box = e.currentTarget.getBoundingClientRect();
      const anchor = {
        x: ((now.x + other.x) / 2 - box.left) / box.width,
        y: ((now.y + other.y) / 2 - box.top) / box.height,
      };
      setDraft((d) => {
        if (!d) return d;
        const moved = moveCrop(
          d.crop,
          d.image,
          (now.x - before.x) / 2,
          (now.y - before.y) / 2,
          viewport,
        );
        return { ...d, crop: zoomCrop(moved, d.image, d.crop.zoom * ratio, anchor) };
      });
    }
    active.set(e.pointerId, now);
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => move(-10, 0),
      ArrowRight: () => move(10, 0),
      ArrowUp: () => move(0, -10),
      ArrowDown: () => move(0, 10),
      "+": () => zoomBy(1.1),
      "=": () => zoomBy(1.1),
      "-": () => zoomBy(1 / 1.1),
    };
    const action = actions[e.key];
    if (!action || saving) return;
    e.preventDefault();
    action();
  }

  async function save() {
    if (!draft) return;
    try {
      onSave(await exportCrop(draft));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível gerar a imagem.");
    }
  }

  const disabled = !draft || saving;

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-3xl border-border bg-card p-5 sm:rounded-3xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Ajustar foto de perfil</DialogTitle>
          <DialogDescription className="text-sm">
            Arraste a foto e aproxime com dois dedos, com a roda do mouse ou com a barra.
          </DialogDescription>
        </DialogHeader>

        <div
          ref={setFrame}
          role="group"
          tabIndex={0}
          aria-label="Área de recorte. Use as setas para mover e as teclas mais e menos para o zoom."
          aria-busy={!draft}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onKeyDown={onKeyDown}
          className={cn(
            "relative mx-auto aspect-square w-full max-w-[min(20rem,46dvh)] touch-none select-none overflow-hidden rounded-2xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring",
            draft ? "cursor-grab active:cursor-grabbing" : "animate-pulse",
          )}
        >
          {draft && viewport > 0 && <CropCanvas draft={draft} size={viewport} className="block" />}
          <div
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_999px_rgb(0_0_0/0.55)]"
            aria-hidden
          />
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Afastar"
            disabled={disabled || draft.crop.zoom <= 1}
            onClick={() => zoomBy(1 / 1.2)}
          >
            <ZoomOut />
          </Button>
          <input
            type="range"
            aria-label="Zoom"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={draft?.crop.zoom ?? 1}
            disabled={disabled}
            onChange={(e) => {
              const zoom = Number(e.target.value);
              setDraft((d) => d && { ...d, crop: zoomCrop(d.crop, d.image, zoom) });
            }}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-primary"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Aproximar"
            disabled={disabled || draft.crop.zoom >= MAX_ZOOM}
            onClick={() => zoomBy(1.2)}
          >
            <ZoomIn />
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {[56, 32].map((size) => (
              <span
                key={size}
                className="shrink-0 overflow-hidden rounded-full bg-muted"
                style={{ width: size, height: size }}
              >
                {draft && <CropCanvas draft={draft} size={size} className="block" />}
              </span>
            ))}
            <span className="text-sm text-muted-foreground">Prévia</span>
          </div>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Girar 90 graus"
              title="Girar"
              disabled={disabled}
              onClick={() =>
                setDraft((d) => {
                  if (!d) return d;
                  const image = rotateClockwise(d.image);
                  return { image, crop: initialCrop(image) };
                })
              }
            >
              <RotateCw />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Voltar ao enquadramento inicial"
              title="Recomeçar"
              disabled={disabled}
              onClick={() => setDraft((d) => d && { ...d, crop: initialCrop(d.image) })}
            >
              <Maximize />
            </Button>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:space-x-0">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={save} disabled={disabled} loading={saving} loadingText="Salvando...">
            <Check /> Salvar foto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
