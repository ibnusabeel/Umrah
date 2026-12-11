import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/SettingsScreen";

/** `/settings/` — Home gear target (S-19). Reuses the More screen so behaviour cannot diverge. */
export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
