import { useEffect, useRef } from 'react';
import type { SpoutProjection } from '../three/CartonScene';

interface LiquidPourCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  spoutRef: React.MutableRefObject<SpoutProjection>;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'splash' | 'stream' | 'bubble';
}

interface Ripple {
  x: number;
  y: number;
  radiusX: number;
  alpha: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default function LiquidPourCanvas({
  scrollProgressRef,
  spoutRef,
}: LiquidPourCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const droplets: Droplet[] = [];
    const ripples: Ripple[] = [];
    let smoothLevel = 0;
    let smoothPour = 0;
    let lastTime = performance.now();
    let splashAccum = 0;
    let rippleAccum = 0;
    let bubbleAccum = 0;

    const getWaveY = (
      x: number,
      baseY: number,
      time: number,
      impactX: number,
      pourStrength: number,
      ampScale: number,
    ) => {
      const w1 = Math.sin(x * 0.0085 + time * 2.2) * 14 * ampScale;
      const w2 = Math.sin(x * 0.017 - time * 3.1 + 1.2) * 7.5 * ampScale;
      const w3 = Math.cos(x * 0.031 + time * 4.4) * 3.2 * ampScale;

      // Dynamic crater + concentric ripple disturbance around stream impact
      const dx = x - impactX;
      const dist = Math.abs(dx);
      const impactZone = Math.exp(-(dist * dist) / (2 * 68 * 68));
      const rippleWave =
        Math.cos(dist * 0.095 - time * 13) *
        Math.exp(-dist * 0.009) *
        10 *
        pourStrength;
      const depression = impactZone * 11 * pourStrength;

      return baseY + w1 + w2 + w3 + depression + rippleWave;
    };

    const spawnDroplet = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      radius: number,
      maxLife: number,
      kind: Droplet['kind'],
    ) => {
      if (droplets.length > 90) return;
      droplets.push({ x, y, vx, vy, radius, alpha: 1, life: 0, maxLife, kind });
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const time = now * 0.001;

      const p = scrollProgressRef.current;
      const spout = spoutRef.current;

      // Smooth damping for liquid height & pour strength
      const targetRise = smoothstep(0.20, 0.78, p);
      smoothLevel += (targetRise - smoothLevel) * Math.min(1, dt * 8.5);
      smoothPour += (spout.pourIntensity - smoothPour) * Math.min(1, dt * 10);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Liquid surface rises from below viewport (+42px) up to a sleek wavy top border (~76-92px from top)
      const topSettleY = width < 640 ? 74 : 92;
      const baseSurfaceY = height + 42 - smoothLevel * (height + 42 - topSettleY);
      const waveAmp = 0.68 + (1 - smoothstep(0.70, 0.92, p)) * 0.55;

      // Impact X sits naturally below/slightly left of the tilted spout
      const streamStartX = spout.x;
      const streamStartY = spout.y;
      const impactX = streamStartX - Math.min(95, width * 0.075);
      const impactY = Math.min(
        height - 10,
        getWaveY(impactX, baseSurfaceY, time, impactX, smoothPour, waveAmp),
      );

      // 1. DRAW GLOSSY POURING STREAM (when spout is active and above liquid surface)
      if (smoothPour > 0.02 && streamStartY < impactY + 20) {
        const streamEndY = Math.max(streamStartY + 12, impactY + 18);
        const midX = streamStartX - (streamStartX - impactX) * 0.32;
        const midY = streamStartY + (streamEndY - streamStartY) * 0.42;

        // Spawn small droplets breaking off the stream
        splashAccum += dt * (26 * smoothPour);
        while (splashAccum >= 1) {
          splashAccum -= 1;
          if (Math.random() < 0.35) {
            const tPos = 0.25 + Math.random() * 0.55;
            const px =
              (1 - tPos) * (1 - tPos) * streamStartX +
              2 * (1 - tPos) * tPos * midX +
              tPos * tPos * impactX;
            const py =
              (1 - tPos) * (1 - tPos) * streamStartY +
              2 * (1 - tPos) * tPos * midY +
              tPos * tPos * streamEndY;
            spawnDroplet(
              px + (Math.random() - 0.5) * 14,
              py,
              (Math.random() - 0.5) * 55,
              80 + Math.random() * 140,
              2.5 + Math.random() * 3.5,
              0.45 + Math.random() * 0.35,
              'stream',
            );
          } else if (smoothLevel > 0.02) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            spawnDroplet(
              impactX + (Math.random() - 0.5) * 26,
              impactY - 2,
              dir * (45 + Math.random() * 150),
              -(150 + Math.random() * 230),
              3 + Math.random() * 4.5,
              0.55 + Math.random() * 0.4,
              'splash',
            );
          }
        }

        // Spawn expanding surface impact ripples
        rippleAccum += dt * (4.5 * smoothPour);
        if (rippleAccum >= 1 && smoothLevel > 0.02) {
          rippleAccum -= 1;
          ripples.push({
            x: impactX,
            y: impactY + 4,
            radiusX: 16,
            alpha: 0.72 * smoothPour,
          });
        }

        const baseHalfW = (width < 768 ? 11 : 15) * smoothPour;
        const steps = 28;
        const leftPts: { x: number; y: number }[] = [];
        const rightPts: { x: number; y: number }[] = [];

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const inv = 1 - t;
          const cx =
            inv * inv * streamStartX +
            2 * inv * t * midX +
            t * t * impactX;
          const cy =
            inv * inv * streamStartY +
            2 * inv * t * midY +
            t * t * streamEndY;

          const wobble =
            Math.sin(t * 14 - time * 18) * (1.8 * smoothPour) +
            Math.cos(t * 7 - time * 11) * (1.2 * smoothPour);
          const halfW = baseHalfW * (0.72 + t * 0.58) + wobble;

          const tx = 2 * inv * (midX - streamStartX) + 2 * t * (impactX - midX);
          const ty = 2 * inv * (midY - streamStartY) + 2 * t * (streamEndY - midY);
          const len = Math.hypot(tx, ty) || 1;
          const nx = -ty / len;
          const ny = tx / len;

          leftPts.push({ x: cx + nx * halfW, y: cy + ny * halfW });
          rightPts.push({ x: cx - nx * halfW, y: cy - ny * halfW });
        }

