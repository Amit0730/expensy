"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";
import { prefersReducedMotion } from "../utils/motion";

/**
 * 🌊 Realistic 3D Shallow Water & Liquid Glass Physics Simulation
 * 
 * Physical Metaphor:
 * - The device screen behaves like a shallow, transparent glass tray holding water.
 * - Real-world gravity vector continuously acts on the fluid mass.
 * - Tilting the device (roll/pitch) shifts the gravitational equilibrium toward the low side.
 * - Discrete shallow-water wave equation (64 coupled spring-damper columns) simulates
 *   fluid inertia, viscosity, surface tension, wave propagation, overshoot, and calm settling.
 * - Accelerometer / devicemotion captures physical shake acceleration and generates turbulence.
 * - Localized touch & pointer interactions emit expanding capillary ripple wavefronts.
 * - Multi-layer optical rendering: transparent volumetric depth, wall contact meniscus,
 *   subsurface caustic shimmers, and specular surface tension light rims.
 * - 60 FPS hardware acceleration outside React render loop with zero UI interference.
 */
export default function LiveWaterBackground() {
  const canvasRef = useRef(null);
  const { themeMode, headingColor } = useTheme();

  const themeRef = useRef({ themeMode, headingColor });
  useEffect(() => {
    themeRef.current = { themeMode, headingColor };
  }, [themeMode, headingColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (prefersReducedMotion()) {
      return; // Respect accessibility reduced motion preference
    }

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId = null;
    let isRunning = true;

    // Viewport dimensions
    let width = window.innerWidth;
    let height = window.innerHeight;

    const handleResize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });

    // ── 1. Discrete Shallow Water Wave Mesh (64 Coupled Columns) ──────────────
    const NUM_NODES = 64;
    const nodes = [];
    const baseLiquidHeightRatio = 0.58; // Natural liquid baseline (~58% screen height)

    for (let i = 0; i < NUM_NODES; i++) {
      nodes.push({
        x: (width * i) / (NUM_NODES - 1),
        y: height * baseLiquidHeightRatio,
        targetY: height * baseLiquidHeightRatio,
        vy: 0,
      });
    }

    // Physical Constants
    const SPRING_CONSTANT = 0.024; // Elastic restoring tension toward gravity equilibrium
    const DAMPING = 0.942;         // Viscous fluid damping (settles naturally to calm water)
    const SPREAD = 0.24;           // Wave propagation velocity across adjacent columns

    // ── 2. Real-World Gravity Vector & Orientation Physics ───────────────────
    let rawGamma = 0; // Roll angle (left/right tilt) in degrees
    let rawBeta = 0;  // Pitch angle (forward/back tilt) in degrees
    let smoothTiltAngle = 0; // Filtered surface tilt angle (radians)
    let prevTiltAngle = 0;
    let angularVelocity = 0;
    let smoothPitchOffset = 0;
    let hasSensorInput = false;

    // Accelerometer shake detection
    let lastAccel = { x: 0, y: 0, z: 0 };
    let shakeEnergy = 0;

    const handleDeviceOrientation = (e) => {
      if (e.gamma !== null && e.beta !== null) {
        hasSensorInput = true;

        // Screen rotation compensation (Portrait vs Landscape)
        const screenAngle = (window.screen?.orientation?.angle || window.orientation || 0) * (Math.PI / 180);
        let g = e.gamma;
        let b = e.beta;

        if (screenAngle !== 0) {
          const cosA = Math.cos(screenAngle);
          const sinA = Math.sin(screenAngle);
          const rotG = g * cosA - b * sinA;
          const rotB = g * sinA + b * cosA;
          g = rotG;
          b = rotB;
        }

        // Clamp roll to [-65°, +65°] for realistic fluid stability
        rawGamma = Math.max(-65, Math.min(65, g));
        // Pitch: Natural upright hand holding position is ~38°
        const pitchDelta = b - 38;
        rawBeta = Math.max(-45, Math.min(45, pitchDelta));
      }
    };

    const handleDeviceMotion = (e) => {
      if (e.accelerationIncludingGravity) {
        const { x, y, z } = e.accelerationIncludingGravity;
        const dx = (x || 0) - lastAccel.x;
        const dy = (y || 0) - lastAccel.y;
        const dz = (z || 0) - lastAccel.z;
        lastAccel = { x: x || 0, y: y || 0, z: z || 0 };

        const deltaMag = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (deltaMag > 6.5) {
          // Physical shake detected: inject turbulent momentum into water columns
          shakeEnergy = Math.min(24, shakeEnergy + deltaMag * 1.2);
          for (let i = 0; i < NUM_NODES; i++) {
            nodes[i].vy += (Math.random() - 0.5) * deltaMag * 1.8;
          }
        }
      }
    };

    // Safe permission request for iOS Safari and mobile browsers
    const initSensors = async () => {
      if (typeof window !== "undefined") {
        if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
          try {
            const perm = await DeviceOrientationEvent.requestPermission();
            if (perm === "granted") {
              window.addEventListener("deviceorientation", handleDeviceOrientation, { passive: true });
              window.addEventListener("devicemotion", handleDeviceMotion, { passive: true });
            }
          } catch (_) {}
        } else if (typeof DeviceOrientationEvent !== "undefined") {
          window.addEventListener("deviceorientation", handleDeviceOrientation, { passive: true });
          window.addEventListener("devicemotion", handleDeviceMotion, { passive: true });
        }
      }
    };

    initSensors();

    // ── 3. Localized Capillary Ripples (Touch & Pointer) ───────────────────────
    const ripples = [];
    const addCapillaryRipple = (cx, cy, intensity = 1.0) => {
      if (ripples.length >= 6) ripples.shift();
      ripples.push({
        x: cx,
        y: cy,
        radius: 2,
        maxRadius: Math.min(width, height) * 0.40,
        alpha: 0.75 * intensity,
        speed: 3.8 * intensity,
      });

      // Distribute hydrodynamic impulse into nearby surface nodes
      const normX = Math.max(0, Math.min(width, cx));
      const colIdx = Math.round((normX / width) * (NUM_NODES - 1));
      if (nodes[colIdx]) {
        nodes[colIdx].vy += 16 * intensity;
        if (colIdx > 0) nodes[colIdx - 1].vy += 10 * intensity;
        if (colIdx < NUM_NODES - 1) nodes[colIdx + 1].vy += 10 * intensity;
      }
    };

    let lastPointerTime = 0;
    const handlePointerMove = (e) => {
      const now = performance.now();
      const cx = e.touches ? e.touches[0]?.clientX : e.clientX;
      const cy = e.touches ? e.touches[0]?.clientY : e.clientY;
      if (cx === undefined || cy === undefined) return;

      // On desktop, mouse position simulates container tilt
      if (!hasSensorInput) {
        const normX = (cx / width - 0.5) * 2;
        const normY = (cy / height - 0.5) * 2;
        rawGamma = normX * 28; // Up to 28° roll
        rawBeta = normY * 18;  // Up to 18° pitch
      }

      // Splash ripples when moving across the liquid surface
      if (now - lastPointerTime > 100) {
        lastPointerTime = now;
        const nodeIdx = Math.round((cx / width) * (NUM_NODES - 1));
        const currentSurfaceY = nodes[nodeIdx]?.y || height * baseLiquidHeightRatio;
        if (Math.abs(cy - currentSurfaceY) < 130) {
          addCapillaryRipple(cx, cy, 0.7);
        }
      }
    };

    const handlePointerDown = (e) => {
      const cx = e.touches ? e.touches[0]?.clientX : e.clientX;
      const cy = e.touches ? e.touches[0]?.clientY : e.clientY;
      if (cx !== undefined && cy !== undefined) {
        addCapillaryRipple(cx, cy, 1.3);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("touchstart", handlePointerDown, { passive: true });

    // Background tab visibility optimization
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isRunning = false;
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      } else {
        if (!isRunning) {
          isRunning = true;
          renderLoop();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Color conversion helper
    const hexToRgb = (hex, fallback = { r: 16, g: 185, b: 129 }) => {
      if (!hex || typeof hex !== "string" || !hex.startsWith("#")) return fallback;
      const clean = hex.replace("#", "");
      if (clean.length === 3) {
        return {
          r: parseInt(clean[0] + clean[0], 16) || fallback.r,
          g: parseInt(clean[1] + clean[1], 16) || fallback.g,
          b: parseInt(clean[2] + clean[2], 16) || fallback.b,
        };
      }
      if (clean.length === 6) {
        return {
          r: parseInt(clean.slice(0, 2), 16) || fallback.r,
          g: parseInt(clean.slice(2, 4), 16) || fallback.g,
          b: parseInt(clean.slice(4, 6), 16) || fallback.b,
        };
      }
      return fallback;
    };

    // ── 4. Main Physics Integration & Optical Render Loop ────────────────────
    let time = 0;
    let lastFrameTime = 0;
    const TARGET_FRAME_MS = 1000 / 60; // 60 FPS target

    const renderLoop = (timestamp = 0) => {
      if (!isRunning) return;
      animationFrameId = requestAnimationFrame(renderLoop);

      const elapsed = timestamp - lastFrameTime;
      if (elapsed < TARGET_FRAME_MS - 2) {
        return;
      }
      lastFrameTime = timestamp;

      time += 0.015;

      // Decay shake energy
      shakeEnergy *= 0.92;

      // ── A. Filter Gravity Vector with Damped Inertia ────────────────────────
      // Invert roll so tilting left causes water to pool on the low (left) side
      const targetAngle = -(rawGamma * Math.PI) / 180;
      smoothTiltAngle += (targetAngle - smoothTiltAngle) * 0.07;

      // Angular acceleration creates fluid inertia slosh waves
      angularVelocity = smoothTiltAngle - prevTiltAngle;
      prevTiltAngle = smoothTiltAngle;

      const targetPitch = (rawBeta / 45) * (height * 0.065);
      smoothPitchOffset += (targetPitch - smoothPitchOffset) * 0.055;

      const baseCenterY = height * baseLiquidHeightRatio + smoothPitchOffset;
      const halfW = width / 2;

      // ── B. Integrate Shallow Water Physics Columns ──────────────────────────
      for (let i = 0; i < NUM_NODES; i++) {
        const node = nodes[i];
        node.x = (width * i) / (NUM_NODES - 1);

        // Geometrical tilt equilibrium relative to container center
        const dxFromCenter = node.x - halfW;
        const tiltDisplacement = Math.tan(smoothTiltAngle) * dxFromCenter;

        // Subtle organic capillary micro-undulation
        const microWave =
          Math.sin(time * 1.6 + i * 0.28) * 1.8 +
          Math.cos(time * 0.8 - i * 0.18) * 1.2;

        node.targetY = baseCenterY + tiltDisplacement + microWave;

        // Physical inertial slosh force proportional to angular acceleration
        const sloshImpulse = -angularVelocity * dxFromCenter * 0.85;

        // Hooke's restoring spring force toward gravity equilibrium
        const springForce = (node.targetY - node.y) * SPRING_CONSTANT;

        // Velocity integration + viscosity damping
        node.vy = (node.vy + springForce + sloshImpulse) * DAMPING;
        node.y += node.vy;
      }

      // Multi-pass wave dispersion (Shallow Water Wave Equation - optimized 2 passes)
      const leftDeltas = new Float32Array(NUM_NODES);
      const rightDeltas = new Float32Array(NUM_NODES);

      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < NUM_NODES; i++) {
          if (i > 0) {
            leftDeltas[i] = SPREAD * (nodes[i].y - nodes[i - 1].y);
            nodes[i - 1].vy += leftDeltas[i];
          }
          if (i < NUM_NODES - 1) {
            rightDeltas[i] = SPREAD * (nodes[i].y - nodes[i + 1].y);
            nodes[i + 1].vy += rightDeltas[i];
          }
        }
        for (let i = 0; i < NUM_NODES; i++) {
          if (i > 0) nodes[i - 1].y += leftDeltas[i];
          if (i < NUM_NODES - 1) nodes[i + 1].y += rightDeltas[i];
        }
      }

      // ── C. Render Physical Liquid Glass Optics ──────────────────────────────
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current.themeMode === "dark";
      const accent = hexToRgb(
        themeRef.current.headingColor,
        isDark ? { r: 99, g: 102, b: 241 } : { r: 16, g: 185, b: 129 }
      );

      // ── LAYER 1: Deep Volumetric Shallow Water Body ─────────────────────────
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, nodes[0].y);

      // Smooth spline interpolation through wave nodes
      for (let i = 0; i < NUM_NODES - 1; i++) {
        const curr = nodes[i];
        const next = nodes[i + 1];
        const mx = (curr.x + next.x) / 2;
        const my = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
      }

      ctx.lineTo(width, nodes[NUM_NODES - 1].y);
      ctx.lineTo(width, height);
      ctx.closePath();

      // Deep volumetric fluid gradient following tilt direction
      const fluidGrad = ctx.createLinearGradient(
        halfW + Math.sin(smoothTiltAngle) * 90,
        baseCenterY - 50,
        halfW - Math.sin(smoothTiltAngle) * 90,
        height
      );

      if (isDark) {
        fluidGrad.addColorStop(0, `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.16)`);
        fluidGrad.addColorStop(0.35, "rgba(14, 165, 233, 0.11)");
        fluidGrad.addColorStop(0.75, "rgba(6, 78, 59, 0.08)");
        fluidGrad.addColorStop(1, "rgba(2, 6, 23, 0.42)");
      } else {
        fluidGrad.addColorStop(0, `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.12)`);
        fluidGrad.addColorStop(0.35, "rgba(14, 165, 233, 0.07)");
        fluidGrad.addColorStop(0.75, "rgba(16, 185, 129, 0.05)");
        fluidGrad.addColorStop(1, "rgba(241, 245, 249, 0.32)");
      }

      ctx.fillStyle = fluidGrad;
      ctx.fill();
      ctx.restore();

      // ── LAYER 2: Subsurface Caustic Parallax Wave (3D Depth) ─────────────────
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, nodes[0].y + 12);

      for (let i = 0; i < NUM_NODES - 1; i++) {
        const curr = nodes[i];
        const next = nodes[i + 1];
        const mx = (curr.x + next.x) / 2;
        const my = (curr.y + next.y) / 2 + 12 + Math.sin(time * 1.3 + i * 0.35) * 2.5;
        ctx.quadraticCurveTo(curr.x, curr.y + 12, mx, my);
      }

      ctx.lineTo(width, nodes[NUM_NODES - 1].y + 12);
      ctx.lineTo(width, height);
      ctx.closePath();

      const causticGrad = ctx.createLinearGradient(0, baseCenterY, 0, height);
      if (isDark) {
        causticGrad.addColorStop(0, "rgba(14, 165, 233, 0.07)");
        causticGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        causticGrad.addColorStop(0, "rgba(14, 165, 233, 0.05)");
        causticGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = causticGrad;
      ctx.fill();
      ctx.restore();

      // ── LAYER 3: Luminous Glass-Liquid Specular Crest & Surface Tension ─────
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);

      for (let i = 0; i < NUM_NODES - 1; i++) {
        const curr = nodes[i];
        const next = nodes[i + 1];
        const mx = (curr.x + next.x) / 2;
        const my = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
      }
      ctx.lineTo(nodes[NUM_NODES - 1].x, nodes[NUM_NODES - 1].y);

      // GPU-friendly glow line (wide subtle stroke instead of CPU-blocking shadowBlur)
      ctx.lineWidth = isDark ? 4.0 : 4.5;
      ctx.strokeStyle = isDark
        ? "rgba(14, 165, 233, 0.25)"
        : "rgba(255, 255, 255, 0.40)";
      ctx.stroke();

      // Primary Specular Surface Tension Rim (Crisp, luminous light reflection)
      ctx.lineWidth = isDark ? 1.8 : 2.0;
      ctx.strokeStyle = isDark
        ? `rgba(255, 255, 255, 0.60)`
        : `rgba(255, 255, 255, 0.85)`;
      ctx.stroke();

      // Secondary fine crest line for glass-like optical precision
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = isDark
        ? `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.55)`
        : `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.40)`;
      ctx.stroke();
      ctx.restore();

      // ── LAYER 4: Glass Container Wall Meniscus & Light Refraction ───────────
      ctx.save();
      const leftMeniscusY = nodes[0].y;
      const leftGlassGrad = ctx.createLinearGradient(0, leftMeniscusY - 35, 24, leftMeniscusY + 35);
      leftGlassGrad.addColorStop(0, isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.45)");
      leftGlassGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = leftGlassGrad;
      ctx.fillRect(0, Math.max(0, leftMeniscusY - 35), 18, 70);

      const rightMeniscusY = nodes[NUM_NODES - 1].y;
      const rightGlassGrad = ctx.createLinearGradient(width, rightMeniscusY - 35, width - 24, rightMeniscusY + 35);
      rightGlassGrad.addColorStop(0, isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.45)");
      rightGlassGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = rightGlassGrad;
      ctx.fillRect(width - 18, Math.max(0, rightMeniscusY - 35), 18, 70);
      ctx.restore();

      // ── LAYER 5: Localized Capillary Ripples (Touch / Pointer) ───────────────
      for (let k = ripples.length - 1; k >= 0; k--) {
        const rp = ripples[k];
        rp.radius += rp.speed;
        rp.alpha *= 0.955; // Exponential dissipation

        if (rp.alpha < 0.015 || rp.radius >= rp.maxRadius) {
          ripples.splice(k, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(1, 2.8 * (1 - rp.radius / rp.maxRadius));
        ctx.strokeStyle = isDark
          ? `rgba(${accent.r}, ${accent.g}, ${accent.b}, ${rp.alpha * 0.45})`
          : `rgba(255, 255, 255, ${rp.alpha * 0.80})`;
        ctx.stroke();

        // Inner harmonic refraction ring
        if (rp.radius > 16) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius * 0.65, 0, Math.PI * 2);
          ctx.lineWidth = 1.0;
          ctx.strokeStyle = isDark
            ? `rgba(14, 165, 233, ${rp.alpha * 0.22})`
            : `rgba(14, 165, 233, ${rp.alpha * 0.35})`;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    renderLoop();

    // ── 5. Complete Resource & Event Cleanup ──────────────────────────────────
    return () => {
      isRunning = false;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("deviceorientation", handleDeviceOrientation);
      window.removeEventListener("devicemotion", handleDeviceMotion);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        display: "block",
        transform: "translateZ(0)",
        willChange: "transform",
      }}
    />
  );
}

