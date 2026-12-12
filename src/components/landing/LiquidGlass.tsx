import { useEffect, useId, useRef, useState, type HTMLAttributes, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

interface Lens {
  width: number;
  height: number;
  radius: number;
}

/**
 * Only Chromium can run an SVG filter on the backdrop; Safari and Firefox would drop the blur
 * altogether. Phones keep the plain glass, which scrolls more smoothly.
 */
function canRefract(): boolean {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } })
    .userAgentData?.brands;
  return (
    !!brands?.some((b) => b.brand === "Chromium") &&
    window.matchMedia("(min-width: 768px) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-transparency: reduce)").matches
  );
}

/** Displacement map: neutral grey in the middle, a red/blue ramp at the rim that bends the light. */
function lensMap({ width, height, radius }: Lens): string {
  const rim = Math.min(18, Math.min(width, height) * 0.28);
  const box = `width="${width}" height="${height}" rx="${radius}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
<defs>
<linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#f00"/></linearGradient>
<linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#00f"/></linearGradient>
</defs>
<rect width="${width}" height="${height}" fill="#000"/>
<rect ${box} fill="url(#r)"/>
<rect ${box} fill="url(#b)" style="mix-blend-mode:screen"/>
<rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" rx="${Math.max(0, radius - rim)}" fill="#808080" style="filter:blur(${rim * 0.55}px)"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

interface LiquidGlassProps extends HTMLAttributes<HTMLDivElement> {
  /** Bends what passes behind the edges, where the browser supports it. Keep it to a few panels. */
  refract?: boolean;
}

export function LiquidGlass({
  refract = false,
  className,
  style,
  children,
  onPointerMove,
  ...props
}: LiquidGlassProps) {
  const ref = useRef<HTMLDivElement>(null);
  const filterId = `lens-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [lens, setLens] = useState<Lens | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!refract || !el || !canRefract()) return;
    const observer = new ResizeObserver(() => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      const corner = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      setLens({ width, height, radius: Math.min(corner, height / 2) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [refract]);

  function followPointer(e: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(e);
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--gx", `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty("--gy", `${e.clientY - box.top}px`);
  }

  return (
    <div
      ref={ref}
      className={cn("liquid-glass", className)}
      style={
        lens ? { ...style, backdropFilter: `url(#${filterId}) blur(4px) saturate(1.7)` } : style
      }
      onPointerMove={followPointer}
      {...props}
    >
      {lens && (
        <svg className="pointer-events-none absolute size-0" aria-hidden focusable="false">
          <filter
            id={filterId}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={lensMap(lens)}
              x="0"
              y="0"
              width={lens.width}
              height={lens.height}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={-56}
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}

/** Slow red light for glass to sit on. Gradients instead of blur filters, so it stays cheap. */
export function LightField({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <div className="absolute -left-[15%] top-[-20%] aspect-square w-[70%] rounded-full bg-[radial-gradient(closest-side,rgb(239_83_80/0.42),transparent)] motion-safe:animate-drift" />
      <div className="absolute -right-[10%] top-[10%] aspect-square w-[60%] rounded-full bg-[radial-gradient(closest-side,rgb(255_138_101/0.36),transparent)] [animation-delay:-6s] [animation-duration:21s] motion-safe:animate-drift" />
      <div className="absolute bottom-[-35%] left-[25%] aspect-square w-[55%] rounded-full bg-[radial-gradient(closest-side,rgb(211_47_47/0.32),transparent)] [animation-delay:-11s] [animation-duration:26s] motion-safe:animate-drift" />
    </div>
  );
}
