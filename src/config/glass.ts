import type { GlassLook } from '@/components/liquid-glass/glass-surface'

// Global native Liquid Glass tint applied directly inside the WebGL2 shader (via the `look` prop).
// Adjust `color` alpha or `amount` here to darken/lighten every GlassLayer card & pill consistently
// without adding fake CSS black overlays behind interactive glass surfaces.
export const SITE_GLASS_LOOK: GlassLook = {
  color: 'rgba(12, 13, 16, 0.42)',
  amount: 0.52,
}
