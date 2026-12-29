import { CHART_TEXT, CHART_INK } from "./data";

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Wraps the on-screen chart drawing into a standalone SVG file with a white background and title. */
export function buildSvgFile(svg: SVGSVGElement, title: string, subtitle: string): string {
  const box = svg.getBoundingClientRect();
  const width = Math.round(Number(svg.getAttribute("width")) || box.width);
  const height = Math.round(Number(svg.getAttribute("height")) || box.height);
  const head = 72;
  const serializer = new XMLSerializer();
  const inner = Array.from(svg.childNodes)
    .map((node) => serializer.serializeToString(node))
    .join("");
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + head}" viewBox="0 0 ${width} ${height + head}" font-family="Inter, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="#FFFFFF"/>`,
    `<text x="24" y="34" font-size="20" font-weight="700" fill="${CHART_TEXT}">${escapeXml(title)}</text>`,
    subtitle ? `<text x="24" y="56" font-size="13" fill="${CHART_INK}">${escapeXml(subtitle)}</text>` : "",
    `<g transform="translate(0 ${head})">${inner}</g>`,
    `</svg>`,
  ].join("\n");
}
