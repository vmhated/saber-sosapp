import { AbsoluteFill, useCurrentFrame, interpolate, spring } from "remotion";
import { MedicalBackground } from "./components/MedicalBackground";
import { TechOverlays } from "./components/TechOverlays";
import { AbstractTrainingScene } from "./scenes/AbstractTrainingScene";

export const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow cinematic push-in for the whole video
  const zoom = interpolate(frame, [0, 300], [1, 1.05], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF", overflow: "hidden" }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          transform: `scale(${zoom})`,
        }}
      >
        <MedicalBackground />
        <AbstractTrainingScene />
        <TechOverlays />
      </div>

      {/* Subtle vignette/overlay for text readability */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(circle, transparent 40%, rgba(255,255,255,0.2) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
