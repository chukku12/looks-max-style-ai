

# Plan: Move Battle to Bottom Nav, Profile to Top-Right

## Changes

### 1. `src/components/BottomNav.tsx`
- Replace the Profile tab with Outfit Battle (`/outfit-battle`, `Swords` icon, label "Battle")

### 2. `src/components/AppLayout.tsx`
- Add a top header bar with a Profile icon button (avatar/user icon) in the top-right corner that navigates to `/profile`

### 3. No routing changes needed — all routes already exist

| File | Change |
|------|--------|
| `src/components/BottomNav.tsx` | Replace Profile tab with Battle tab (Swords icon) |
| `src/components/AppLayout.tsx` | Add fixed top-right Profile icon button linking to `/profile` |

