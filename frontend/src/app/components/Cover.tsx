import Image from "next/image";
import Icon from "./Icon";
import type { MediaKind } from "@/types";

/** Cover art that fills its positioned parent. Titles without art show their type's icon on its color. */
export default function Cover({ src, kind, sizes, alt = "", priority }: {
  src?: string | null;
  kind?: MediaKind;
  sizes: string;
  alt?: string;
  priority?: boolean;
}) {
  if (src) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />;
  return (
    <span className={`absolute inset-0 flex items-center justify-center ${kind ? `kind-${kind} bg-(--kind-done) text-(--on-kind)` : "bg-sunken text-ink-3"}`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
      {kind ? <Icon name={kind} size={28} /> : null}
    </span>
  );
}
