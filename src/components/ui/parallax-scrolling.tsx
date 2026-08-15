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
      className={`absolute inset-0 pointer-events-none ${className}`}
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
    // Check for prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    
    // Initialize Lenis for smooth scrolling
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      infinite: false,
    });
    lenisRef.current = lenis;

    // Connect Lenis to GSAP Ticker
    function update(time: number) {
      lenis.raf(time * 1000);
    }
    gsap.ticker.add(update);

    // Update ScrollTrigger on scroll
    lenis.on("scroll", () => {
      ScrollTrigger.update();
    });

    // Cleanup function
    const cleanup = () => {
      lenis.destroy();
      gsap.ticker.remove(update);
      ScrollTrigger.getAll().forEach((st) => {
        // Only kill triggers associated with this component
        if (st.vars.trigger === containerRef.current || (containerRef.current && containerRef.current.contains(st.vars.trigger as Node))) {
          st.kill();
        }
      });
    };

    if (prefersReducedMotion) {
      return cleanup;
    }

    // GSAP Parallax Logic
    const ctx = gsap.context(() => {
      const layers = containerRef.current?.querySelectorAll("[data-parallax-layer]");
      
      layers?.forEach((layer) => {
        const layerNum = parseInt(layer.getAttribute("data-parallax-layer") || "1");
        const speedAttr = layer.getAttribute("data-speed");
        
        // Define speeds for layers (higher number = faster/closer)
        // Layer 1 (Background): very slow
        // Layer 2: moderate
        // Layer 3: intermediate
        // Layer 4: fast/closest
        // Layer 5: text (minimal or none)
        const speeds = [0, 0.05, 0.15, 0.25, 0.4, 0.02];
        const yMove = speedAttr ? parseFloat(speedAttr) : (speeds[layerNum] || 0) * 800;

        gsap.to(layer, {
          y: yMove,
          ease: "none",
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
      ctx.revert();
      cleanup();
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {children}
    </div>
  );
};

export { ParallaxLayer };
