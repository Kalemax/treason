import { createElement, type ComponentType } from "react";
import type { Role } from "@/lib/roles";
import { CorsairPortrait } from "./Corsair";
import { MagnatePortrait } from "./Magnate";
import { PlaceholderPortrait } from "./Placeholder";
import { ShadePortrait } from "./Shade";
import { WardenPortrait } from "./Warden";

// The Envoy is not in this variant's Court; its portrait (./Envoy) stays in the repo unused.

/** Stand-in until the Confessor's real portrait is drawn and dropped in here. */
function ConfessorPortrait() {
  return createElement(PlaceholderPortrait, { role: "confessor" });
}

/** One illustrated portrait per character. See README.md in this folder for the drawing contract. */
export const PORTRAITS: Record<Role, ComponentType> = {
  magnate: MagnatePortrait,
  shade: ShadePortrait,
  corsair: CorsairPortrait,
  confessor: ConfessorPortrait,
  warden: WardenPortrait,
};
