import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";

export const TechOverlays: React.FC = () => {
  const frame = useCurrentFrame();

  // Heart rate line animation
  const dashOffset = interpolate(frame, [0, 300], [0, 1000]);

  return (
    <AbsoluteFill>
      {/* Floating Medical Cross Icon (Right Side) */}
      <div
        style={{
          position: "absolute",
          right: "10%",
          top: "20%",
          width: "100px",
          height: "100px",
          opacity: 0.1,
          transform: `translateY(${Math.sin(frame / 50) * 20}px) rotate(${frame / 10}deg)`,
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="#E53935" strokeWidth="2">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </div>

      {/* Animated Data Visualization (Bottom Right) */}
      <div
        style={{
          position: "absolute",
          right: "5%",
          bottom: "10%",
          width: "300px",
          height: "100px",
          opacity: 0.3,
        }}
      >
        <svg viewBox="0 0 300 100">
          <polyline
            points="0,50 40,50 50,20 60,80 70,50 120,50 130,10 140,90 150,50 300,50"
            fill="none"
            stroke="#E53935"
            strokeWidth="2"
            strokeDasharray="10 5"
            strokeDashoffset={dashOffset}
          />
        </svg>
      </div>

      {/* Subtle particles */}
      {Array.from({ length: 20 }).map((_, i) => {
        const x = (i * 137.5) % 100;
        const y = (i * 153.2) % 100;
        const delay = i * 15;
        const opacity = interpolate(
          Math.sin((frame + delay) / 60),
          [-1, 1],
          [0.05, 0.2]
        );

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: "4px",
              height: "4px",
              backgroundColor: "#E53935",
              borderRadius: "50%",
              opacity,
              transform: `translateY(${Math.sin((frame + delay) / 40) * 10}px)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
