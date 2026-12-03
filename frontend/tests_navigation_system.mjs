import { ROUTE_PARENT_MAP, getInAppHistory, recordRouteVisit, getLogicalParentRoute, safeBack } from './utils/navigation.js';

let mockLocation = { pathname: '/dashboard' };
let mockSessionStorage = {};

global.window = {
  location: mockLocation
};

global.sessionStorage = {
  getItem: (k) => mockSessionStorage[k] || null,
  setItem: (k, v) => { mockSessionStorage[k] = v; },
  removeItem: (k) => { delete mockSessionStorage[k]; },
  clear: () => { mockSessionStorage = {}; }
};

console.log('🧭 RUNNING EXPENSY GLOBAL NAVIGATION & BACK-BUTTON SYSTEM TESTS...\n');

// Test 1: Logical Parent Mapping Integrity
console.log('📍 Test 1: Logical Parent Mapping Integrity');
const testCases = [
  ['/chat', '/dashboard'],
  ['/analytics', '/dashboard'],
  ['/profile', '/dashboard'],
  ['/profile/details', '/profile'],
  ['/developer-access', '/dashboard'],
  ['/developer-access/registered-accounts', '/developer-access'],
  ['/developer-access/registered-accounts/details', '/developer-access/registered-accounts'],
  ['/theme-settings/app-theme', '/theme-settings'],
  ['/theme-settings/app-ui', '/theme-settings'],
  ['/privacy', '/privacy-center'],
  ['/privacy-center', '/dashboard'],
  ['/expense-details', '/expenses'],
  ['/loan-details', '/loans'],
];

for (const [route, expectedParent] of testCases) {
  const resolved = getLogicalParentRoute(route);
  if (resolved !== expectedParent) {
    throw new Error(`Parent resolution mismatch for ${route}: expected ${expectedParent}, got ${resolved}`);
  }
}
console.log('  ✅ [PASS] All critical route parent mappings accurately resolved');

// Test 2: In-App History Stack Tracking
console.log('\n📚 Test 2: In-App History Stack Tracking');
mockSessionStorage = {};
recordRouteVisit('/dashboard');
recordRouteVisit('/dashboard'); // Duplicate check
recordRouteVisit('/expenses');
recordRouteVisit('/chat');

let history = getInAppHistory();
if (history.length !== 3 || history[0] !== '/dashboard' || history[1] !== '/expenses' || history[2] !== '/chat') {
  throw new Error('History stack tracking failed: ' + JSON.stringify(history));
}
console.log('  ✅ [PASS] History stack records sequentially and deduplicates duplicates');

// Test 3: Back Navigation with Real In-App History
console.log('\n🔙 Test 3: Back Navigation with Real In-App History');
let pushedRoute = null;
const mockRouter = {
  push: (route) => { pushedRoute = route; }
};

// Current page is /chat, previous is /expenses
window.location.pathname = '/chat';
safeBack(mockRouter);
if (pushedRoute !== '/expenses') {
  throw new Error(`Expected back navigation to /expenses, got ${pushedRoute}`);
}
console.log('  ✅ [PASS] Back button navigates to exact previous in-app route (/expenses)');

// Current page is /expenses, previous is /dashboard
window.location.pathname = '/expenses';
safeBack(mockRouter);
if (pushedRoute !== '/dashboard') {
  throw new Error(`Expected back navigation to /dashboard, got ${pushedRoute}`);
}
console.log('  ✅ [PASS] Back button navigates to top-level hub (/dashboard)');

// Test 4: Direct URL Visit Safe Fallback (Empty History)
console.log('\n🛡️ Test 4: Direct URL Visit Safe Fallback');
mockSessionStorage = {};
window.location.pathname = '/chat';
safeBack(mockRouter, '/dashboard');
if (pushedRoute !== '/dashboard') {
  throw new Error(`Expected safe fallback to /dashboard, got ${pushedRoute}`);
}
console.log('  ✅ [PASS] Direct URL visit to /chat safely falls back to /dashboard');

window.location.pathname = '/profile/details';
safeBack(mockRouter);
if (pushedRoute !== '/profile') {
  throw new Error(`Expected safe fallback to /profile, got ${pushedRoute}`);
}
console.log('  ✅ [PASS] Direct visit to /profile/details safely falls back to /profile');

console.log('\n=================================================');
console.log('🎉 ALL EXPENSY GLOBAL NAVIGATION TESTS PASSED 100%');
console.log('=================================================');
