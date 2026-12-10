import { pageContent } from "@/lib/cms/server";
import type { CmsSearchParams } from "@/lib/cms/types";
import { pageMetadata } from "@/lib/metadata";
import { VillageCards } from "@/components/sections/VillageCards";
import { LegacyPreview } from "@/components/sections/LegacyPreview";
import { Closing } from "@/components/sections/Closing";
export const metadata = pageMetadata(
  "Nuestras aldeas",
  "Explora las aldeas Kiryus en Argentina y Colombia. Conoce cada territorio, sus prácticas y las posibilidades de acercarte a la comunidad.",
  "/aldeas",
);
export default async function VillagesPage({ searchParams }: { searchParams: CmsSearchParams }) {
  const copy = await pageContent("aldeas", searchParams);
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
      <section className="container directory-section">
        <VillageCards />
        <div className="directory-note">
          <span className="eyebrow">Antes de acercarte</span>
          <p>
            {copy.note}
          </p>
        </div>
      </section>
      <LegacyPreview />
      <Closing />
    </>
  );
}
