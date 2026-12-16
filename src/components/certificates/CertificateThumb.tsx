import { useEffect, useRef, useState } from "react";
import { CertificateSheet, SHEET_HEIGHT, SHEET_WIDTH } from "./CertificateSheet";
import type { AnyCertificateData } from "./types";

/** The real certificate sheet, scaled to the width it is given. Opens the full view. */
export function CertificateThumb({
  certificate,
  onOpen,
}: {
  certificate: AnyCertificateData;
  onOpen: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setScale(box.clientWidth / SHEET_WIDTH));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={boxRef}
      className="relative w-full overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_-20px_rgb(60_8_6/0.55)] ring-1 ring-black/10"
      style={{ aspectRatio: `${SHEET_WIDTH} / ${SHEET_HEIGHT}` }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        <CertificateSheet data={certificate} animate={false} />
      </div>
      <button
        type="button"
        onClick={onOpen}
        aria-label="Ampliar o certificado"
        className="absolute inset-0 cursor-zoom-in rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary"
      />
    </div>
  );
}
