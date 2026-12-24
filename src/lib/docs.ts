export interface DocumentMetadata {
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  icon: string;
  color: string;
  lastUpdated: string;
  category: string;
  order: number;
  slug: string;
}

/** Titles, descriptions and the category, in both languages, upper and lower case alike. */
export function findDocs(docs: DocumentMetadata[], query: string): DocumentMetadata[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return docs;
  return docs.filter((d) =>
    [d.title, d.titleEn, d.description, d.descriptionEn, d.category].some((text) => text?.toLowerCase().includes(wanted))
  );
}
