# The table on G2 and R1

Swipe to move, tap to choose and double tap to pause or back out of submenus. From Pause swipe up once for Rules & Relics. The browser also supports all four arrows, Space, Enter and Escape.

src/ui/screens.ts turns saved state into a page. src/ui/renderer.ts draws the browser mirror. src/platform/bridge.ts packs combat into eight independently updated text containers and a 180×72 portrait. Each action can change brightness without rebuilding the image. Letters H, D, C and S identify suits. The diamond symbol was missing in the simulator. The health bar has ten segments. N indicates a known next card, Ins indicates Insurance and a star marks a Wild Joker. Damage and block are separate from totals.

Automatic dealer steps wait 350 ms after successful rendering. A generation change cancels stale callbacks. Resuming a saved reveal continues from the committed deck. Double tap pauses at any point. The controller ignores normal selections until settlement.

Run `npm run dev` and open `/scripts/gallery.html?preview` on the local server to inspect all browser fixtures. Point the simulator to `/scripts/gallery.html` to navigate them or append `?sweep` to render the full series. The gallery never writes saves. Run `npm test -- recovery controller casino reveal`.
