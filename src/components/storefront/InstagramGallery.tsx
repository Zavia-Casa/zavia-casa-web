import Image from "next/image";
import { getInstagramGalleryConfig } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

export async function InstagramGallery() {
  const gallery = await getInstagramGalleryConfig();
  if (!gallery || gallery.items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Instagram Gallery"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-8 sm:pt-11 pb-8 sm:pb-10"
    >
      {gallery.handle && (
        <div className="text-center mb-4 sm:mb-6">
          {gallery.url ? (
            <a
              href={gallery.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-serif text-[20px] sm:text-[26px] font-normal text-foreground hover:text-chocolate transition-colors"
            >
              Follow Us {gallery.handle}
            </a>
          ) : (
            <p className="font-serif text-[20px] sm:text-[26px] font-normal text-foreground">
              Follow Us {gallery.handle}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-6 gap-1.5 sm:gap-3">
        {gallery.items.map((item) => {
          const imageUrl = optimizeCloudinaryUrl(item.imageUrl, 400);
          if (!imageUrl) return null;
          return (
            <a
              key={item.id}
              href={item.href || gallery.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden rounded-[4px] sm:rounded-[6px] border border-border/80 bg-ivory"
            >
              <Image
                src={imageUrl}
                alt={item.alt || gallery.handle}
                fill
                sizes="(max-width: 640px) 16vw, 200px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </a>
          );
        })}
      </div>
    </section>
  );
}
