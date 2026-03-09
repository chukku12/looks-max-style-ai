

# Plan: Add Visual Color Swatches to Skin Analysis Results

## Approach
Two changes needed:

### 1. Update AI prompt (`supabase/functions/fashion-analyze/index.ts`)
Modify the skin analysis prompt to return hex color codes alongside color names. Change the JSON format so color arrays return objects like `{"name": "Dusty Rose", "hex": "#DCAE96"}` instead of plain strings. This applies to: `bestColors`, `avoidColors`, `bestShirtColors`, `bestPantsColors`, `bestAccentColors`.

### 2. Update UI component (`src/components/analysis/SkinAnalysisResult.tsx`)
- Update the TypeScript interface to accept `{name: string; hex: string}[]` for all color arrays (with fallback support for plain strings for backward compatibility)
- Render a small circular color swatch (`w-4 h-4 rounded-full`) next to each color name using inline `backgroundColor` style
- Apply this to: Best Colors, Avoid Colors, Shirts/Pants/Accents categories

### Files
| File | Change |
|------|--------|
| `supabase/functions/fashion-analyze/index.ts` | Update skin prompt to return `{name, hex}` objects |
| `src/components/analysis/SkinAnalysisResult.tsx` | Add color swatch dots, update types |

