import { ImageResponse } from "next/og"
import { categoryName } from "@/lib/categories"
import { OgCardFrame, SekeOgCard, clampText } from "@/lib/og-card"
import { fetchPublicProfessional } from "@/lib/public-api"

export const runtime = "nodejs"
export const revalidate = 300
export const size = { width: 1200, height: 630 }

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "S"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts.at(-1)![0]}`.toUpperCase()
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const professional = await fetchPublicProfessional(id)

  const name = clampText(professional?.full_name ?? "Profissional Seke", 48)
  const activity = clampText(
    professional?.title?.trim() ||
      categoryName(professional?.category) ||
      "Profissional em Angola",
    64
  )
  const details = [
    categoryName(professional?.category),
    professional?.province,
  ].filter(Boolean) as string[]
  const subtitle = clampText(
    professional?.description?.trim() ||
      professional?.bio?.trim() ||
      (details.length > 0
        ? `${details.join(" · ")} — encontre e contacte profissionais na Seke.`
        : "Encontre e contacte profissionais na Seke."),
    150
  )

  return new ImageResponse(
    (
      <OgCardFrame>
        <SekeOgCard
          eyebrow="Profissional na Seke"
          badge={professional ? initials(name) : undefined}
          title={name}
          subtitle={`${activity}${subtitle ? ` — ${subtitle}` : ""}`}
          footer="Encontre profissionais de confiança em Angola"
        />
      </OgCardFrame>
    ),
    size
  )
}
