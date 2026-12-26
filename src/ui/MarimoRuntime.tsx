"use client";

import { useEffect } from "react";

/**
 * Client-side custom-element registrar for reactive marimo MDX islands.
 * Dynamically imports `@marimo-team/mdx-marimo/element` in the browser so SSR
 * never loads a separate untranspiled React instance, and pages without
 * `<marimo-mdx-island>` elements never fetch Pyodide or marimo runtime assets.
 */
export function MarimoRuntime({ elementName }: { elementName?: string }) {
  useEffect(() => {
    let cancelled = false;
    let frame = 0;

    void import("@marimo-team/mdx-marimo/element").then(
      ({ defineMarimoIslandElement }) => {
        if (cancelled) return;
        frame = window.requestAnimationFrame(() => {
          if (!cancelled) {
            defineMarimoIslandElement(elementName);
          }
        });
      }
    );

    return () => {
      cancelled = true;
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [elementName]);

  return null;
}
