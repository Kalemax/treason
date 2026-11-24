import type { ComponentType } from "react";
import type { Role } from "@/lib/roles";
import { ConfessorPortrait } from "./Confessor";
import { CorsairPortrait } from "./Corsair";
import { MagnatePortrait } from "./Magnate";
import { ShadePortrait } from "./Shade";
import { WardenPortrait } from "./Warden";

// The Envoy is not in this variant's Court; its portrait (./Envoy) stays in the repo unused.

/** One illustrated portrait per character. See README.md in this folder for the drawing contract. */
export const PORTRAITS: Record<Role, ComponentType> = {
  magnate: MagnatePortrait,
  shade: ShadePortrait,
  corsair: CorsairPortrait,
  confessor: ConfessorPortrait,
  warden: WardenPortrait,
};
