// Which rule set this build plays. The base game leaves `rules` empty and shows nothing; a
// variant branch names itself here and lists what it changes, and that is shown on the home page
// and at the top of the in-game reference so testers know what they are playing.
export interface Variant {
  /** Short slug, also used to keep each variant's saved games apart. */
  id: string;
  name: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

export const VARIANT: Variant = {
  id: "base",
  name: "Base game",
  rules: [],
};
