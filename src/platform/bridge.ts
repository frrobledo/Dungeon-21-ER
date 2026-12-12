import { nativeCall } from "./recovery";
import * as sdk from "@evenrealities/even_hub_sdk";
import type { Page } from "../ui/screens";
import { imageBounds, rows, sprite } from "../ui/renderer";
import type { Gesture } from "./input";
/** Translate the two SDK event sources into one wearable gesture stream. */
export function listen(
  b: sdk.EvenAppBridge,
  send: (g: Gesture) => void,
  life: (on: boolean) => void,
) {
  b.onDeviceStatusChanged((s) => {
    if (s.connectType === "connected") life(true);
    if (s.connectType === "disconnected") life(false);
  });
  b.onEvenHubEvent((e) => {
    const t =
      e.textEvent?.eventType ?? (e.sysEvent ? (e.sysEvent.eventType ?? 0) : -1);
    if (t === 4) life(true);
    else if (t >= 5 && t <= 7) life(false);
    else if (t >= 0 && t <= 3)
      send((["Tap", "Up", "Down", "Double"] as Gesture[])[t]);
  });
}
/** Pack the HUD into eight text containers so each action can change brightness independently. */
export function nativeRows(p: Page) {
  const lines = rows(p);
  if (p.layout !== "combat")
    return lines.map((r) => ({
      ...r,
      textColor: /^>? *- /.test(r.content) ? 1 : 4,
    }));
  const paused = p.lines[0] === "PAUSED",
    commands = paused ? [] : p.lines[5].split("  ");
  return [
    {
      ...lines[0],
      width: 552,
      content: p.lines[0] + "     " + p.stats,
      textColor: 4,
    },
    {
      ...lines[1],
      height: 128,
      content: p.lines.slice(1, 4).join("\n"),
      textColor: 4,
    },
    { ...lines[4], textColor: 4 },
    ...Array.from({ length: 5 }, (_, i) => {
      const content = commands[i] || " ";
      return {
        x: 12 + i * 110,
        y: 230,
        width: 106,
        height: 40,
        content,
        textColor: content.includes("-") ? 1 : content.startsWith("[") ? 4 : 3,
      };
    }),
  ];
}
/** Maintain a cache of the wearable's text and image containers. */
export class Display {
  private initialized = false;
  private previous?: Page;
  /** Bind the current Even App session. */
  constructor(private bridge: sdk.EvenAppBridge) {}
  /** Rebuild on layout change and otherwise send only changed text and art. */
  async render(p: Page, force = false) {
    const lines = nativeRows(p),
      old = this.previous;
    this.previous = undefined;
    const rebuild =
      force ||
      !old ||
      old.layout !== p.layout ||
      typeof old.art !== typeof p.art ||
      !!old.stats !== !!p.stats ||
      !!old.detail !== !!p.detail;
    if (rebuild) {
      // A long boss name can take native scroll focus. Use a short fixed header.
      const textObject = lines.map(
        (r, i) =>
          new sdk.TextContainerProperty({
            containerID: i + 1,
            containerName: "line" + i,
            xPosition: r.x,
            yPosition: r.y,
            width: r.width,
            height: r.height,
            content: r.content,
            textColor: r.textColor,
            isEventCapture: i === 0 ? 1 : 0,
          }),
      );
      const imageObject = [];
      if (p.art !== undefined) {
        const { x, y, width, height } = imageBounds(p.art, p.layout);
        imageObject.push(
          new sdk.ImageContainerProperty({
            containerID: 9,
            containerName: "portrait",
            xPosition: x,
            yPosition: y,
            width,
            height,
          }),
        );
      }
      const layout = {
        containerTotalNum: lines.length + imageObject.length,
        textObject,
        imageObject,
      };
      const started =
        !this.initialized &&
        (await nativeCall(
          this.bridge.createStartUpPageContainer(
            new sdk.CreateStartUpPageContainer(layout),
          ),
        )) === 0;
      this.initialized = true;
      if (
        !started &&
        !(await nativeCall(
          this.bridge.rebuildPageContainer(
            new sdk.RebuildPageContainer(layout),
          ),
        ))
      )
        throw Error("Display unavailable");
    } else {
      const prior = nativeRows(old);
      for (const [i, line] of lines.entries()) {
        if (
          prior[i].content === line.content &&
          prior[i].textColor === line.textColor
        )
          continue;
        if (
          !(await nativeCall(
            this.bridge.textContainerUpgrade(
              new sdk.TextContainerUpgrade({
                containerID: i + 1,
                containerName: "line" + i,
                content: line.content,
                textColor: line.textColor,
              }),
            ),
          ))
        )
          throw Error("Text unavailable");
      }
    }
    if (p.art !== undefined && (rebuild || old?.art !== p.art)) {
      const data = atob(sprite(p.art, p.layout).toDataURL().split(",")[1]);
      const result = await nativeCall(
        this.bridge.updateImageRawData(
          new sdk.ImageRawDataUpdate({
            containerID: 9,
            containerName: "portrait",
            imageData: Uint8Array.from(data, (c) => c.charCodeAt(0)),
          }),
        ),
      );
      if (!sdk.ImageRawDataUpdateResult.isSuccess(result))
        throw Error("Image unavailable");
    }
    this.previous = p;
  }
}
