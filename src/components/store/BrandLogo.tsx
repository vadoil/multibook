/** Original wordmark from multi-book.ru. First complete frame, trimmed and losslessly encoded. */
export function BrandLogo({ className = "", decorative = false }: { className?: string; decorative?: boolean }) {
  return <img className={`brand-original ${className}`} src="/brand/multibook-original.webp" width={542} height={77} alt={decorative ? "" : "Multibook"} />;
}
