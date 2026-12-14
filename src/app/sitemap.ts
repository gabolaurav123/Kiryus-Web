import type { MetadataRoute } from "next";
import { getPublishedArticles } from "@/lib/articles";
import { publishedItems } from "@/lib/catalog/store";
import { herbalId } from "@/lib/catalog/types";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteConfig.indexable) return [];
  const pages = [
    "/",
    "/evento",
    "/nosotros",
    "/red",
    "/regeneracion",
    "/vida-en-comunidad",
    "/aldeas",
    "/aldeas/argentina",
    "/aldeas/colombia",
    "/legado/espana",
    "/involucrate",
    "/blog",
    "/contacto",
    "/privacidad",
  ];
  return [
    ...pages.map((page) => ({ url: new URL(page, siteConfig.url).toString() })),
    ...(await publishedItems()).filter(item=>item.id!==herbalId).map(item=>({
      url: new URL("/recursos/"+item.id,siteConfig.url).toString(),
      lastModified: item.updated,
    })),
    ...(await getPublishedArticles()).map(({ frontmatter }) => ({
      url: new URL(`/blog/${frontmatter.slug}`, siteConfig.url).toString(),
      lastModified: frontmatter.updatedAt ?? frontmatter.date,
    })),
  ];
}
