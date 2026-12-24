import { API_BASE, ApiError, api, toOutcome, type Outcome } from "@/lib/seke-api"
import type { UploadResult } from "@/types/api"

/** Bucket público do Storage. Todos os ficheiros são acessíveis por URL. */
const STORAGE_BUCKET = "Seke_storage"

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

/** Tipos aceites pela API. O resto devolveria um 500 genérico. */
export const ACCEPTED_IMAGES = "image/jpeg,image/png,image/webp,image/gif"
export const ACCEPTED_VIDEOS = "video/mp4,video/quicktime"
const ACCEPTED_TYPES = new Set(
  [
    ACCEPTED_IMAGES,
    ACCEPTED_VIDEOS,
    "application/pdf,audio/mpeg,audio/mp3,audio/wav",
  ]
    .join(",")
    .split(",")
)

/** Devolve a mensagem de erro, ou `null` se o ficheiro puder ser enviado. */
export function validateUpload(file: File): string | null {
  if (!ACCEPTED_TYPES.has(file.type)) {
    return "Formato não suportado. Use JPEG, PNG, WebP, GIF, MP4 ou MOV."
  }
  if (file.size > MAX_UPLOAD_BYTES) return "O ficheiro deve ter no máximo 50 MB."
  return null
}

type UploadKind = "avatar" | "cover" | "post" | "chat"

/** Envia um ficheiro e devolve o URL público. */
export function uploadFile(
  kind: UploadKind,
  file: File,
  fields: Record<string, string>
): Promise<Outcome<string>> {
  return toOutcome(async () => {
    const problem = validateUpload(file)
    if (problem) throw new ApiError(400, "VALIDATION_ERROR", problem)

    const form = new FormData()
    form.append("file", file, file.name || "ficheiro")
    for (const [key, value] of Object.entries(fields)) form.append(key, value)

    const { publicUrl } = await api<UploadResult>("storage", `upload-${kind}`, {
      method: "POST",
      form,
    })
    // Avatar e capa usam sempre o mesmo caminho e ficam 1 hora em cache.
    return kind === "avatar" || kind === "cover"
      ? `${publicUrl}?v=${Date.now()}`
      : publicUrl
  })
}

/** Registos antigos guardam só o caminho (`id_client/…/avatar.webp`), sem URL. */
export function isStorageObjectPath(value: string): boolean {
  return (
    value.startsWith(`${STORAGE_BUCKET}/`) ||
    /^id_(client|professional)\//.test(value)
  )
}

export function buildPublicStorageUrl(path: string): string {
  const objectPath = path.startsWith(`${STORAGE_BUCKET}/`)
    ? path.slice(STORAGE_BUCKET.length + 1)
    : path
  const encoded = objectPath.split("/").map(encodeURIComponent).join("/")
  return `${new URL(API_BASE).origin}/storage/v1/object/public/${STORAGE_BUCKET}/${encoded}`
}
