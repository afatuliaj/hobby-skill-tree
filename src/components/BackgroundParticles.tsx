"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
  speed: number;
}

interface BackgroundParticlesProps {
  auraId?: string;
}

function getParticleTint(
  nx: number,
  ny: number,
  auraId: string
): [number, number, number] {
  if (auraId === "aura-gold-embers") return [236, 196, 98];
  if (auraId === "aura-silver-wolf") return [204, 222, 244];
  if (auraId === "aura-crimson") return [224, 92, 108];
  if (auraId === "aura-emerald") return [84, 212, 138];
  if (auraId === "aura-violet") return [184, 132, 240];
  if (auraId === "aura-eclipse") return [245, 166, 48];

  // Default quadrant-matched ambient tint
  if (ny > 0.68 && nx >= 0.34 && nx <= 0.66) {
    return [218, 186, 86];
  }
  if (nx < 0.48) {
    return ny < 0.45 ? [115, 162, 232] : [108, 184, 134];
  }
  if (nx > 0.52) {
    if (ny < 0.32) return [214, 120, 88];
    if (ny < 0.55) return [172, 132, 218];
    return [212, 108, 162];
  }
  return [186, 198, 214];
}

export function BackgroundParticles({
  auraId = "default",
}: BackgroundParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const auraRef = useRef(auraId);
  auraRef.current = auraId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = Math.min(72, Math.max(42, Math.floor((width * height) / 22000)));
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const seed = (i * 2654435761) % 10000;
      return {
        x: ((seed * 1.37) % 1000) / 1000 * width,
        y: ((seed * 2.91) % 1000) / 1000 * height,
        r: 0.75 + (seed % 16) * 0.1,
        vx: (((seed % 20) - 10) / 100) * 0.9,
        vy: -(0.08 + (seed % 15) * 0.016),
        baseAlpha: 0.14 + (seed % 24) * 0.011,
        phase: (seed % 628) / 100,
        speed: 0.006 + (seed % 10) * 0.001,
      };
    });

    let animId = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const currentAura = auraRef.current;

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.phase += p.speed;
          p.x += p.vx + Math.sin(p.phase) * 0.09;
          p.y += p.vy;

          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(p.phase * 1.4);
        const alpha = p.baseAlpha * twinkle * (currentAura === "default" ? 1 : 1.2);
        const [r, g, b] = getParticleTint(
          p.x / Math.max(1, width),
          p.y / Math.max(1, height),
          currentAura
        );

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.24).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
