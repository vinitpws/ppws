import type { Area, City, Pincode } from "@/types/location";

/**
 * Converts a text string into an SEO-friendly URL slug.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Filters a list of Area entities against search query across name, slug, city name, and pincode.
 */
export function filterAreas(
  areas: Area[],
  query: string,
  cityMap: Map<string, City>,
  pincodeMap: Map<string, Pincode>
): Area[] {
  if (!query.trim()) return areas;
  const q = query.toLowerCase().trim();

  return areas.filter((a) => {
    const nameMatch = a.name.toLowerCase().includes(q);
    const slugMatch = a.slug?.toLowerCase().includes(q);
    const cityName = cityMap.get(a.city_id)?.name.toLowerCase() || "";
    const cityMatch = cityName.includes(q);
    const pincode = pincodeMap.get(a.pincode_id)?.code.toLowerCase() || "";
    const pincodeMatch = pincode.includes(q);
    return nameMatch || slugMatch || cityMatch || pincodeMatch;
  });
}
