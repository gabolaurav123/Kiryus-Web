import { festival } from "../content/festival";
import { siteConfig } from "./config";

export type FestivalPhase = "upcoming" | "ongoing" | "past";

/** Compare instants, including the event's explicit Argentina time-zone offset. */
export function getFestivalPhase(now: Date | number = Date.now()): FestivalPhase {
  const timestamp = now instanceof Date ? now.getTime() : now;
  if (!Number.isFinite(timestamp)) throw new RangeError("Fecha de consulta inválida.");
  if (timestamp >= Date.parse(festival.endDate)) return "past";
  if (timestamp >= Date.parse(festival.startDate)) return "ongoing";
  return "upcoming";
}

// Shared navigation is rendered from the same edition snapshot in each build.
// Request-time pages should call getFestivalPhase() instead.
export const festivalPhase = getFestivalPhase();

export const festivalNextInquiryUrl = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent("Hola, Comunidad Kiryus. Quisiera recibir información sobre próximos encuentros y formas de participar en la comunidad.")}`;
