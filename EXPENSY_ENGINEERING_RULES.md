# EXPENSY — LOGIC-FIRST / ZERO-REGRESSION ENGINEERING RULE

> **PERMANENT RULE FOR EXPENSY**  
> Every change, feature, bug fix, UI update, optimization, subscription change, authentication change, notification, animation, theme change, database change, or future development must follow the actual logic and requirements of the application.  
> **DO NOT make changes merely because they make the screenshot look right.**  
> The application must behave logically, consistently, predictably, smoothly, and according to the user's actual situation.

---

## 1. LOGIC FIRST — UI SECOND
Before changing anything, understand:
- What is this feature supposed to do?
- Who is allowed to use it?
- What data should it use?
- When should it activate?
- When should it stop?
- What should happen if data is missing?
- What should happen if the user is offline?
- What should happen if the user is logged out?
- What should happen if the user changes account?
- What should happen after app restart?
- What should happen after page refresh?
- What should happen after device restart?
- What should happen if the user rapidly clicks it?
- What should happen if the operation fails?
- What should happen if Firebase/network is slow?
- What should happen on mobile and desktop?

*Only after understanding the behavior should the UI be modified.*

---

## 2. NEVER PATCH SYMPTOMS
If something is broken, **FIND THE ROOT CAUSE**.
DO NOT:
- add `setTimeout()`
- add another loading screen
- hide the broken component
- force a redirect
- hardcode data
- hardcode a success message
- fake a database response
- reload the page
- recreate the component repeatedly
- add arbitrary delays
- suppress console errors
- disable functionality to hide a bug

---

## 3. EVERY FEATURE MUST HAVE A REAL DATA FLOW
Every feature must follow this deterministic flow:
```
USER ACTION
    ↓
VALIDATION
    ↓
APPLICATION LOGIC
    ↓
DATA OPERATION
    ↓
STATE UPDATE
    ↓
UI UPDATE
    ↓
PERSISTENCE / SYNC
```
- No UI elements whose underlying functionality doesn't exist.
- A button must actually perform the operation represented.
- A toggle must actually control the feature it claims to control.
- A badge must reflect the real authoritative account state.

---

## 4. SINGLE SOURCE OF TRUTH
Avoid multiple independent states representing the same thing.
- Membership / Subscription / Developer status: **ONE authoritative source**.
- Theme / Notifications / User profile / Expenses / Loans: **ONE authoritative source**.
- Defined caching hierarchy:
```
AUTHORITATIVE SOURCE OF TRUTH
    ↓
LOCAL PERSISTENCE CACHE
    ↓
UI STATE
```

---

## 5. USER TYPE LOGIC MUST ALWAYS BE CORRECT
Expensy accounts have distinct entitlements. Distinguish:
- **Guest** (Restricted, ephemeral local storage)
- **Normal / Free User** (Standard limits)
- **AI Smart User** (AI Smart limits)
- **Full Premium User** (Full premium limits & features)
- **Developer / Master Whitelist** (Unlimited testing privileges where intended)

*Never use visual labels as permission logic. Check actual authenticated account and authoritative data. Never display "Unlimited" or quota numbers unless calculated from real plan usage.*

---

## 6. BUSINESS RULES MUST BE DETERMINISTIC
Financial calculations must use real application data:
- **Total Net Worth** = assets + investments + included financial values - liabilities/debt
- **Monthly Spending** = actual transactions within the defined period
- **Budget Remaining** = budget - actual applicable spending
- **Safe-to-Spend** = actual Expensy algorithm based on defined financial rules
- **AI Recommendations** = actual user data + recommendation logic
- *No hardcoded values or filler numbers. Use logical empty states when data is missing.*

---

## 7. TIME-BASED FEATURES MUST USE REAL TIME LOGIC
For daily limits, monthly limits, notifications, recurring expenses, subscriptions, budgets, and forecasts:
- Account for user's **local timezone**.
- Account for exact **month lengths and leap years** (never assume 30 days flat).
- Respect calendar day boundaries (midnight, daylight saving where applicable).

---

## 8. STATE TRANSITIONS MUST BE LOGICAL
Define explicit, valid states:
`Draft → Validated → Saved → Persisted → Displayed`
- If saving fails: `Save Failed → User Informed → Data not falsely shown as persisted`.
- Never show success toasts before operations actually succeed.

---

## 9. NETWORK FAILURE MUST NOT BREAK THE UI
Assume Firebase/network requests can be slow, offline, interrupted, or duplicated:
- Fail gracefully.
- Never freeze the app, block navigation, show permanent loaders, or create duplicate records.
- Use optimistic local updates + background sync + rollback/error handling only when safe.

---

## 10. PERFORMANCE IS PART OF CORRECTNESS
Target: **Immediate UI response (< 16ms / 0ms where possible)**.
- Eliminate unnecessary Firebase reads/writes, component remounts, context recreation, and re-render cascades.
- Do not solve performance problems with artificial animations. Measure and eliminate the actual bottleneck.

---

