// Affichage des PDF récupérés via un fetch authentifié (blob), notamment le
// ticket de caisse servi en `inline` par l'API.

/**
 * Ouvre un PDF dans un nouvel onglet pour impression (100 % / taille réelle).
 * Si le navigateur bloque la fenêtre surgissante, le fichier est téléchargé
 * à la place : un ticket déjà comptabilisé côté API n'est jamais perdu.
 */
export function openPdfInNewTab(blob: Blob, filename: string): boolean {
  const url = URL.createObjectURL(blob)
  const win = window.open(url, "_blank")
  if (!win) {
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
  }
  // Laisse le temps au lecteur PDF intégré de charger le blob avant libération.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return Boolean(win)
}
