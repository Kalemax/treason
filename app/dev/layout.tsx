import { notFound } from "next/navigation";

// Preview pages for working on the UI. Never served in production.
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
