// frontend/tests_themed_bottom_nav.mjs
import { NAVIGATION_THEMES, getNavThemeTokens } from './utils/navigationThemes.js';
import { UI_STYLES, isValidUIStyle, DEFAULT_UI_STYLE } from './utils/uiStyles.js';
import fs from 'fs';
import path from 'path';

console.log('🧭 RUNNING EXPENSY DYNAMIC THEMED BOTTOM NAVIGATION SUITE...\n');

// ── Test 1: All 8 Design Languages Defined & Validated ───────────────────────
console.log('🎨 Test 1: Theme Definitions Coverage');
const expectedThemes = [
  'minimalism',
  'neomorphism',
  'glassmorphism',
  'claymorphism',
  'maximalism',
  'liquid_glass',
  'bento_grid',
  'spatial_ui'
];

for (const themeId of expectedThemes) {
  if (!NAVIGATION_THEMES[themeId]) {
    throw new Error(`Missing theme definition for: ${themeId}`);
  }
  if (!isValidUIStyle(themeId)) {
    throw new Error(`Theme ${themeId} is not recognized by uiStyles`);
  }
  
  const theme = NAVIGATION_THEMES[themeId];
  if (!theme.light || !theme.dark) {
    throw new Error(`Theme ${themeId} must define both light and dark token palettes`);
  }

  // Verify critical visual tokens exist
  const requiredTokens = [
    'navBackground', 'navBorder', 'navShadow', 'navRadius',
    'activeBg', 'activeBorder', 'activeColor',
    'inactiveColor', 'fabBg', 'fabShadow', 'fabWrapperBg'
  ];

  for (const token of requiredTokens) {
    if (!theme.light[token]) throw new Error(`Theme ${themeId} (light) missing token: ${token}`);
    if (!theme.dark[token]) throw new Error(`Theme ${themeId} (dark) missing token: ${token}`);
  }
  console.log(`  ✅ [PASS] ${theme.name} validated for Light and Dark modes`);
}

// ── Test 2: Dynamic Token Resolution & Fallbacks ─────────────────────────────
console.log('\n⚡ Test 2: Dynamic Token Resolution & Fallback Behavior');
const defaultTokens = getNavThemeTokens('unknown_random_theme', 'light');
if (defaultTokens.navBackground !== NAVIGATION_THEMES.minimalism.light.navBackground) {
  throw new Error('Fallback token resolution failed to default to minimalism');
}
console.log('  ✅ [PASS] Gracefully defaults unknown styles to Minimalism');

// Test Dark mode resolution
const darkNeomorphTokens = getNavThemeTokens('neomorphism', 'dark');
if (darkNeomorphTokens.navBackground !== '#141a24') {
  throw new Error(`Dark neomorphism background mismatch: got ${darkNeomorphTokens.navBackground}`);
}
console.log('  ✅ [PASS] Dark mode tokens resolve correctly for Neomorphism');

// Test Custom Wallpaper Translucency Adaptation
const wallpaperTokens = getNavThemeTokens('minimalism', 'light', true);
if (!wallpaperTokens.navBackdropFilter.includes('blur')) {
  throw new Error('Custom wallpaper adaptation failed to apply backdrop filter');
}
console.log('  ✅ [PASS] Wallpaper adaptation boosts translucency and blur correctly');

// ── Test 3: Navigation Destination & Active State Logic ──────────────────────
console.log('\n📍 Test 3: Navigation Destination Integrity & Active Tab Resolution');
const navItems = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Analytics', path: '/analytics' },
  { label: 'AI Chat', path: '/chat' }
];

const getIsActive = (pathname, itemPath) => {
  if (itemPath === "/dashboard") {
    return pathname === "/dashboard";
  }
  return pathname === itemPath || pathname?.startsWith(`${itemPath}/`);
};

// Route checks
if (!getIsActive('/dashboard', '/dashboard') || getIsActive('/dashboard', '/analytics') || getIsActive('/dashboard', '/chat')) {
  throw new Error('Dashboard route activation failed');
}
console.log('  ✅ [PASS] /dashboard resolves Home active exclusively');

if (!getIsActive('/analytics', '/analytics') || getIsActive('/analytics', '/dashboard') || getIsActive('/analytics', '/chat')) {
  throw new Error('Analytics route activation failed');
}
console.log('  ✅ [PASS] /analytics resolves Analytics active exclusively');

if (!getIsActive('/chat', '/chat') || getIsActive('/chat', '/dashboard') || getIsActive('/chat', '/analytics')) {
  throw new Error('AI Chat route activation failed');
}
console.log('  ✅ [PASS] /chat resolves AI Chat active exclusively');

// ── Test 4: Component & Re-export File Integrity ──────────────────────────────
console.log('\n📦 Test 4: Component Files & Re-export Integrity');
const bottomNavContent = fs.readFileSync(path.resolve('./components/BottomNavigation.js'), 'utf-8');
if (!bottomNavContent.includes('ThemedBottomNavigation')) {
  throw new Error('BottomNavigation.js does not re-export ThemedBottomNavigation');
}
console.log('  ✅ [PASS] BottomNavigation.js correctly re-exports ThemedBottomNavigation');

const themedNavContent = fs.readFileSync(path.resolve('./components/ThemedBottomNavigation.js'), 'utf-8');
if (!themedNavContent.includes('getNavThemeTokens') || !themedNavContent.includes('activeStyle')) {
  throw new Error('ThemedBottomNavigation does not consume theme tokens or activeStyle');
}
console.log('  ✅ [PASS] ThemedBottomNavigation integrates getNavThemeTokens and activeStyle');

console.log('\n=============================================================');
console.log('🎉 ALL EXPENSY DYNAMIC THEMED BOTTOM NAVIGATION TESTS PASSED!');
console.log('=============================================================');
