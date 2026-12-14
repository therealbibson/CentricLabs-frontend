import { ImageResponse } from "next/og";

export const alt =
  "Centric Labs — Technology products and digital services";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function Rings() {
  return (
    <div
      style={{
        width: 220,
        height: 220,
        borderRadius: 999,
        border: "10px solid #1C2733",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 150,
          height: 150,
          borderRadius: 999,
          border: "9px solid #1C2733",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 88,
            height: 88,
            borderRadius: 999,
            border: "8px solid #1C2733",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              background: "#9C6B23",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "72px 84px",
          background: "#F6F7F9",
          color: "#1C2733",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <Rings />
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 760 }}>
          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#9C6B23",
            }}
          >
            Technology · Software · IT Consulting
          </div>
          <div
            style={{
              marginTop: 24,
              fontSize: 92,
              lineHeight: 1,
              fontWeight: 800,
              letterSpacing: -3,
            }}
          >
            Centric Labs
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 40,
              lineHeight: 1.25,
              color: "#5B6774",
            }}
          >
            Phones, laptops and gadgets — plus websites, apps and software
            for businesses.
          </div>
          <div
            style={{
              marginTop: 36,
              width: 96,
              height: 6,
              borderRadius: 999,
              background: "#9C6B23",
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
