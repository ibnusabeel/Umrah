import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/SettingsScreen";

/** `/more/` — the More tab (S-19). Same screen as the Home gear's `/settings/`. */
export const metadata: Metadata = { title: "More" };

export default function MorePage() {
  return <SettingsScreen />;
}
