import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";

export const MedicalBackground: React.FC = () => {
  const frame = useCurrentFrame();

  // Subtle pulsing light leaks in SOS Saber Red #E53935
  const lightOpacity = interpolate(
    Math.sin(frame / 30),
    [-1, 1],
    [0.05, 0.15]
  );

  return (
    <AbsoluteFill style={{ background: "#F8F9FA" }}>
      {/* Soft gradient floor */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "40%",
          background: "linear-gradient(to top, #EDF2F7, transparent)",
          opacity: 0.5,
        }}
      />

      {/* Red light leaks in the corners */}
      <div
        style={{
          position: "absolute",
          top: "-20%",
          right: "-10%",
          width: "60%",
          height: "60%",
          background: "radial-gradient(circle, #E53935 0%, transparent 70%)",
          filter: "blur(120px)",
          opacity: lightOpacity,
        }}
      />

      {/* Grid pattern suggesting a high-tech lab */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(#E2E8F0 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          opacity: 0.2,
        }}
      />
    </AbsoluteFill>
  );
};
