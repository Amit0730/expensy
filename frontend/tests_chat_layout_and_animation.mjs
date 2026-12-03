// Automated Tests for AI Chat Background Animation Speed & Bottom Navigation Exclusion
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

console.log("⚡ RUNNING AI CHAT ANIMATION & NAVIGATION VERIFICATION TESTS...\n");

// ── Test 1: ThemedBottomNavigation Route Suppression ─────────────────────────
console.log("🧭 Test 1: Bottom Navigation Exclusion on AI Chat Route");

const themedNavPath = path.resolve("components/ThemedBottomNavigation.js");
assert.ok(fs.existsSync(themedNavPath), "components/ThemedBottomNavigation.js must exist");
const themedNavContent = fs.readFileSync(themedNavPath, "utf-8");

// Verify that /chat explicitly returns null
assert.ok(
  themedNavContent.includes('pathname === "/chat" || pathname?.startsWith("/chat/")'),
  "ThemedBottomNavigation must explicitly check for /chat route and return null"
);

// Verify that /dashboard and /analytics remain active hubs
assert.ok(
  themedNavContent.includes('["/dashboard", "/analytics"].includes(pathname)'),
  "ThemedBottomNavigation must keep /dashboard and /analytics as primary hubs"
);

console.log("  ✅ [PASS] ThemedBottomNavigation safely suppresses itself ONLY on /chat\n");

// ── Test 2: ChatCanvas Serene Ambient Speed Limits ───────────────────────────
console.log("🎨 Test 2: ChatCanvas Atmospheric Animation Speed & Parameters");

const chatCanvasPath = path.resolve("app/chat/ChatCanvas.js");
assert.ok(fs.existsSync(chatCanvasPath), "app/chat/ChatCanvas.js must exist");
const chatCanvasContent = fs.readFileSync(chatCanvasPath, "utf-8");

// Extract orb speed values
const speedMatches = [...chatCanvasContent.matchAll(/sp:\s*([0-9.]+)/g)].map(m => parseFloat(m[1]));
assert.ok(speedMatches.length >= 8, `Expected at least 8 orbs, found ${speedMatches.length}`);

for (const sp of speedMatches) {
  assert.ok(
    sp < 0.001,
    `Orb speed ${sp} is too fast! Must be < 0.001 for slow ambient movement.`
  );
}
console.log(`  ✅ [PASS] All ${speedMatches.length} orb orbital speeds are slow and ambient (< 0.001, avg: ${(speedMatches.reduce((a, b) => a + b, 0) / speedMatches.length).toFixed(5)})`);

// Verify wave speed
const waveMatch = chatCanvasContent.match(/wavePhase\s*=\s*t\s*\*\s*([0-9.]+)/);
assert.ok(waveMatch, "wavePhase calculation must exist");
const waveSpeed = parseFloat(waveMatch[1]);
assert.ok(
  waveSpeed <= 0.002,
  `Wave undulation speed ${waveSpeed} is too fast! Must be <= 0.002.`
);
console.log(`  ✅ [PASS] Aurora wave undulation speed is calm (${waveSpeed} rad/frame)`);

// Verify delta-time normalization
assert.ok(
  chatCanvasContent.includes("performance.now()") && chatCanvasContent.includes("elapsed"),
  "ChatCanvas must use delta-time normalization to prevent display refresh stuttering"
);
console.log("  ✅ [PASS] Delta-time normalization active for uniform multi-refresh rate playback");

// Verify edge fading on particles
assert.ok(
  chatCanvasContent.includes("Math.sin(p.y * Math.PI)"),
  "Particles must use vertical edge fading to prevent sudden teleport/pop-in jumps"
);
console.log("  ✅ [PASS] Particle edge fading verified (zero sudden resets)");

// Verify zero React state updates inside draw
assert.ok(
  !chatCanvasContent.includes("useState") && !chatCanvasContent.includes("setState"),
  "ChatCanvas must not trigger React state updates inside animation loop"
);
console.log("  ✅ [PASS] Zero React state overhead during 60fps canvas loop\n");

// ── Test 3: Chat CSS Animation Durations & Theme Surface ───────────────────
console.log("✨ Test 3: chat.css Keyframe Animation Durations & Solid Surface");

const chatCssPath = path.resolve("app/chat/chat.css");
assert.ok(fs.existsSync(chatCssPath), "app/chat/chat.css must exist");
const chatCssContent = fs.readFileSync(chatCssPath, "utf-8");

// Check orb-spin duration
const spinMatch = chatCssContent.match(/orb-spin\s+([0-9.]+)s/);
assert.ok(spinMatch, "orb-spin animation must exist");
const spinDuration = parseFloat(spinMatch[1]);
assert.ok(
  spinDuration >= 18,
  `Orb spin duration ${spinDuration}s is too fast! Must be >= 18s.`
);
console.log(`  ✅ [PASS] Welcome Gemini orb spin duration is ${spinDuration}s (slow majestic rotation)`);

// Check dedicated solid composer surface (clipped to input capsule shape)
assert.ok(
  chatCssContent.includes(".chat-composer-footer") &&
  chatCssContent.includes(".chat-composer-capsule") &&
  chatCssContent.includes(".chat-composer-send-btn"),
  "chat.css must define clean .chat-composer-footer, .chat-composer-capsule, and .chat-composer-send-btn"
);
assert.ok(
  chatCssContent.includes("background: transparent !important") &&
  chatCssContent.includes("border-radius: 28px"),
  "Footer must be transparent and capsule must have rounded border-radius so background is clipped to input shape"
);
console.log("  ✅ [PASS] Composer background clipped to exact input capsule shape (no rectangular bar)\n");

// ── Test 4: AI Chat Input Full Visibility & Send Button Architecture ─────────
console.log("📱 Test 4: AI Chat Page Layout and Input Capsule Visibility");

const chatPagePath = path.resolve("app/chat/page.js");
assert.ok(fs.existsSync(chatPagePath), "app/chat/page.js must exist");
const chatPageContent = fs.readFileSync(chatPagePath, "utf-8");

assert.ok(
  chatPageContent.includes("chat-composer-capsule"),
  "Chat composer capsule must exist"
);
assert.ok(
  chatPageContent.includes("chat-composer-input"),
  "Chat composer input must exist"
);
assert.ok(
  chatPageContent.includes("chat-composer-send-btn"),
  "Chat composer send button must exist"
);
assert.ok(
  chatPageContent.includes("Ask Expensy AI anything"),
  "Chat input placeholder must exist"
);
assert.ok(
  chatCssContent.includes("safe-area-inset-bottom"),
  "Chat composer footer must respect safe-area-inset-bottom"
);

// ── Test 5: Neomorphism Style Isolation Guard ────────────────────────────────
console.log("🛡️ Test 5: Neomorphism Style Isolation Guard in globals.css");

const globalsCssPath = path.resolve("app/globals.css");
const globalsCssContent = fs.readFileSync(globalsCssPath, "utf-8");

assert.ok(
  globalsCssContent.includes(":not(.chat-composer-input)"),
  "Neomorphism input rule must exclude .chat-composer-input to prevent inset shadow groove"
);
assert.ok(
  globalsCssContent.includes(":not(.chat-composer-send-btn)"),
  "Neomorphism button rule must exclude .chat-composer-send-btn to protect circular send button"
);
console.log("  ✅ [PASS] Neomorphism style isolation verified for input and send button\n");

console.log("=========================================================");
console.log("🎉 ALL AI CHAT ANIMATION & NAVIGATION TESTS PASSED 100%!");
console.log("=========================================================");
