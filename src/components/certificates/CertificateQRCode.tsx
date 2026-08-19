import React, { useMemo } from "react";

interface CertificateQRCodeProps {
  value: string;
  size?: number;
  className?: string;
  fgColor?: string;
  bgColor?: string;
  dark?: boolean;
}

/**
 * High-definition vector SVG QR Code representation with security framing
 * and authentic finder patterns tailored for certificates.
 */
export function CertificateQRCode({
  value,
  size = 76,
  className = "",
  fgColor,
  bgColor,
  dark = false,
}: CertificateQRCodeProps) {
  const resolvedFg = fgColor || (dark ? "#FFFFFF" : "#18181B");
  const resolvedBg = bgColor || (dark ? "#18181B" : "#FFFFFF");

  // Deterministic 25x25 matrix generator based on input string hash
  const matrix = useMemo(() => {
    const N = 25;
    const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

    // 1. Draw Position Detection Patterns (7x7 squares at top-left, top-right, bottom-left)
    const drawFinder = (startX: number, startY: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[startY + r][startX + c] = isOuter || isInner;
        }
      }
    };

    drawFinder(0, 0); // Top-left
    drawFinder(N - 7, 0); // Top-right
    drawFinder(0, N - 7); // Bottom-left

    // 2. Draw Timing Patterns (alternating line between finders)
    for (let i = 8; i < N - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // 3. Simple pseudo-random hash generator for data payload
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = (hash << 5) - hash + value.charCodeAt(i);
      hash |= 0;
    }

    const pseudoRandom = (seed: number) => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };

    let seed = Math.abs(hash);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        // Skip finder areas and timing lines
        const inFinderTL = r < 8 && c < 8;
        const inFinderTR = r < 8 && c >= N - 8;
        const inFinderBL = r >= N - 8 && c < 8;
        const inTiming = r === 6 || c === 6;

        if (!inFinderTL && !inFinderTR && !inFinderBL && !inTiming) {
          grid[r][c] = pseudoRandom(seed++) > 0.48;
        }
      }
    }

    return grid;
  }, [value]);

  const N = matrix.length;

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center p-2 rounded-xl transition-all shadow-sm ${
        dark
          ? "bg-stone-900/90 border border-white/15 ring-1 ring-white/10"
          : "bg-white border border-stone-200/90 ring-1 ring-stone-900/5"
      } ${className}`}
      style={{ width: size + 16, height: size + 16 }}
      title={`Autenticação do Certificado: ${value}`}
    >
      <svg
        viewBox={`0 0 ${N} ${N}`}
        width={size}
        height={size}
        className="shape-rendering-crispEdges select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width={N} height={N} fill={resolvedBg} />
        {matrix.map((row, r) =>
          row.map((active, c) =>
            active ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width="1"
                height="1"
                fill={resolvedFg}
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}
