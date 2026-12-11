import { useMemo } from "react";
import qrcode from "qrcode-generator";

interface CertificateQRCodeProps {
  value: string;
  size?: number;
  color?: string;
  background?: string;
  className?: string;
}

/** QR code escaneável (ISO/IEC 18004, correção de erro M) desenhado como SVG vetorial. */
export function CertificateQRCode({
  value,
  size = 96,
  color = "#1B1F27",
  background = "#FFFFFF",
  className,
}: CertificateQRCodeProps) {
  const { count, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      }
    }
    return { count: n, path: d };
  }, [value]);

  const quiet = 2;
  const box = count + quiet * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${box} ${box}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code para ${value}`}
      className={className}
    >
      <rect x={-quiet} y={-quiet} width={box} height={box} fill={background} />
      <path d={path} fill={color} />
    </svg>
  );
}
