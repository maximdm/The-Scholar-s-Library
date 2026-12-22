import { ImageResponse } from "next/og";
import { allQuotes } from "@/content/quotes";

/** Share image for a quote card: the line itself, set like a library label. */
export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A verified quote from The Scholar's Library";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = allQuotes.find((entry) => entry.id === id);
  const text = quote ? `“${quote.text}”` : "The Scholar's Library";
  const label = quote?.attribution.label ?? "The Scholar's Library";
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
          background: "#ece1c8",
          padding: "72px 96px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: 6, color: "#755014", textTransform: "uppercase" }}>
          Verified line
        </div>
        <div
          style={{
            marginTop: 32,
            fontFamily: "Georgia, serif",
            fontStyle: "italic",
            fontSize: quote && quote.text.length > 120 ? 44 : 56,
            lineHeight: 1.3,
            color: "#26211d",
          }}
        >
          {text}
        </div>
        <div style={{ marginTop: 36, fontSize: 30, color: "#4f4639" }}>{label}</div>
        <div style={{ marginTop: 18, fontSize: 22, color: "#6e614b" }}>The Scholar&apos;s Library</div>
      </div>
    ),
    { ...size },
  );
}
