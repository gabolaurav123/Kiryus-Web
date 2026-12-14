import { pageContent } from "@/lib/cms/server";
import type { CmsSearchParams } from "@/lib/cms/types";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, ArrowUpRight, Leaf, Users } from "lucide-react";
import { Published } from "@/components/sections/Published";
import { publishedItems } from "@/lib/catalog/store";
import { herbalId } from "@/lib/catalog/types";
import { herbalBook } from "@/content/botiquin-herbal";
import styles from "./Resources.module.css";
import {
  articleCategories,
  formatArticleDate,
  getPublishedArticles,
} from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { pageMetadata } from "@/lib/metadata";
import { Photo } from "@/components/ui/Photo";
import { getImage } from "@/content/images";

export const metadata = {
  ...pageMetadata(
    "Cuaderno y recursos de Kiryus",
    "Historias, aprendizajes y prácticas de la Comunidad Kiryus. Explora los territorios y las personas que dan vida al proyecto.",
    "/blog",
  ),
  robots: { index: siteConfig.indexable, follow: siteConfig.indexable },
};

type BlogPageProps = { searchParams: CmsSearchParams };

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const copy = await pageContent("blog", searchParams);
  const articles = await getPublishedArticles();
  const items = await publishedItems();
  const book = items.find(row=>row.id===herbalId);
  const resources = items.filter(row=>row.id!==herbalId&&row.kind!=="seccion"&&row.kind!=="evento");
  const query = await searchParams;
  const search =
    typeof query.q === "string" ? query.q.slice(0, 100).trim() : "";
  const category =
    typeof query.categoria === "string" &&
    Object.hasOwn(articleCategories, query.categoria)
      ? query.categoria
      : "";
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es");
  const visibleArticles = articles.filter(
    ({ frontmatter: article }) =>
      (!category || article.category === category) &&
      (!search ||
        normalize(
          `${article.title} ${article.summary} ${articleCategories[article.category]}`,
        ).includes(normalize(search))),
  );
  const matches = resources.filter(row=>!category&&normalize(row.title+" "+row.summary).includes(normalize(search)));
  const availableCategories = Object.entries(articleCategories).filter(
    ([key]) => articles.some(({ frontmatter }) => frontmatter.category === key),
  );
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{copy.label}</p>
          <h1>{copy.title}</h1>
          <p className="page-hero-intro">
            {copy.intro}
          </p>
        </div>
      </section>
      <section id="recursos" className={`container ${styles.resources}`} aria-labelledby="resources-title">
        <div className={styles.heading}><h2 id="resources-title">{copy.resources}</h2><p>{copy.resourcesIntro}</p></div>
        <div className={styles.grid}>
          {[
            ...(book?[{ href: herbalBook.sectionHref, Icon: BookOpen, tag: "E-book · 5 tomos", title: book.title, detail: book.summary, cta: "Ver el e-book" }]:[]),
            { href: "/regeneracion", Icon: Leaf, tag: "Prácticas en el territorio", title: "Habitar y regenerar", detail: "Permacultura, bioconstrucción y cuidado de los recursos en la propuesta de Kiryus.", cta: "Explorar las prácticas" },
            { href: "/vida-en-comunidad", Icon: Users, tag: "La vida cotidiana", title: "Construir comunidad", detail: "Acércate a las tareas, los acuerdos y los encuentros que dan forma a una aldea.", cta: "Conocer la convivencia" },
          ].map(({ href, Icon, tag, title, detail, cta }) => <Link href={href} key={href} className={styles.card}>
            <div className={styles.cardTop}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /><span>{tag}</span></div>
            <h3>{title}</h3><p>{detail}</p><span className={styles.cardCta}>{cta}<ArrowUpRight size={19} aria-hidden="true" /></span>
          </Link>)}
        </div>
      </section>
      <section
        className={articles.length || resources.length ? "section" : undefined}
        aria-label={
          articles.length || resources.length ? "Artículos publicados" : "Explora la comunidad"
        }
      >
        <div className="container">
          {articles.length === 0 && !resources.length ? (
            <div className="blog-empty">
              <div className="blog-empty-photo"><Photo image={getImage("comunidad-interior")} sizes="(max-width: 700px) 100vw, 50vw" /><span>El cuaderno de la comunidad</span></div>
              <div className="blog-empty-copy">
              <BookOpen size={48} strokeWidth={1.25} aria-hidden="true" />
              <h2>Las historias empiezan en el territorio.</h2>
              <p>
                Las crónicas de la comunidad se sumarán a este cuaderno cuando
                estén listas. Mientras tanto, conoce nuestra historia y los
                territorios que la hacen posible.
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "flex-start",
                  gap: "1rem",
                }}
              >
                <Link href="/nosotros" className="button">
                  Conoce la comunidad{" "}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/aldeas" className="button button-outline">
                  Explora las aldeas{" "}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </div>
              </div>
            </div>
          ) : (
            <>
              <form
                key={`${search}:${category}`}
                action="/blog"
                method="get"
                role="search"
                aria-label="Buscar historias"
                className="blog-toolbar"
              >
                <label
                  htmlFor="article-search"
                  style={{ display: "grid", gap: ".5rem" }}
                >
                  Buscar en el cuaderno
                  <input
                    id="article-search"
                    name="q"
                    type="search"
                    defaultValue={search}
                    maxLength={100}
                    placeholder="Una práctica, una historia…"
                  />
                </label>
                <label
                  htmlFor="article-category"
                  style={{ display: "grid", gap: ".5rem" }}
                >
                  Categoría
                  <select
                    id="article-category"
                    name="categoria"
                    defaultValue={category}
                  >
                    <option value="">Todas las categorías</option>
                    {availableCategories.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="button">
                  Buscar
                </button>
                {(search || category) && (
                  <Link href="/blog" className="button button-outline">
                    Ver todas
                  </Link>
                )}
              </form>
              <Published items={matches} title="Lo nuevo en Kiryus" />
              {visibleArticles.length === 0 && !matches.length && (
                <div className="prose">
                  <h2>No encontramos historias con esa búsqueda.</h2>
                  <p>Prueba otra palabra o explora todas las categorías.</p>
                </div>
              )}
              <div className="blog-grid">
                {visibleArticles.map(({ frontmatter: article }) => (
                  <article key={article.slug} className="article-card">
                    {article.cover && (
                      <Link
                        href={`/blog/${article.slug}`}
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        <Image
                          src={article.cover.src}
                          alt=""
                          width={article.cover.width}
                          height={article.cover.height}
                          sizes="(max-width: 768px) 100vw, 40vw"
                          style={{
                            width: "100%",
                            height: "auto",
                            borderRadius: "1rem",
                          }}
                        />
                      </Link>
                    )}
                    <p className="eyebrow">
                      {articleCategories[article.category]}
                    </p>
                    <h2>
                      <Link href={`/blog/${article.slug}`}>
                        {article.title}
                      </Link>
                    </h2>
                    <p>{article.summary}</p>
                    <p className="article-meta">
                      <time dateTime={article.date}>
                        {formatArticleDate(article.date)}
                      </time>{" "}
                      · {article.author.name}
                    </p>
                    <Link
                      href={`/blog/${article.slug}`}
                      className="button button-outline"
                      aria-label={`Leer: ${article.title}`}
                    >
                      Leer la historia{" "}
                      <ArrowUpRight size={18} aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
