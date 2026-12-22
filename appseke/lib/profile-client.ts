import { storeUser } from "@/lib/auth-client"
import { api, toOutcome, type Outcome } from "@/lib/seke-api"
import { updateStoredUser } from "@/lib/session"
import { uploadFile } from "@/lib/storage-client"
import type { AccountRole } from "@/lib/account-role"
import type { ProfileStats, User } from "@/types/api"

export interface UpdateProfileInput {
  full_name?: string
  /** `null` apaga o valor. */
  phone?: string | null
  bio?: string | null
  province?: string | null
  municipality?: string | null
}

/** Atualiza só os campos indicados. O utilizador devolvido não traz `roles`. */
export function updateProfile(
  input: UpdateProfileInput
): Promise<Outcome<User>> {
  return toOutcome(async () => {
    const { user } = await api<{ user: User }>("iam-auth", "update-profile", {
      method: "PATCH",
      body: input,
    })
    storeUser(user)
    return user
  })
}

export function updateCoordinates(coords: {
  latitude: number
  longitude: number
}): Promise<Outcome<null>> {
  return toOutcome(async () => {
    await api("iam-auth", "update-location", { method: "PATCH", body: coords })
    return null
  })
}

/** Envia a foto e associa-a à conta (o upload sozinho só guarda o ficheiro). */
export async function updateAvatar(
  file: File,
  role: AccountRole
): Promise<Outcome<string>> {
  const upload = await uploadFile("avatar", file, { userType: role })
  if (!upload.success) return upload

  return toOutcome(async () => {
    await api("iam-auth", "update-avatar", {
      method: "PATCH",
      body: { avatarUrl: upload.data },
    })
    updateStoredUser({ image: upload.data })
    return upload.data
  })
}

export function fetchProfileStats(): Promise<Outcome<ProfileStats>> {
  return toOutcome(() => api<ProfileStats>("iam-auth", "profile-stats"))
}
