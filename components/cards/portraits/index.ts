import type { ComponentType } from "react";
import type { Role } from "@/lib/roles";
import { ConfessorPortrait } from "./Confessor";
import { CorsairPortrait } from "./Corsair";
import { EnvoyPortrait } from "./Envoy";
import { MagnatePortrait } from "./Magnate";
import { ShadePortrait } from "./Shade";
import { WardenPortrait } from "./Warden";

/** One illustrated portrait per character. See README.md in this folder for the drawing contract. */
export const PORTRAITS: Record<Role, ComponentType> = {
  magnate: MagnatePortrait,
  shade: ShadePortrait,
  corsair: CorsairPortrait,
  envoy: EnvoyPortrait,
  warden: WardenPortrait,
  confessor: ConfessorPortrait, // Rose & Thorn only
};
