"use client";

import React, { useEffect, useRef } from "react";

interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: "square" | "coin";
}

interface ShockwaveRing {
  cx: number;
  cy: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
}

interface FireworksBurstProps {
  /** Incremented each time the user clicks the central PFP */
  burstId: number;
  originX: number;
  originY: number;
  effectId?: string;
}

const SPARK_COLORS = [
  "#6ea3eb",
  "#69c48d",
  "#e08162",
  "#b88ce8",
  "#e37ab0",
  "#f0d386",
  "#f4f7fb",
];

const COIN_COLORS = ["#fbbf24", "#f5dc93", "#e0bc64", "#d97706"];

export function FireworksBurst({
  burstId,
  originX,
  originY,
  effectId = "default",
}: FireworksBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<PixelSpark[]>([]);
  const ringsRef = useRef<ShockwaveRing[]>([]);
  const boltsRef = useRef<LightningBolt[]>([]);
  const rafRef = useRef<number>(0);
  const originRef = useRef({ x: originX, y: originY });
  originRef.current = { x: originX, y: originY };
  const effectRef = useRef(effectId);
  effectRef.current = effectId;

  useEffect(() => {
    if (burstId <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const { x: burstOriginX, y: burstOriginY } = originRef.current;
    const mode = effectRef.current;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const timeouts: number[] = [];

    const spawnRing = (
      cx: number,
      cy: number,
      count: number,
      speedScale: number,
      palette: string[],
      shape: "square" | "coin"
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = (2.1 + Math.random() * 3.8) * speedScale;
        sparksRef.current.push({
          x: cx + Math.cos(angle) * 24,
          y: cy + Math.sin(angle) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (shape === "coin" ? 2.4 : 0.8),
          size: shape === "coin" ? 6 : Math.random() > 0.45 ? 4 : 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 0,
          maxLife: shape === "coin" ? 54 + Math.floor(Math.random() * 24) : 42 + Math.floor(Math.random() * 28),
          shape,
        });
      }
    };

    if (mode === "click-shockwave") {
      ringsRef.current.push({
        cx: burstOriginX,
        cy: burstOriginY,
        radius: 44,
        maxRadius: 280,
        color: "#7dd3fc",
        life: 0,
        maxLife: 38,
      });
      timeouts.push(
        window.setTimeout(() => {
          ringsRef.current.push({
            cx: burstOriginX,
            cy: burstOriginY,
            radius: 36,
            maxRadius: 210,
            color: "#f0d386",
            life: 0,
            maxLife: 32,
          });
        }, 90)
      );
      spawnRing(burstOriginX, burstOriginY, 22, 0.9, ["#7dd3fc", "#f0d386", "#e2e8f0"], "square");
    } else if (mode === "click-lightning") {
      const angles = [-2.4, -1.9, -0.75, -0.35, 1.35, 1.8];
      for (const baseAng of angles) {
        const pts: { x: number; y: number }[] = [{ x: burstOriginX, y: burstOriginY }];
        let px = burstOriginX;
        let py = burstOriginY;
        for (let step = 0; step < 7; step++) {
          const jitter = (Math.random() - 0.5) * 0.45;
          const dist = 28 + Math.random() * 24;
          px += Math.cos(baseAng + jitter) * dist;
          py += Math.sin(baseAng + jitter) * dist;
          pts.push({ x: px, y: py });
        }
        boltsRef.current.push({ points: pts, life: 0, maxLife: 24 });
      }
      spawnRing(burstOriginX, burstOriginY, 24, 1.1, ["#93c5fd", "#e0f2fe", "#f0d386"], "square");
    } else if (mode === "click-coins") {
      spawnRing(burstOriginX, burstOriginY, 42, 1.1, COIN_COLORS, "coin");
    } else {
      spawnRing(burstOriginX, burstOriginY, 36, 1.0, SPARK_COLORS, "square");
      timeouts.push(
        window.setTimeout(() => {
          spawnRing(burstOriginX - 58, burstOriginY - 46, 20, 0.78, SPARK_COLORS, "square");
        }, 110)
      );
      timeouts.push(
        window.setTimeout(() => {
          spawnRing(burstOriginX + 62, burstOriginY - 38, 20, 0.78, SPARK_COLORS, "square");
        }, 210)
      );
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Shockwave octagonal rings
      const nextRings: ShockwaveRing[] = [];
      for (const ring of ringsRef.current) {
        ring.life += 1;
        if (ring.life >= ring.maxLife) continue;
        const p = ring.life / ring.maxLife;
        const r = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - p, 2.2));
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.2 * (1 - p * 0.5);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = ((i * 45 + 22.5) * Math.PI) / 180;
          const x = ring.cx + Math.cos(a) * r;
          const y = ring.cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        nextRings.push(ring);
      }
      ringsRef.current = nextRings;

      // 2. Lightning arcs
      const nextBolts: LightningBolt[] = [];
      for (const bolt of boltsRef.current) {
        bolt.life += 1;
        if (bolt.life >= bolt.maxLife) continue;
        const p = bolt.life / bolt.maxLife;
        ctx.save();
        ctx.globalAlpha = (1 - p) * (bolt.life % 3 === 0 ? 0.45 : 0.95);
        ctx.strokeStyle = "#bfdbfe";
        ctx.lineWidth = 2;
        ctx.beginPath();
        bolt.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
        nextBolts.push(bolt);
      }
      boltsRef.current = nextBolts;

      // 3. Pixel sparks & 8-bit gold coins
      const nextSparks: PixelSpark[] = [];
      for (const s of sparksRef.current) {
        s.life += 1;
        if (s.life >= s.maxLife) continue;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.965;
        s.vy = s.vy * 0.965 + (s.shape === "coin" ? 0.14 : 0.085);

        const progress = s.life / s.maxLife;
        const alpha =
          progress > 0.72 && s.life % 4 < 2
            ? 0.25
            : Math.max(0, 1 - Math.pow(progress, 1.4));

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        if (s.shape === "coin") {
          const w = Math.max(2, Math.round(Math.abs(Math.cos(s.life * 0.28)) * s.size));
          ctx.fillRect(Math.round(s.x - w / 2), Math.round(s.y - s.size / 2), w, s.size);
        } else {
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
        }
        nextSparks.push(s);
      }
      ctx.globalAlpha = 1;
      sparksRef.current = nextSparks;

      if (nextSparks.length > 0 || nextRings.length > 0 || nextBolts.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(tick);
    }

    return () => {
      for (const t of timeouts) window.clearTimeout(t);
    };
  }, [burstId]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
}
