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
  if (p.detail) {
    const left = Array.from({ length: 6 }, (_, i) => ({
      x: 8,
      y: i * 44,
      width: i ? 266 : 350,
      height: 40,
      content: p.lines[i] || " ",
    }));
    return [
      ...left,
      { x: 378, y: 0, width: 198, height: 38, content: p.stats || " " },
      { x: 280, y: 44, width: 292, height: 240, content: p.detail },
    ];
  }
  const art = p.art !== undefined;
  const result = Array.from({ length: art ? 5 : 7 }, (_, i) => ({
    height: 38,
    x: p.art === -1 ? (i === 0 ? 12 : 220) : art && i > 0 ? 100 : 12,
    y: i && art ? 136 + (i - 1) * 38 : i * 41,
    width:
      i === 0
        ? p.art === -1
          ? 552
          : 300
        : p.art === -1
          ? 340
          : art
            ? 464
            : 558,
    content: p.lines[i] || " ",
  }));
  if (p.art !== -1)
    result.push({
      height: 38,
      x: 378,
      y: 0,
      width: 198,
      content: p.stats || " ",
    });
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
    if (p.detail && r.x !== 378) {
      ctx.textAlign = "left";
      ctx.font = "20px Arial";
      let line = "",
        top = r.y + 17;
      for (const word of r.content.split(" ")) {
        if (r.height > 40 && ctx.measureText(line + word).width > r.width - 4) {
          ctx.fillText(line, r.x, top);
          top += 29;
          line = "";
        }
        line += word + " ";
      }
      ctx.fillText(line, r.x, top, r.width - 4);
      continue;
    }
    ctx.textAlign = r.x === 378 ? "right" : "center";
    ctx.fillText(
      r.content.trim(),
      r.x === 378 ? 560 : r.y === 0 && p.stats ? 148 : 288,
      r.y + 19,
      r.width - 12,
    );
  }
}
