import { ImageResponse } from "next/og"
import { OgCardFrame, SekeOgCard, clampText } from "@/lib/og-card"
import { fetchPublicPost } from "@/lib/public-api"

export const runtime = "nodejs"
export const revalidate = 300
export const size = { width: 1200, height: 630 }

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const post = await fetchPublicPost(id)
  const author = clampText(post?.author_name?.trim() || "Publicação Seke", 60)

  return new ImageResponse(
    (
      <OgCardFrame>
        <SekeOgCard
          eyebrow={post ? `Publicação de ${author}` : "Seke"}
          title={clampText(
            post?.content_text?.trim() || "Publicação na Seke",
            110
          )}
          subtitle={
            post
              ? "Veja esta publicação na Seke — profissionais e oportunidades em Angola."
              : "Profissionais de confiança em Angola."
          }
          footer="Seke — plataforma de conexões e oportunidades"
        />
      </OgCardFrame>
    ),
    size
  )
}
