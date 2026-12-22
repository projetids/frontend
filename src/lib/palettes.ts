// Palettes de couleurs disponibles pour le frontend. Une palette redéfinit les
// tokens d'accent (primary, ring, sidebar) ainsi que les fonds (background,
// card, muted, accent, sidebar) en mode clair et sombre, teintés avec la hue.
// La palette choisie par l'admin est enregistrée sur son point de vente
// (`theme_palette.primary` = `hex`) pour que tous ses caissiers la reçoivent.

export type Palette = {
  id: string
  name: string
  hue: number
  primaryLight: string
  primaryDark: string
  /** Couleur principale au format #RRGGBB, stockée dans `theme_palette.primary`. */
  hex: string
}

/** Convertit une couleur OKLCH en #RRGGBB (sRGB, valeurs bornées à la gamme). */
function oklchToHex(l: number, c: number, h: number): string {
  const rad = (h * Math.PI) / 180
  const a = c * Math.cos(rad)
  const b = c * Math.sin(rad)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  return (
    "#" +
    linear
      .map((v) => {
        const x = Math.min(1, Math.max(0, v))
        const srgb = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
        return Math.round(srgb * 255)
          .toString(16)
          .padStart(2, "0")
      })
      .join("")
      .toUpperCase()
  )
}

const hues: { name: string; hue: number }[] = [
  { name: "Défaut", hue: 0 },
  { name: "Rouge", hue: 0 },
  { name: "Corail", hue: 20 },
  { name: "Orange", hue: 40 },
  { name: "Ambre", hue: 55 },
  { name: "Jaune", hue: 75 },
  { name: "Citron", hue: 90 },
  { name: "Lime", hue: 105 },
  { name: "Vert", hue: 130 },
  { name: "Émeraude", hue: 150 },
  { name: "Teal", hue: 170 },
  { name: "Turquoise", hue: 185 },
  { name: "Cyan", hue: 200 },
  { name: "Ciel", hue: 215 },
  { name: "Bleu", hue: 240 },
  { name: "Indigo", hue: 260 },
  { name: "Violet", hue: 280 },
  { name: "Pourpre", hue: 295 },
  { name: "Rose", hue: 330 },
  { name: "Fuchsia", hue: 345 },
  { name: "Magenta", hue: 310 },
]

export const PALETTES: Palette[] = hues.map((h, i) => {
  if (h.name === "Défaut") {
    return {
      id: "default",
      name: "Défaut",
      hue: 0,
      primaryLight: "oklch(0.205 0 0)",
      primaryDark: "oklch(0.922 0 0)",
      hex: oklchToHex(0.205, 0, 0),
    }
  }
  const id = h.name.toLowerCase().replace(/\s+/g, "-")
  return {
    id: `${id}-${i}`,
    name: h.name,
    hue: h.hue,
    primaryLight: `oklch(0.5 0.2 ${h.hue})`,
    primaryDark: `oklch(0.72 0.18 ${h.hue})`,
    hex: oklchToHex(0.5, 0.2, h.hue),
  }
})

const seen = new Set<string>()
export const PALETTE_LIST: Palette[] = PALETTES.filter((p) => {
  if (seen.has(p.id)) return false
  seen.add(p.id)
  return true
})
