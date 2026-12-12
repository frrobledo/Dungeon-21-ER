import { nativeCall } from "./recovery";
import * as sdk from "@evenrealities/even_hub_sdk";
import type { Page } from "../ui/screens";
import { rows, sprite } from "../ui/renderer";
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
/** Maintain a text cache and a single static portrait on the wearable. */
export class Display {
  private initialized = false;
  private previous?: Page;
  /** Bind the current Even App session. */
  constructor(private bridge: sdk.EvenAppBridge) {}
  /** Rebuild on layout change and otherwise send only changed rows. */
  async render(p: Page, force = false) {
    const lines = rows(p),
      old = this.previous;
    this.previous = undefined;
    if (
      force ||
      !old ||
      old.art !== p.art ||
      !!old.stats !== !!p.stats ||
      !!old.detail !== !!p.detail
    ) {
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
            isEventCapture: i === 0 ? 1 : 0,
          }),
      );
      const imageObject =
        p.art === undefined
          ? []
          : [
              new sdk.ImageContainerProperty({
                containerID: 9,
                containerName: "portrait",
                xPosition: 168,
                yPosition: 39,
                width: 240,
                height: 96,
              }),
            ];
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
      if (p.art !== undefined) {
        const data = atob(sprite(p.art).toDataURL().split(",")[1]);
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
          throw Error("Portrait unavailable");
      }
    } else {
      const prior = rows(old);
      for (const [i, line] of lines.entries()) {
        if (prior[i].content === line.content) continue;
        if (
          !(await nativeCall(
            this.bridge.textContainerUpgrade(
              new sdk.TextContainerUpgrade({
                containerID: i + 1,
                containerName: "line" + i,
                content: line.content,
              }),
            ),
          ))
        )
          throw Error("Text unavailable");
      }
    }
    this.previous = p;
  }
}
