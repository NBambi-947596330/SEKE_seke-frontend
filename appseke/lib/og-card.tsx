import type { ReactNode } from "react"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const BRAND_MARK = `data:image/png;base64,${readFileSync(
  join(process.cwd(), "public", "brand", "seke-mark.png")
).toString("base64")}`

/** Limita o texto para caber no cartão sem partir o desenho. */
export function clampText(value: string | null | undefined, max: number): string {
  const text = (value ?? "").replace(/\s+/g, " ").trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** Cartão 1200×630 usado na pré-visualização de links (Google, WhatsApp, redes). */
export function SekeOgCard({
  eyebrow,
  title,
  subtitle,
  footer,
  badge,
}: {
  eyebrow: string
  title: string
  subtitle: string
  footer: string
  badge?: string
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        background:
          "linear-gradient(135deg, #05204F 0%, #0A3D91 52%, #1466D8 100%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 76,
            height: 76,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 18,
            background: "#FFFFFF",
            padding: 8,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- exigido pelo ImageResponse */}
          <img src={BRAND_MARK} width={60} height={60} alt="" />
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: -1 }}>Seke</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: "#F8C55A",
          }}
        >
          {badge ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 86,
                height: 86,
                borderRadius: 43,
                background: "#FFFFFF",
                color: "#0A3D91",
                fontSize: 34,
                letterSpacing: 0,
              }}
            >
              {badge}
            </div>
          ) : null}
          <div style={{ display: "flex" }}>{eyebrow}</div>
        </div>
        <div
          style={{
            fontSize: title.length > 46 ? 56 : 68,
            fontWeight: 800,
            lineHeight: 1.1,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 30,
            lineHeight: 1.35,
            color: "rgba(255,255,255,0.82)",
            maxWidth: 980,
          }}
        >
          {subtitle}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 24,
          color: "rgba(255,255,255,0.72)",
          borderTop: "1px solid rgba(255,255,255,0.22)",
          paddingTop: 22,
        }}
      >
        <span>{footer}</span>
        <span>seke-seke.com</span>
      </div>
    </div>
  )
}

export function OgCardFrame({ children }: { children: ReactNode }) {
  return <div style={{ width: "100%", height: "100%", display: "flex" }}>{children}</div>
}
