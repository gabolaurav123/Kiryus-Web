import { pageContent } from "@/lib/cms/server";
import type { CmsSearchParams } from "@/lib/cms/types";
import { pageMetadata } from "@/lib/metadata";
import { ParticipationForm } from "@/components/sections/ParticipationForm";
import { Photo } from "@/components/ui/Photo";
import { getImage } from "@/content/images";
import { Compass, HandHeart, House, Sprout } from "lucide-react";
import { isCrmConfigured } from "@/lib/crm/server";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Encuentra tu forma de participar",
  "Consulta visitas, voluntariado, estadías y colaboraciones en Kiryus. Prepara tu mensaje y conversa directamente con la comunidad por WhatsApp.",
  "/involucrate",
);
export default async function ParticipatePage({ searchParams }: { searchParams: CmsSearchParams }) {
  const copy = await pageContent("involucrate", searchParams);
  return (
    <>
      <section className="page-hero container">
        <p className="eyebrow">{copy.label}</p>
        <div className="page-hero-grid">
          <h1>
            {copy.title}
            <br />
            <em>{copy.accent}</em>
          </h1>
          <p>
            {copy.intro}
          </p>
        </div>
      </section>
      <section className="container form-layout">
        <aside className="participation-aside">
          <Photo image={getImage("comunidad-colaboracion")} />
          <h2>{copy.aside}</h2>
          <ul>
            <li>
              <Compass size={21} aria-hidden="true" />
              Visitar y conocer
            </li>
            <li>
              <HandHeart size={21} aria-hidden="true" />
              Aportar como voluntario
            </li>
            <li>
              <House size={21} aria-hidden="true" />
              Consultar una estadía
            </li>
            <li>
              <Sprout size={21} aria-hidden="true" />
              Proponer una colaboración
            </li>
          </ul>
          <p>
            Las condiciones, tareas, aportes y disponibilidad se acuerdan con
            cada aldea. Esta consulta no confirma una reserva.
          </p>
        </aside>
        <ParticipationForm crmEnabled={isCrmConfigured()} />
      </section>
    </>
  );
}
