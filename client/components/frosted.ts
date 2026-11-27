import { useEffect } from "react";
import type { ViewProps } from "react-native";

const STYLE_ELEMENT_ID = "beautiful-chat-frosted";

/**
 * `backdrop-filter` has no React Native style equivalent, and React Native Web
 * drops style keys it does not recognise. So the blur is declared once as a
 * real CSS rule and matched by attribute, the same technique the host itself
 * uses for `data-pmono`.
 *
 * The blur is opt-in at the document root. Every card in the timeline carries
 * `data-ompfrost`, and a backdrop filter is recomputed on each repaint of
 * anything beneath it, so a long chat with the blur on keeps the GPU busy even
 * while idle. Keying the rule on `data-ompfrost-on` means no surface is ever
 * filtered unless the reader asked for it, including before the first live
 * renderer has mounted and applied the setting.
 *
 * When it is on, the radius is kept small and `saturate` is left out: the
 * cost of a backdrop filter grows with its radius, and the extra colour pass
 * doubles the work for a difference that is hard to see on a dark surface.
 */
const FROSTED_RULE = `[data-ompfrost-on] [data-ompfrost] {
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}`;

/**
 * Installs the blur rule. A no-op off web, and idempotent so a second client
 * mount reuses the existing element.
 */
export function installFrostedGlass(): () => void {
  if (typeof document === "undefined") return () => {};
  if (document.getElementById(STYLE_ELEMENT_ID)) return () => {};

  const style = document.createElement("style");
  style.id = STYLE_ELEMENT_ID;
  style.textContent = FROSTED_RULE;
  document.head.appendChild(style);

  return () => {
    style.remove();
  };
}

/**
 * Marks a surface for blurring. Spread onto a `View` whose background is one of
 * the translucent `glass` tokens — an opaque background has nothing to show
 * through and the blur would be invisible.
 *
 * On native the attribute is ignored and the surface simply renders
 * translucent, which degrades honestly: a real blur there needs a native view
 * the plugin sandbox does not expose.
 */
export const frosted = {
  dataSet: { ompfrost: true },
} as unknown as ViewProps;

/**
 * Honours the setting without re-rendering a surface: one attribute on the
 * document root switches the blur on. Absent, every surface paints solid.
 */
export function useFrostedGlass(enabled: boolean): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (enabled) root.setAttribute("data-ompfrost-on", "");
    else root.removeAttribute("data-ompfrost-on");
  }, [enabled]);
}
