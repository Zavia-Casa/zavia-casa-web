import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getActiveCategories } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

interface CategoryCardItem {
  id: string;
  name: string;
  slug: string;
  image: string | null;
}

function CategoryCard({
  category,
  className,
}: {
  category: CategoryCardItem;
  className?: string;
}) {
  return (
    <Link
      href={`/shop?category=${category.slug}`}
      className={`group flex flex-col overflow-hidden rounded-[8px] border border-border bg-cream-light transition-colors hover:border-border-strong ${className ?? ""}`}
    >
      <div className="relative aspect-[1/1.05] w-full overflow-hidden bg-ivory">
        {category.image ? (
          <Image
            src={category.image}
            alt={category.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 210px"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted">
            {category.name}
          </div>
        )}
      </div>
      <div className="flex flex-1 items-center justify-center px-2 py-2.5 sm:py-3 bg-ivory/75 border-t border-border/60 text-center">
        <span className="inline-flex items-center gap-1 text-[12.5px] sm:text-[13.5px] font-medium text-foreground group-hover:text-chocolate transition-colors">
          <span>{category.name}</span>
          <ArrowRight className="h-3 w-3 shrink-0 text-muted group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}

export async function CategorySection() {
  const dbCategories = await getActiveCategories();
  if (dbCategories.length === 0) {
    return null;
  }

  const items: CategoryCardItem[] = dbCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    image: optimizeCloudinaryUrl(c.image_url, 600),
  }));

  const desktopTrackItems = [...items, ...items];

  return (
    <section
      aria-labelledby="category-section-heading"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
    >
      <div className="mb-3.5 sm:mb-4 text-left">
        <h2
          id="category-section-heading"
          className="font-serif text-[22px] sm:text-[26px] leading-[1.15] font-normal tracking-[-0.01em] text-foreground"
        >
          Shop by Category
        </h2>
      </div>

      {/* Mobile & Tablet View — preserves current card layout with justify-content: center */}
      <div className="flex flex-wrap justify-center gap-3 sm:gap-4 lg:hidden">
        {items.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            className="w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)] md:w-[calc(33.333%-0.667rem)]"
          />
        ))}
      </div>

      {/* Desktop View — auto-slides smoothly right-to-left on hover */}
      <div className="hidden lg:block zc-category-marquee-wrapper overflow-hidden">
        <div className="zc-category-marquee flex w-max gap-4 pr-4">
          {desktopTrackItems.map((category, idx) => (
            <CategoryCard
              key={`${category.id}-${idx}`}
              category={category}
              className="w-[196px] xl:w-[205px] shrink-0"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
