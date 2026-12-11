import {
  AlertCircle,
  AlertTriangle,
  Ban,
  BookOpen,
  Calendar,
  Clock,
  Crown,
  Droplets,
  Flower2,
  Footprints,
  Hand,
  Heart,
  HeartHandshake,
  Info,
  MapPin,
  Moon,
  Scissors,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { IconKey } from "@/lib/schema-primitives";

/**
 * The only icon vocabulary `/data` may use (DATA-MODEL §6.2). A record's `icon` string is resolved
 * here so a content typo cannot crash a screen — the schema already restricts the enum, and the
 * fallback keeps the card readable if a future key lands before this map is updated.
 */
export const ICON_MAP: Record<IconKey, LucideIcon> = {
  droplets: Droplets,
  footprints: Footprints,
  shield: Shield,
  "shield-check": ShieldCheck,
  ban: Ban,
  hand: Hand,
  scissors: Scissors,
  "flower-2": Flower2,
  heart: Heart,
  "heart-handshake": HeartHandshake,
  users: Users,
  user: User,
  crown: Crown,
  moon: Moon,
  sun: Sun,
  sparkles: Sparkles,
  "alert-triangle": AlertTriangle,
  "alert-circle": AlertCircle,
  info: Info,
  "map-pin": MapPin,
  "book-open": BookOpen,
  clock: Clock,
  calendar: Calendar,
  timer: Timer,
};

export const iconFor = (key: IconKey): LucideIcon => ICON_MAP[key] ?? Info;
