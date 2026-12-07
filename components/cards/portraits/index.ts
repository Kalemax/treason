import type { ComponentType } from "react";
import type { Role } from "@/lib/roles";
import { BrigandPortrait } from "./Brigand";
import { CastellanPortrait } from "./Castellan";
import { ChangelingPortrait } from "./Changeling";
import { ConfessorPortrait } from "./Confessor";
import { CorsairPortrait } from "./Corsair";
import { EnvoyPortrait } from "./Envoy";
import { MagnatePortrait } from "./Magnate";
import { PoisonerPortrait } from "./Poisoner";
import { ShadePortrait } from "./Shade";
import { UsurerPortrait } from "./Usurer";
import { WardenPortrait } from "./Warden";

/** One illustrated portrait per character. See README.md in this folder for the drawing contract. */
export const PORTRAITS: Record<Role, ComponentType> = {
  magnate: MagnatePortrait,
  shade: ShadePortrait,
  corsair: CorsairPortrait,
  envoy: EnvoyPortrait,
  warden: WardenPortrait,
  usurer: UsurerPortrait,
  poisoner: PoisonerPortrait,
  castellan: CastellanPortrait,
  brigand: BrigandPortrait,
  changeling: ChangelingPortrait,
  confessor: ConfessorPortrait, // Rose & Thorn only
};
