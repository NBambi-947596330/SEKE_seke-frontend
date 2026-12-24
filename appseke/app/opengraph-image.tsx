import { ImageResponse } from "next/og"
import { OgCardFrame, SekeOgCard } from "@/lib/og-card"
import { SITE_IMAGE_ALT } from "@/lib/site"

export const alt = SITE_IMAGE_ALT
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    (
      <OgCardFrame>
        <SekeOgCard
          eyebrow="Profissionais em Angola"
          title="O profissional certo para cada serviço."
          subtitle="Publique um pedido, compare propostas e escolha com confiança."
          footer="Seke — plataforma de conexões e oportunidades"
        />
      </OgCardFrame>
    ),
    size
  )
}
