/** The top-bar button asks the palette to open by sending this event. */
export const OPEN_PALETTE_EVENT = "pf:open-palette";
export const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));