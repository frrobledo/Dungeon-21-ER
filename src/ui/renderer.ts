import { keep, portrait } from "../assets/monsters/sprites";
import type { Page } from "./screens";
/** Create a monochrome PNG surface at the exact G2 portrait resolution. */
export function sprite(id: number) {
  const tile = document.createElement("canvas");
  tile.width = 240;
  tile.height = 96;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, 240, 96);
  if (id === -1) keep(ctx);
  else portrait(ctx, id);
  return tile;
}
/** Position text around a static image, reserving the top right for player stats. */
export function rows(p: Page) {
  const art = p.art !== undefined;
  const result = Array.from({ length: art ? 5 : 7 }, (_, i) => ({
    x: p.art === -1 ? (i === 0 ? 207 : 220) : art && i > 0 ? 100 : 12,
    y: i && art ? 136 + (i - 1) * 38 : i * 41,
    width: i === 0 ? 300 : p.art === -1 ? 340 : art ? 464 : 558,
    content: p.lines[i] || " ",
  }));
  if (p.art !== -1)
    result.push({ x: 378, y: 0, width: 198, content: p.stats || " " });
  return result;
}
/** Render a readable phone mirror with the same content as the wearable. */
export function mirror(canvas: HTMLCanvasElement, p: Page) {
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#061610";
  ctx.fillRect(0, 0, 576, 288);
  if (p.art !== undefined) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(sprite(p.art), 168, 38);
    ctx.restore();
  }
  ctx.textBaseline = "middle";
  for (const [i, r] of rows(p).entries()) {
    const selected = r.content.startsWith(">");
    ctx.font = (selected || i === 0 ? "bold " : "") + "23px monospace";
    ctx.fillStyle = selected ? "#fff0ac" : i === 0 ? "#99e7ad" : "#d4f7da";
    ctx.textAlign = r.x === 378 ? "right" : "center";
    ctx.fillText(
      r.content.trim(),
      r.x === 378 ? 560 : r.y === 0 && p.stats ? 148 : 288,
      r.y + 19,
      r.width - 12,
    );
  }
}