## 11. NO DUPLICATE SIDE EFFECTS
Every listener, subscription, timer, observer, and notification schedule must have a controlled lifecycle:
`Mount → Register | Unmount → Cleanup`
- Never leak multiple Firebase snapshot listeners, interval timers, or duplicate notification schedules on re-render.

---

## 12. RESET MUST REALLY RESET
When resetting (e.g. Customization, Data, Filters):
- Actually remove wallpaper, active background state, localStorage, and IndexedDB data.
- After reset: Refresh must stay reset; logout must not resurrect old data; logging in as another user must never inherit previous customizations.

---

## 13. ACCOUNT ISOLATION (CRITICAL)
**User A's data must NEVER appear for User B.**
- Strictly scope expenses, loans, investments, profile photos, profile data, wallpapers, themes, AI chats, notification preferences, and subscriptions to user UID.
- Always verify: `User A logout → User B login (zero User A data) → User B logout → User A login (clean data returns)`.

---

## 14. AI CHAT MUST KNOW REAL USER DATA
- The AI advisor must derive context from the authenticated user's actual expenses, categories, budgets, loans, investments, subscriptions, and financial goals.
- Enforce chat quotas based on the user's actual tier.

---

## 15. BILL SCANNER COMPLETE PIPELINE
`Image → Scan / OCR → Extract → Validate → Normalize → Display Items → User Edits → User Confirms → Save Expense → Verify Persistence → Update Analytics`
- Show real errors on failure; no permanent skeleton loaders.

---

## 16. RESPONSIVE DESIGN MUST BE LOGICAL
- Must work flawlessly on small Android phones, large screens, tablets, and desktop browsers.
- Inspect scrolling, bottom navigation, floating FABs, bottom sheets, keyboard popups, safe areas, and touch targets (minimum 44x44px).

---

## 17. ANIMATIONS MUST REPRESENT REAL UI STATE
- Animations must communicate real actions (loading, success, scanning).
- Never animate merely to hide an unaddressed delay. Never block user interaction unnecessarily.

---

## 18. BACK BUTTON LOGICAL NAVIGATION
- `Current Page → Previous Logical In-App Page`.
- Respect in-app navigation stack, browser back, Android hardware back, and modal closes without circular navigation loops.

---

## 19. ACCESSIBILITY + USABILITY
- Clear labels, sufficient touch target sizing, visible disabled/error states, high-contrast readability in both light and dark modes.

---

## 20. SECURITY / PRIVACY
- Never trust frontend alone for authorization. Enforce security rules at backend/Firestore level.
- Never expose passwords, auth tokens, private API keys, or cross-tenant financial records.

---

## 21. REGRESSION TESTING CHECKLIST (EVERY CHANGE)
1. Test the feature itself.
2. Test the feature's opposite state.
3. Test page refresh.
4. Test navigation away and back.
5. Test logout/login.
6. Test account isolation with a different user.
7. Test mobile viewport.
8. Test desktop viewport.
9. Test slow network / offline simulation.
10. Test failure/error handling state.
11. Check console errors and unhandled rejections.
12. Check React warnings and duplicate keys.
13. Check duplicate listeners / memory leaks.
14. Check performance and responsiveness.
15. Verify existing features continue to work.

---

## 22. PRESERVE EXISTING FEATURES (ZERO ACCIDENTAL DELETION)
- Before editing: inspect and understand the full component/page structure.
- After editing: compare BEFORE vs AFTER to ensure no section, metric, card, or control was accidentally removed (especially on Analytics, Profile, Dashboard, AI Chat, Expenses, Settings, and Developer Access).

---

## 23. CHANGE ONLY WHAT IS NECESSARY
- Prefer small, controlled, tested, and reversible changes.
- Do not rewrite entire modules unless the architecture is fundamentally broken.

---

## 24. BEFORE EVERY MAJOR CHANGE
Inspect existing code, data flows, auth rules, dependencies, and side effects. Never assume behavior without checking the implementation.

---

## 25. AFTER EVERY CHANGE (MINI-AUDIT)
- **Functionality**: Does it actually work?
- **Logic**: Does it handle all valid and edge states?
- **Data**: Is the correct user's data used?
- **Permissions**: Is access governed by real account entitlements?
- **Performance**: Is response immediate and glitch-free?
- **UI & Responsiveness**: Is it visually correct on mobile & desktop?
- **Persistence**: Does it survive refresh, restart, and reboot?
- **Security**: Is unauthorized access impossible?
- **No Regression**: Did any existing feature break or disappear?

---

## 26. DEFINITION OF "DONE"
A feature is **DONE** only when:
```
REAL USER ACTION
+ REAL APPLICATION LOGIC
+ REAL DATA
+ CORRECT PERMISSIONS
+ CORRECT STATE
+ CORRECT PERSISTENCE
+ CORRECT ERROR HANDLING
+ GOOD PERFORMANCE (< 16ms)
+ RESPONSIVE UI
+ ZERO REGRESSIONS
```
*Never optimize for "looks fixed". Optimize for: Correct, Logical, Fast, Secure, Consistent, Predictable, Bug-Free, Glitch-Free, and Production-Ready.*
