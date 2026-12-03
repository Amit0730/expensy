# Expensy — Permanent Logic-First / Zero-Regression Engineering Rules

Refer to the full rules specification in [EXPENSY_ENGINEERING_RULES.md](file:///c:/Users/amitk/Desktop/Projects/ISA/expensy/EXPENSY_ENGINEERING_RULES.md).

## Core Directives for All Future Expensy Development

1. **LOGIC FIRST — UI SECOND**:
   - Never make changes merely to make a screenshot look right. Understand the data flow, permissions, state transitions, persistence, and edge cases before touching UI.
2. **NEVER PATCH SYMPTOMS**:
   - No arbitrary `setTimeout`, fake loading screens, hidden components, fake redirects, or mocked database responses. Always identify and resolve the ROOT CAUSE.
3. **DETERMINISTIC DATA FLOW & AUTHORITATIVE TRUTH**:
   - Every button/toggle must control real underlying functionality.
   - Maintain a single source of truth for accounts, subscriptions, developer status, expenses, and themes.
4. **STRICT USER ENTITLEMENT LOGIC**:
   - Accurately enforce Guest, Free, AI Smart, Full Premium, and Developer access using authenticated account records—never visual labels alone.
5. **REAL TIMEZONE & FINANCIAL MATHEMATICS**:
   - Use actual local timezones, real calendar boundaries, and deterministic math. Never assume "30 days flat" or hardcode numbers.
6. **IMMEDIATE PERFORMANCE (0ms UI RESPONSE)**:
   - Synchronous UI state updates + decoupled non-blocking background persistence.
   - Prevent re-render cascades, unnecessary Firebase reads/writes, and duplicate side effects.
7. **ACCOUNT ISOLATION & DATA SECURITY**:
   - User A data must NEVER leak to User B under any circumstances. Scope storage by UID.
8. **ZERO ACCIDENTAL REMOVAL**:
   - Always verify BEFORE vs AFTER. Never remove or hide existing analytics metrics, profile cards, settings, or developer tools.
9. **MANDATORY MINI-AUDIT & TEST CHECKLIST**:
   - Test functionality, opposite state, refresh, logout/login, mobile & desktop viewports, slow network, console errors, and regression before considering any task "DONE".