        const streamGrad = ctx.createLinearGradient(
          streamStartX,
          streamStartY,
          impactX,
          streamEndY,
        );
        streamGrad.addColorStop(0, '#ff8e1f');
        streamGrad.addColorStop(0.55, '#ff6b00');
        streamGrad.addColorStop(1, '#e65100');

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < leftPts.length; i++) {
          ctx.lineTo(leftPts[i].x, leftPts[i].y);
        }
        for (let i = rightPts.length - 1; i >= 0; i--) {
          ctx.lineTo(rightPts[i].x, rightPts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = streamGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(streamStartX, streamStartY, baseHalfW * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = '#ff8e1f';
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const inv = 1 - t;
          const cx =
            inv * inv * streamStartX +
            2 * inv * t * midX +
            t * t * impactX;
          const cy =
            inv * inv * streamStartY +
            2 * inv * t * midY +
            t * t * streamEndY;
          const hx = cx + Math.sin(t * 10 - time * 16) * 2.5 - baseHalfW * 0.22;
          if (i === 0) ctx.moveTo(hx, cy);
          else ctx.lineTo(hx, cy);
        }
        ctx.strokeStyle = 'rgba(255, 232, 185, 0.72)';
        ctx.lineWidth = Math.max(2, baseHalfW * 0.34);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // 2. DRAW RISING ORANGE LIQUID POOL & UNDULATING WAVES
      if (smoothLevel > 0.002) {
        const segmentW = 14;
        const cols = Math.ceil(width / segmentW) + 2;

        // Back wave layer (rich deeper orange for dimensional crest)
        ctx.beginPath();
        ctx.moveTo(0, height + 20);
        for (let i = 0; i <= cols; i++) {
          const x = i * segmentW;
          const wy =
            getWaveY(x + 90, baseSurfaceY - 8, time * 0.85, impactX, smoothPour * 0.6, waveAmp) +
            Math.sin(x * 0.011 - time * 1.9) * 8 * waveAmp;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(width + 20, height + 20);
        ctx.closePath();
        ctx.fillStyle = '#e85d04';
        ctx.fill();

        // Main foreground glossy citrus liquid pool
        const poolGrad = ctx.createLinearGradient(0, Math.max(0, baseSurfaceY - 40), 0, height);
        poolGrad.addColorStop(0, '#ff8017');
        poolGrad.addColorStop(0.22, '#ff6b00');
        poolGrad.addColorStop(1, '#f05a00');

        ctx.beginPath();
        ctx.moveTo(0, height + 20);
        const crestPoints: { x: number; y: number }[] = [];
        for (let i = 0; i <= cols; i++) {
          const x = i * segmentW;
          const wy = getWaveY(x, baseSurfaceY, time, impactX, smoothPour, waveAmp);
          crestPoints.push({ x, y: wy });
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(width + 20, height + 20);
        ctx.closePath();
        ctx.fillStyle = poolGrad;
        ctx.fill();

        // Luminous wave crest rim highlight
        ctx.beginPath();
        crestPoints.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.strokeStyle = 'rgba(255, 214, 153, 0.78)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Subtle effervescent citrus bubbles rising inside the pool
        bubbleAccum += dt * (smoothLevel * 14);
        while (bubbleAccum >= 1) {
          bubbleAccum -= 1;
          if (baseSurfaceY < height - 30) {
            spawnDroplet(
              Math.random() * width,
              height - Math.random() * Math.max(10, (height - baseSurfaceY) * 0.75),
              (Math.random() - 0.5) * 14,
              -(28 + Math.random() * 48),
              2 + Math.random() * 4,
              0.9 + Math.random() * 0.9,
              'bubble',
            );
          }
        }
      }

      // 3. DRAW IMPACT RIPPLES AT THE POOL SURFACE
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radiusX += dt * 115;
        r.alpha -= dt * 1.1;
        r.y = getWaveY(r.x, baseSurfaceY, time, impactX, smoothPour, waveAmp) + 4;
        if (r.alpha <= 0 || baseSurfaceY < 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(255, 224, 178, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.radiusX, r.radiusX * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. UPDATE & DRAW SPLASH DROPLETS & BUBBLES
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          droplets.splice(i, 1);
          continue;
        }

        if (d.kind === 'bubble') {
          d.x += d.vx * dt + Math.sin(time * 5 + i) * 10 * dt;
          d.y += d.vy * dt;
          const fade = 1 - d.life / d.maxLife;
          if (d.y < baseSurfaceY + 8) {
            droplets.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(255, 220, 170, ${(0.28 * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          d.vy += 680 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          const fade = 1 - Math.pow(d.life / d.maxLife, 1.8);

          ctx.fillStyle = `rgba(255, 136, 28, ${fade.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 240, 210, ${(fade * 0.75).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x - d.radius * 0.28, d.y - d.radius * 0.28, d.radius * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [scrollProgressRef, spoutRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-30"
      aria-hidden="true"
    />
  );
}
