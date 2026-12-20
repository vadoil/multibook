import type { Product } from "@/db/schema";
import { formatPrice } from "@/lib/catalog";
import { ProductCardSurface } from "./product/ProductCardSurface";
import { productPhotos, showsCover } from "./product/photos";

export function ProductCard({ product, photoIndex, displayName, detail }: { product: Product; photoIndex?: number; displayName?: string; detail?: string }) {
  // This common insert advertises unrelated investment courses, not the pictured product.
  const photos = [...new Set(productPhotos(product))].filter(src => !src.endsWith("/8952f586a684893fbc0002bd173f19c1.jpg"));
  const out = product.stock !== null && product.stock <= 0;
  const name = product.type === "Блокноты" ? product.title.match(/["«]([^"»]+)["»]/)?.[1] : undefined;
  const kind = product.type === "Блокноты" ? /еженедельник/i.test(product.title) ? "Еженедельник" : /ежедневник/i.test(product.title) ? "Ежедневник" : "Блокнот" : product.type;
  return (
    <ProductCardSurface href={`/product/${product.slug}`} title={product.title} images={photos} cover={showsCover(product)} initialIndex={photoIndex ?? (showsCover(product) ? 0 : 1)}>
      <div className="flex flex-col gap-1 px-1 pb-1">
        <span className="shop-product-type text-xs text-muted">{kind}</span>
        <span className="line-clamp-2 font-medium leading-snug">{displayName ?? name ?? product.shortTitle}</span>
        {detail && <span className="text-xs text-muted">{detail}</span>}
        <span className="mt-1 flex items-baseline gap-2">
          <b className="text-lg">{formatPrice(product.price)}</b>
          {product.priceOld && product.priceOld > product.price && (
            <s className="text-sm text-muted">{formatPrice(product.priceOld)}</s>
          )}
          {out && <span className="text-sm text-warn">нет в наличии</span>}
        </span>
      </div>
    </ProductCardSurface>
  );
}
