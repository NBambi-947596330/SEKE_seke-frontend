import { ImageResponse } from "next/og"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          background: "#0A3D91",
          color: "#FFFFFF",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1 }}>S</div>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3 }}>SEKE</div>
      </div>
    ),
    size
  )
}
