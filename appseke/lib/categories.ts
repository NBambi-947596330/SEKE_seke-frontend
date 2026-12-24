/** A API não lista categorias: esta lista fixa espelha a da base de dados. */
export const CATEGORIES = [
  { id: "eletricista", name: "Eletricista", icon: "⚡" },
  { id: "canalizador", name: "Canalizador", icon: "🚰" },
  { id: "pedreiro", name: "Pedreiro", icon: "🧱" },
  { id: "carpinteiro", name: "Carpinteiro", icon: "🪚" },
  { id: "pintor", name: "Pintor", icon: "🎨" },
  { id: "mecanico", name: "Mecânico", icon: "🔧" },
  { id: "cabeleireiro", name: "Cabeleireiro", icon: "💇" },
  { id: "costureiro", name: "Costureiro", icon: "🧵" },
  { id: "limpeza", name: "Limpeza", icon: "🧹" },
  { id: "jardinagem", name: "Jardinagem", icon: "🌿" },
  { id: "mudancas", name: "Mudanças", icon: "📦" },
  { id: "informatica", name: "Informática", icon: "💻" },
  { id: "fotografo", name: "Fotógrafo", icon: "📸" },
  { id: "cozinheiro", name: "Cozinheiro", icon: "👨‍🍳" },
  { id: "climatizacao", name: "Climatização e Ar Condicionado", icon: "❄️" },
] as const

export function isCategoryId(id: string | null | undefined): boolean {
  return CATEGORIES.some((category) => category.id === id)
}

/** Nome a mostrar; categorias desconhecidas aparecem como vêm da API. */
export function categoryName(id: string | null | undefined): string | null {
  if (!id?.trim()) return null
  return CATEGORIES.find((category) => category.id === id)?.name ?? id
}
