import { ImageResponse } from "next/og"

export const size = { width: 64, height: 64 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A3D91",
          color: "#FFFFFF",
          fontSize: 44,
          fontWeight: 800,
          fontFamily: "Arial, sans-serif",
          borderRadius: 14,
        }}
      >
        S
      </div>
    ),
    size
  )
}
