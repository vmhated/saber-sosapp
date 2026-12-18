"use client";

import { Link } from "@tanstack/react-router";
import React, { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";

export interface ModernAuthProps {
  defaultTab?: "login" | "signup";
  onLogin?: (email: string, password: string) => Promise<void> | void;
  onSignup?: (name: string, email: string, password: string) => Promise<void> | void;
  onGoogle?: () => Promise<void> | void;
  loading?: boolean;
  sent?: boolean;
  sentEmail?: string;
  onBackToLogin?: () => void;
  tab?: "login" | "signup";
  onTabChange?: (tab: "login" | "signup") => void;
  initialEmail?: string;
  initialName?: string;
  inviteRole?: string;
  /** Shown below the card, in the page flow so it never covers the form on short screens. */
  footer?: React.ReactNode;
}

export function ModernAuth({
  defaultTab = "login",
  onLogin,
  onSignup,
  onGoogle,
  loading = false,
  sent = false,
  sentEmail = "",
  onBackToLogin,
  tab: controlledTab,
  onTabChange,
  initialEmail = "",
  initialName = "",
  inviteRole,
  footer,
}: ModernAuthProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [internalTab, setInternalTab] = useState<"login" | "signup">(defaultTab);

  const tab = controlledTab ?? internalTab;
  const setTab = (t: "login" | "signup") => {
    setInternalTab(t);
    onTabChange?.(t);
  };

  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
    if (initialName) setName(initialName);
  }, [initialEmail, initialName]);

  // ─── WebGL animated dot-matrix background ───────────────────────────────────
  useEffect(() => {
    let active = true;
    let renderer: any, geometry: any, material: any, scene: any, camera: any;
    let animationId: number;

    const initThree = (THREE: any) => {
      if (!canvasRef.current || !active) return;
      const canvas = canvasRef.current;
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);

      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      // App primary colour: oklch(0.64 0.2 27.5) ≈ rgb(220,72,54)
      const primaryVec = new THREE.Vector3(0.86, 0.28, 0.21);

      const uniforms = {
        u_time: { value: 0 },
        u_resolution: { value: new THREE.Vector2(window.innerWidth * 2, window.innerHeight * 2) },
        u_opacities: { value: [0.15, 0.15, 0.2, 0.25, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75] },
        u_colors: {
          value: [
            primaryVec,
            primaryVec,
            primaryVec,
            new THREE.Vector3(0.35, 0.35, 0.38),
            new THREE.Vector3(0.35, 0.35, 0.38),
            new THREE.Vector3(0.22, 0.22, 0.24),
          ],
        },
        u_total_size: { value: 22.0 },
        u_dot_size: { value: 5.0 },
      };

      material = new THREE.ShaderMaterial({
        vertexShader: `
          precision mediump float;
          uniform vec2 u_resolution;
          out vec2 fragCoord;
          void main() {
            gl_Position = vec4(position, 1.0);
            fragCoord = (position.xy + 1.0) * 0.5 * u_resolution;
            fragCoord.y = u_resolution.y - fragCoord.y;
          }
        `,
        fragmentShader: `
          precision mediump float;
          in vec2 fragCoord;
          uniform float u_time;
          uniform float u_opacities[10];
          uniform vec3 u_colors[6];
          uniform float u_total_size;
          uniform float u_dot_size;
          uniform vec2 u_resolution;
          out vec4 fragColor;

          float PHI = 1.61803398874989484820459;
          float random(vec2 xy) {
            return fract(tan(distance(xy * PHI, xy) * 0.5) * xy.x);
          }

          void main() {
            vec2 st = fragCoord.xy;
            st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));
            st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));

            float opacity = step(0.0, st.x) * step(0.0, st.y);
            vec2 st2 = vec2(int(st.x / u_total_size), int(st.y / u_total_size));

            float frequency = 5.0;
            float show_offset = random(st2);
            float rand = random(st2 * floor((u_time / frequency) + show_offset + frequency));
            opacity *= u_opacities[int(rand * 10.0)];
            opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
            opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

            vec3 color = u_colors[int(show_offset * 6.0)];

            float animation_speed_factor = 2.5;
            vec2 center_grid = u_resolution / 2.0 / u_total_size;
            float dist_from_center = distance(center_grid, st2);
            float timing_offset = dist_from_center * 0.01 + (random(st2) * 0.15);
            opacity *= step(timing_offset, u_time * animation_speed_factor);
            opacity *= clamp((1.0 - step(timing_offset + 0.1, u_time * animation_speed_factor)) * 1.25, 1.0, 1.25);

            fragColor = vec4(color, opacity);
            fragColor.rgb *= fragColor.a;
          }
        `,
        uniforms,
        glslVersion: THREE.GLSL3,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneFactor,
        transparent: true,
      });

      geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const startTime = performance.now();
      const animate = () => {
        if (!active) return;
        animationId = requestAnimationFrame(animate);
        uniforms.u_time.value = (performance.now() - startTime) / 1000.0;
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        renderer.setSize(window.innerWidth, window.innerHeight);
        uniforms.u_resolution.value.set(window.innerWidth * 2, window.innerHeight * 2);
      };
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    };

    let removeResize: (() => void) | undefined;

    const cleanup = () => {
      active = false;
      removeResize?.();
      if (animationId) cancelAnimationFrame(animationId);
      renderer?.dispose();
      geometry?.dispose();
      material?.dispose();
    };

    if ((window as any).THREE) {
      removeResize = initThree((window as any).THREE);
      return cleanup;
    }

    const threeCdnUrl = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    const onLoad = () => {
      if (active && (window as any).THREE) {
        removeResize = initThree((window as any).THREE);
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${threeCdnUrl}"]`);
    if (existing) {
      existing.addEventListener("load", onLoad);
      return () => {
        existing.removeEventListener("load", onLoad);
        cleanup();
      };
    }

    const script = document.createElement("script");
    script.src = threeCdnUrl;
    script.async = true;
    script.addEventListener("load", onLoad);
    document.head.appendChild(script);

    return () => {
      script.removeEventListener("load", onLoad);
      cleanup();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (tab === "login") {
      await onLogin?.(email, password);
    } else {
      await onSignup?.(name, email, password);
    }
  }

  const inputCls =
    "h-12 w-full rounded-xl border border-border bg-card px-4 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/60 transition-shadow disabled:opacity-50";

  return (
    <div
      className="relative flex min-h-dvh w-full flex-col items-center justify-center gap-5 overflow-hidden px-4 py-6"
      style={{ background: "var(--background)", fontFamily: "var(--font-sans)" }}
    >
      {/* WebGL canvas */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0" />

      {/* Radial vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, var(--background) 100%)",
        }}
      />

      {/* Card */}
      <div className="relative z-[2] w-full max-w-[420px] rounded-3xl border border-border bg-card/95 p-5 backdrop-blur-md sm:p-8">
        {/* Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoMark className="mb-3 h-11 w-14 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {sent
              ? "Confirme seu e-mail"
              : tab === "login"
                ? "Bem-vindo de volta"
                : "Crie sua conta"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {sent
              ? `Enviamos um link para ${sentEmail}`
              : inviteRole
                ? `Você foi convidado como ${inviteRole}.`
                : tab === "login"
                  ? "Continue de onde você parou."
                  : "Leva menos de um minuto."}
          </p>
        </div>

        {sent ? (
          <div className="space-y-4 text-center">
            <div className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted-foreground">
              Após confirmar seu e-mail, volte aqui e faça login.
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={onBackToLogin}
              className="w-full"
            >
              Voltar ao login
            </Button>
          </div>
        ) : (
          <>
            {/* Tab switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
              {(["login", "signup"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
                    tab === t
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "login" ? "Entrar" : "Criar conta"}
                </button>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {tab === "signup" && (
                <input
                  className={inputCls}
                  type="text"
                  placeholder="Nome completo"
                  aria-label="Nome completo"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={loading}
                />
              )}
              <input
                className={inputCls}
                type="email"
                placeholder="seu@email.com"
                aria-label="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
              />
              <input
                className={inputCls}
                type="password"
                placeholder="Senha"
                aria-label="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={tab === "login" ? "current-password" : "new-password"}
                disabled={loading}
              />
              <Button
                type="submit"
                loading={loading}
                loadingText="Aguarde…"
                className="h-12 w-full"
              >
                {tab === "login" ? "Entrar" : "Criar conta"}
              </Button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              ou continue com
              <span className="h-px flex-1 bg-border" />
            </div>

            {/* OAuth */}
            <Button
              type="button"
              variant="outline"
              onClick={onGoogle}
              loading={loading}
              loadingText="Conectando…"
              className="h-12 w-full"
            >
              <GoogleSvg />
              Continuar com Google
            </Button>

            {/* Fine print */}
            <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
              Ao continuar, você concorda com nossos{" "}
              <Link to="/termos" target="_blank" className="underline hover:text-foreground">
                Termos de Uso
              </Link>{" "}
              e{" "}
              <Link to="/privacidade" target="_blank" className="underline hover:text-foreground">
                Política de Privacidade
              </Link>
              .
            </p>
          </>
        )}
      </div>
      {footer && <div className="relative z-[2]">{footer}</div>}
    </div>
  );
}

function GoogleSvg() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
