

# Fix: "Add to Wardrobe" button hidden behind bottom navigation

## Problem
The Add Item modal slides up from the bottom with `z-50` and `pb-10` padding, but the bottom navigation bar is also `fixed` with `z-50`. The save button sits behind the nav bar and is not clickable.

## Solution
Two changes to `WardrobeAddModal.tsx`:
1. Increase the modal's z-index to `z-[60]` so it renders above the bottom nav
2. Increase bottom padding to `pb-24` to ensure the button is fully visible above the nav area

| File | Change |
|------|--------|
| `src/components/wardrobe/WardrobeAddModal.tsx` | Change outer div to `z-[60]`, inner div padding to `pb-24` |

