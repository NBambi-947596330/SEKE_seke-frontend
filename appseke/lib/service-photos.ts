export const MAX_SERVICE_PHOTOS = 6
export const SERVICE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const SERVICE_PHOTO_ACCEPT = SERVICE_PHOTO_TYPES.join(",")

const MAX_SIDE = 1600
const QUALITY = 0.78

export function validateServicePhoto(file: File): string | null {
  if (!SERVICE_PHOTO_TYPES.includes(file.type)) {
    return "Use fotos em JPEG, PNG ou WebP."
  }
  if (file.size > 25 * 1024 * 1024) {
    return "A foto original deve ter no máximo 25 MB."
  }
  return null
}

/**
 * Reduz a foto e converte-a em JPEG. Ao redesenhar no canvas, os metadados
 * (incluindo a localização GPS) não seguem para o servidor.
 */
export async function prepareServicePhoto(file: File): Promise<File> {
  const problem = validateServicePhoto(file)
  if (problem) throw new Error(problem)

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    bitmap.close()
    throw new Error("Não foi possível preparar a foto.")
  }
  ctx.fillStyle = "#FFFFFF"
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY)
  )
  if (!blob) throw new Error("Não foi possível preparar a foto.")
  const base = (file.name.replace(/\.[^.]+$/, "") || "foto")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 50)
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" })
}
