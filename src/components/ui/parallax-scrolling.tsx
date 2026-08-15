import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "@studio-freight/lenis";

gsap.registerPlugin(ScrollTrigger);

interface ParallaxLayerProps {
  layer: number;
  children: React.ReactNode;
  className?: string;
  speed?: number;
}

const ParallaxLayer: React.FC<ParallaxLayerProps> = ({ layer, children, className = "", speed }) => {
  const layerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={layerRef}
      data-parallax-layer={layer}
      data-speed={speed}
      className={`absolute inset-0 pointer-events-none will-change-transform ${className}`}
    >
      {children}
    </div>
  );
};

interface ParallaxScrollingProps {
  children: React.ReactNode;
  className?: string;
}

export const ParallaxScrolling: React.FC<ParallaxScrollingProps> = ({ children, className = "" }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isMobile = window.matchMedia("(max-width: 768px)");
    let lenis: Lenis | null = null;
    let ticker: ((time: number) => void) | null = null;

    const initLenis = () => {
      // Cleanup existing if any
      if (lenis) {
        lenis.destroy();
        lenis = null;
        lenisRef.current = null;
      }
      if (ticker) {
        gsap.ticker.remove(ticker);
        ticker = null;
      }

      // No Lenis on mobile or reduced motion
      if (prefersReducedMotion.matches || isMobile.matches) {
        return;
      }

      lenis = new Lenis({
        duration: 0.5,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1.2,
        touchMultiplier: 1.5,
        infinite: false,
        lerp: 0.15,
      });
      lenisRef.current = lenis;

      lenis.on("scroll", () => {
        ScrollTrigger.update();
      });

      ticker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(ticker);
    };

    initLenis();

    const handlePreferenceChange = () => {
      initLenis();
      // Re-run GSAP context to apply/remove parallax
      ctx.revert();
      ctx.run();
    };

    prefersReducedMotion.addEventListener("change", handlePreferenceChange);
    isMobile.addEventListener("change", handlePreferenceChange);

    // GSAP Parallax Logic
    const ctx = gsap.context(() => {
      // Skip parallax if reduced motion or mobile
      if (prefersReducedMotion.matches || isMobile.matches) return;

      const layers = containerRef.current?.querySelectorAll("[data-parallax-layer]");
      
      layers?.forEach((layer) => {
        const layerNum = parseInt(layer.getAttribute("data-parallax-layer") || "1");
        const speedAttr = layer.getAttribute("data-speed");
        
        const speeds = [0, 0.05, 0.15, 0.25, 0.4, 0.02];
        const yMove = speedAttr ? parseFloat(speedAttr) : (speeds[layerNum] || 0) * 800;

        gsap.to(layer, {
          y: yMove,
          ease: "none",
          force3D: true, 
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    }, containerRef);

    return () => {
      prefersReducedMotion.removeEventListener("change", handlePreferenceChange);
      isMobile.removeEventListener("change", handlePreferenceChange);
      lenis?.destroy();
      if (ticker) gsap.ticker.remove(ticker);
      ctx.revert();
      
      // Target cleanup for this container
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === containerRef.current) {
          st.kill();
        }
      });
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {children}
    </div>
  );
};

export { ParallaxLayer };
