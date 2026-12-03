'use client';
import { useEffect, useRef } from 'react';

/**
 * ChatCanvas — Ultra-vibrant 3D fluid ambient light, aurora waves & particle background.
 * Delivers deep, unmistakable 3D depth and luminous motion across both Light and Dark themes.
 */
export default function ChatCanvas({ isDark = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let t = 0;
    let lastTime = performance.now();

    // Serene, slow-drifting 3D orbital light spheres (~5x slower, gentle atmospheric nebulae)
    const orbs = [
      { bx: 0.15, by: 0.18, r: 0.48, col: [99,  102, 241], sp: 0.00045, ox: 0.22, oy: 0.25, ph: 0.0  }, // Royal Indigo
      { bx: 0.85, by: 0.22, r: 0.44, col: [168, 85,  247], sp: 0.00052, ox: 0.24, oy: 0.22, ph: 1.2  }, // Electric Purple
      { bx: 0.50, by: 0.48, r: 0.42, col: [6,   182, 212], sp: 0.00038, ox: 0.26, oy: 0.26, ph: 2.5  }, // Vivid Cyan
      { bx: 0.12, by: 0.78, r: 0.45, col: [16,  185, 129], sp: 0.00048, ox: 0.21, oy: 0.28, ph: 0.8  }, // Emerald
      { bx: 0.88, by: 0.76, r: 0.42, col: [236, 72,  153], sp: 0.00055, ox: 0.25, oy: 0.20, ph: 3.7  }, // Neon Pink
      { bx: 0.35, by: 0.88, r: 0.40, col: [245, 158, 11 ], sp: 0.00042, ox: 0.23, oy: 0.24, ph: 2.0  }, // Warm Amber
      { bx: 0.72, by: 0.52, r: 0.38, col: [59,  130, 246], sp: 0.00050, ox: 0.22, oy: 0.26, ph: 4.3  }, // Bright Blue
      { bx: 0.52, by: 0.12, r: 0.40, col: [217, 70,  239], sp: 0.00040, ox: 0.28, oy: 0.22, ph: 5.1  }, // Fuchsia
    ];

    // Floating shimmer stars & particles with slow, serene upward drift
    const particles = Array.from({ length: 32 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 2.5 + 1.2,
      vx: (Math.random() - 0.5) * 0.00010,
      vy: -(Math.random() * 0.00012 + 0.00006),
      alpha: Math.random() * 0.5 + 0.3,
      colIndex: Math.floor(Math.random() * orbs.length)
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    }

    resize();
    window.addEventListener('resize', resize);

    function draw(now) {
      // Smooth delta-time normalization prevents stuttering across refresh rates
      const currentTime = now || performance.now();
      const elapsed = currentTime - lastTime;
      lastTime = currentTime;
      const dt = Math.min(Math.max(elapsed / 16.667, 0.5), 2.0);
      t += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.width / dpr;
      const H = canvas.height / dpr;
      if (!W || !H) { animId = requestAnimationFrame(draw); return; }

      ctx.save();
      ctx.scale(dpr, dpr);

      const minDim = Math.min(W, H);

      if (isDark) {
        // ── DARK MODE (Deep cosmic glow, slow ambient nebula) ────────────────
        ctx.globalCompositeOperation = 'source-over';
        const bgGradDark = ctx.createLinearGradient(0, 0, W, H);
        bgGradDark.addColorStop(0, '#03050c');
        bgGradDark.addColorStop(0.5, '#080b1e');
        bgGradDark.addColorStop(1, '#040612');
        ctx.fillStyle = bgGradDark;
        ctx.fillRect(0, 0, W, H);

        // Additive glowing orbs with calm, slow breathing
        ctx.globalCompositeOperation = 'screen';

        for (const o of orbs) {
          const tt = t * o.sp + o.ph;
          const px = (o.bx + Math.sin(tt * 1.1) * o.ox + Math.cos(tt * 0.6) * o.ox * 0.42) * W;
          const py = (o.by + Math.cos(tt * 0.9) * o.oy + Math.sin(tt * 0.7) * o.oy * 0.55) * H;
          // Very gentle, slow breathing pulsation
          const pulseFactor = 1 + Math.sin(tt * 0.45 + o.ph) * 0.10;
          const radius = o.r * minDim * pulseFactor * 1.5;
          const [r, g, b] = o.col;

          const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
          grad.addColorStop(0,    `rgba(${r},${g},${b},0.90)`);
          grad.addColorStop(0.40, `rgba(${r},${g},${b},0.50)`);
          grad.addColorStop(0.75, `rgba(${r},${g},${b},0.18)`);
          grad.addColorStop(1,    `rgba(${r},${g},${b},0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Calm, slow-undulating Aurora Wave ribbons (~8.5x slower)
        ctx.lineWidth = 1.4;
        for (let wave = 0; wave < 3; wave++) {
          ctx.beginPath();
          const wavePhase = t * 0.0014 + wave * 2.1;
          const baseWaveY = H * (0.3 + wave * 0.25);
          for (let x = 0; x <= W; x += 20) {
            const y = baseWaveY + Math.sin(x * 0.004 + wavePhase) * 35 + Math.cos(x * 0.0025 - wavePhase * 0.7) * 22;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(139, 92, 246, ${0.10 - wave * 0.025})`;
          ctx.stroke();
        }

        // Floating ambient particles with smooth edge-fading
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 0) { p.y += 1; p.x = Math.random(); }
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;

          // Smooth vertical edge fading prevents sudden teleport jumps
          const edgeFade = Math.sin(p.y * Math.PI);
          const [r, g, b] = orbs[p.colIndex].col;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha * edgeFade * 0.85})`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // ── LIGHT MODE (Soft radiant pastel ambient glow) ────────────────────
        ctx.globalCompositeOperation = 'source-over';
        const bgGradLight = ctx.createLinearGradient(0, 0, W, H);
        bgGradLight.addColorStop(0, '#e8edff'); // Soft radiant periwinkle
        bgGradLight.addColorStop(0.35, '#f3e8ff'); // Radiant lavender
        bgGradLight.addColorStop(0.70, '#e0f2fe'); // Soft sky cyan
        bgGradLight.addColorStop(1, '#fce7f3'); // Soft rose blush
        ctx.fillStyle = bgGradLight;
        ctx.fillRect(0, 0, W, H);

        // Vibrant 3D luminous ambient light spheres with slow breathing
        for (const o of orbs) {
          const tt = t * o.sp + o.ph;
          const px = (o.bx + Math.sin(tt * 1.1) * o.ox + Math.cos(tt * 0.6) * o.ox * 0.42) * W;
          const py = (o.by + Math.cos(tt * 0.9) * o.oy + Math.sin(tt * 0.7) * o.oy * 0.55) * H;
          const pulseFactor = 1 + Math.sin(tt * 0.45 + o.ph) * 0.10;
          const radius = o.r * minDim * pulseFactor * 1.6;
          const [r, g, b] = o.col;

          const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
          grad.addColorStop(0,    `rgba(${r},${g},${b},0.55)`);
          grad.addColorStop(0.35, `rgba(${r},${g},${b},0.35)`);
          grad.addColorStop(0.68, `rgba(${r},${g},${b},0.14)`);
          grad.addColorStop(1,    `rgba(${r},${g},${b},0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Luminous 3D Aurora Wave ribbons in Light Mode (~8.5x slower)
        ctx.lineWidth = 1.6;
        for (let wave = 0; wave < 3; wave++) {
          ctx.beginPath();
          const wavePhase = t * 0.0014 + wave * 2.1;
          const baseWaveY = H * (0.32 + wave * 0.22);
          for (let x = 0; x <= W; x += 20) {
            const y = baseWaveY + Math.sin(x * 0.004 + wavePhase) * 35 + Math.cos(x * 0.0025 - wavePhase * 0.7) * 22;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(99, 102, 241, ${0.14 - wave * 0.03})`;
          ctx.stroke();
        }

        // Floating ambient particles with smooth edge-fading
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < 0) { p.y += 1; p.x = Math.random(); }
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;

          const edgeFade = Math.sin(p.y * Math.PI);
          const [r, g, b] = orbs[p.colIndex].col;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha * edgeFade * 0.7})`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(draw);
    }

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
