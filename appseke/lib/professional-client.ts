import { api, toOutcome, type Outcome } from "@/lib/seke-api"
import { uploadFile } from "@/lib/storage-client"
import type {
  ProfessionalProfile,
  ProfessionalProfileInput,
} from "@/types/api"

/** Perfil profissional do próprio. Exige o papel `professional`. */
export function fetchProfessionalProfile(): Promise<Outcome<ProfessionalProfile>> {
  return toOutcome(async () => {
    const { profile } = await api<{ profile: ProfessionalProfile }>(
      "iam-professional",
      "me"
    )
    return profile
  })
}

/** Cria ou atualiza o perfil; campos `null` são ignorados. */
export function createProfessionalProfile(
  input: ProfessionalProfileInput
): Promise<Outcome<ProfessionalProfile>> {
  return toOutcome(async () => {
    const { profile } = await api<{ profile: ProfessionalProfile }>(
      "iam-professional",
      "create",
      { method: "POST", body: input }
    )
    return profile
  })
}

/** Atualiza os campos indicados; `null` apaga o valor. */
export function updateProfessionalProfile(
  input: ProfessionalProfileInput
): Promise<Outcome<ProfessionalProfile>> {
  return toOutcome(async () => {
    const { profile } = await api<{ profile: ProfessionalProfile }>(
      "iam-professional",
      "update",
      { method: "PATCH", body: input }
    )
    return profile
  })
}

/** Envia a capa e associa-a ao perfil profissional. */
export async function updateCover(file: File): Promise<Outcome<string>> {
  const upload = await uploadFile("cover", file, { userType: "professional" })
  if (!upload.success) return upload

  const saved = await updateProfessionalProfile({ cover_photo_url: upload.data })
  return saved.success ? upload : saved
}

/** Limites de `skills`: até 20, com 2 a 50 caracteres, sem repetidos. */
export function parseSkills(raw: string): { skills: string[]; error: string | null } {
  const seen = new Set<string>()
  const skills: string[] = []
  for (const part of raw.split(",")) {
    const skill = part.trim()
    if (!skill) continue
    if (skill.length < 2 || skill.length > 50) {
      return { skills, error: "Cada competência deve ter entre 2 e 50 caracteres." }
    }
    const key = skill.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    skills.push(skill)
  }
  if (skills.length > 20) {
    return { skills, error: "Indique no máximo 20 competências." }
  }
  return { skills, error: null }
}
