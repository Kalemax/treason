"use client";
import { createContext, useContext } from "react";
import type { Role, RoleInfo } from "@/lib/roles";
import { roleInfo } from "@/lib/rules";

const CardVariantContext = createContext<string | undefined>(undefined);

/**
 * The variant the cards below it belong to, for card text that differs between variants (the
 * reworked Confessor). Wrap a game's screens in it; without it the cards read as in the base tables.
 */
export function CardVariant({ variant, children }: { variant?: string; children: React.ReactNode }) {
  return <CardVariantContext value={variant}>{children}</CardVariantContext>;
}

/** A character as the cards of the surrounding game describe it. */
export function useRoleInfo(role: Role): RoleInfo {
  return roleInfo({ variant: useContext(CardVariantContext) }, role);
}
