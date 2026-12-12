import { keep, portrait } from "../assets/monsters/sprites";
import { drawRelic } from "../assets/relics/sprites";
import type { Page, PageArt } from "./screens";

/** Return the image rectangle for the page's art and layout. */
export function imageBounds(art: PageArt, layout?: Page["layout"]) {
  if (typeof art === "string") return { x: 374, y: 48, width: 104, height: 104 };
  if (layout === "encounter") return { x: 0, y: 62, width: 240, height: 96 };
  return { x: 168, y: 39, width: 240, height: 96 };
}

/** Draw page art onto a monochrome canvas at the exact image container size. */
export function sprite(art: PageArt) {
  const { width, height } = imageBounds(art);
  const tile = document.createElement("canvas");
  tile.width = width;
  tile.height = height;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, width, height);
  if (typeof art === "string") drawRelic(ctx, art, width, height);
  else if (art === -1) keep(ctx);
  else portrait(ctx, art);
  return tile;
}
/** Position text around a static image, reserving the top right for player stats. */
export function rows(p: Page) {
  if (p.layout === "encounter") {
    return [
      { x: 12, y: 0, width: 354, height: 38, content: p.lines[0] },
      { x: 12, y: 158, width: 224, height: 82, content: p.lines[1] || " " },
      { x: 12, y: 245, width: 122, height: 38, content: p.lines[2] },
      { x: 140, y: 245, width: 122, height: 38, content: p.lines[3] },
      { x: 378, y: 0, width: 198, height: 38, content: p.stats || " " },
      { x: 252, y: 49, width: 312, height: 190, content: p.detail || " " },
    ];
  }
  if (p.detail) {
    const detailY = typeof p.art === "string" ? 164 : 44;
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
      {
        x: 280,
        y: detailY,
        width: 292,
        height: 284 - detailY,
        content: p.detail,
      },
    ];
  }
  const art = p.art !== undefined;
  const result = Array.from({ length: art ? 5 : 7 }, (_, i) => ({
    height: 38,
    x: 12,
    y: i && art ? 136 + (i - 1) * 38 : i * 41,
    width: i === 0 && p.stats ? 354 : 552,
    content: p.lines[i] || " ",
  }));
  if (p.stats)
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
    const { x, y } = imageBounds(p.art, p.layout);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(sprite(p.art), x, y);
    ctx.restore();
  }
  ctx.textBaseline = "middle";
  for (const [i, r] of rows(p).entries()) {
    const selected = r.content.startsWith(">");
    ctx.font = (selected || i === 0 ? "bold " : "") + "23px monospace";
    ctx.fillStyle = selected ? "#fff0ac" : i === 0 ? "#99e7ad" : "#d4f7da";
    if (p.detail && r.x !== 378) {
      ctx.textAlign = "left";
      ctx.font =
        p.layout === "encounter" && i === 0
          ? "bold 23px Arial"
          : p.layout === "encounter" && selected
            ? "bold 20px Arial"
            : "20px Arial";
      let line = "",
        top = r.y + 17;
      for (const word of r.content.split(" ")) {
        if (r.height > 40 && ctx.measureText(line + word).width > r.width - 4) {
          ctx.fillText(line, r.x, top);
          top += p.layout === "encounter" && i === 1 ? 25 : 29;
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
      r.x === 378 ? 560 : r.y === 0 && p.stats ? 189 : 288,
      r.y + 19,
      r.width - 12,
    );
  }
}
