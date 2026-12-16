import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffd93d" }}>
        <div style={{ width: 128, height: 100, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "9px solid #17120f", borderRadius: 30, fontSize: 64, fontWeight: 900, color: "#e8432e" }}>
          W!
        </div>
      </div>
    ),
    size,
  );
}
