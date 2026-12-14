export const kinds = {
  articulo: "Publicación", evento: "Evento", curso: "Curso", taller: "Taller",
  plan: "Plan", ebook: "E-book", producto: "Producto", seccion: "Sección de inicio",
};
export const states = { draft: "Borrador", published: "Publicado", hidden: "Oculto", deleted: "Papelera" };
export const currencies = ["COP", "ARS", "USD", "BOB", "EUR"];
export type Kind = keyof typeof kinds;
export type Item = {
  id: string; kind: Kind; title: string; summary: string; body: string; link: string;
  date: string; location: string; price: number | null; currency: string; stock: number | null;
  status: keyof typeof states; version: number; updated: string; author: string;
};
export type Sale = {
  id: string; item: string; title: string; buyer: string; email: string; phone: string; seller: string; seller_id: string;
  units: number; total: number; currency: string; notes: string; created: string; cancelled: boolean;
};
export function amount(value: number | null, currency: string) {
  if (value === null) return "Consultar";
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(value) + " " + currency;
}
export function saleable(kind: Kind) { return kind !== "articulo" && kind !== "seccion"; }
export const herbalId = "botiquin-herbal";
