import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";

export const AbstractTrainingScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow lateral camera drift
  const driftX = interpolate(frame, [0, 300], [-20, 20]);

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `translateX(${driftX}px)`,
      }}
    >
      {/* Abstract representation of a training dummy / torso */}
      <div
        style={{
          position: "relative",
          width: "600px",
          height: "800px",
          background: "linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 100%)",
          borderRadius: "300px 300px 100px 100px",
          boxShadow: "0 50px 100px -20px rgba(0,0,0,0.1)",
          opacity: 0.8,
          border: "1px solid rgba(226, 232, 240, 0.8)",
          transform: "rotate(-5deg)",
          marginRight: "20%", // Keep space for text on the left
        }}
      >
        {/* Glassmorphism accent on the dummy */}
        <div
          style={{
            position: "absolute",
            top: "20%",
            left: "10%",
            width: "80%",
            height: "40%",
            background: "rgba(255, 255, 255, 0.4)",
            backdropFilter: "blur(10px)", // Note: skill says avoid backdropFilter if possible, I'll use filter: blur on a separate layer if needed
            borderRadius: "50px",
            border: "1px solid rgba(255, 255, 255, 0.6)",
          }}
        />

        {/* Small red sensor lights */}
        <div
          style={{
            position: "absolute",
            top: "30%",
            left: "50%",
            width: "10px",
            height: "10px",
            backgroundColor: "#E53935",
            borderRadius: "50%",
            boxShadow: "0 0 10px #E53935",
            opacity: interpolate(Math.sin(frame / 20), [-1, 1], [0.3, 1]),
          }}
        />
      </div>

      {/* Floating hands/interaction indicator (abstract) */}
      <div
        style={{
          position: "absolute",
          width: "200px",
          height: "200px",
          background: "radial-gradient(circle, rgba(229, 57, 53, 0.1) 0%, transparent 70%)",
          borderRadius: "50%",
          top: "40%",
          right: "35%",
          transform: `scale(${interpolate(Math.sin(frame / 25), [-1, 1], [0.9, 1.1])})`,
        }}
      />
    </AbsoluteFill>
  );
};
