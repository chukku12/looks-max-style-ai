

# Plan: Auto-Detect Clothing Color from Photo Using AI

## Problem
The wardrobe add modal currently shows a manual color picker. The user wants the color to be automatically detected from the uploaded photo using AI, removing the need for manual color selection.

## Approach

### 1. Create a new edge function: `fashion-detect-color`
- Accepts a base64 image
- Sends it to Lovable AI (gemini-2.5-flash, which handles vision) with a prompt asking to identify the dominant clothing color
- Uses tool calling to return structured output: `{ color: "#hex_value", colorName: "human readable name" }`
- Returns the detected hex color

### 2. Update `supabase/config.toml`
- Add `[functions.fashion-detect-color]` with `verify_jwt = false`

### 3. Update `WardrobeAddModal.tsx`
- Remove the entire color picker section (colorPresets array, color state manual controls, color UI)
- After a photo is selected, automatically call the `fashion-detect-color` edge function with the base64 image
- Show a small loading indicator while detecting ("Detecting color...")
- Display the detected color as a small swatch/label (read-only) once detected
- If no photo is uploaded, use the default `#888888`
- Keep the `newColor` state but set it automatically from AI response

## File Changes

| File | Change |
|------|--------|
| `supabase/functions/fashion-detect-color/index.ts` | New edge function for color detection |
| `supabase/config.toml` | Add function config entry |
| `src/components/wardrobe/WardrobeAddModal.tsx` | Remove manual color picker, add auto-detect on photo upload |

