import photos from "@/components/corporate/photos.json";
import type { Product } from "@/db/schema";

// Stored slides reference these positions. Keep their order stable across releases.
export const portfolio = [1, 13, 17, 23, 21, 14, 3, 18].map((id) => photos.find((p) => p.id === id)!);
export const imagesFor = (p: Product | null, angle: string | null) =>
  angle === "business" ? portfolio.map((x) => x.src) : (p?.images ?? []);
