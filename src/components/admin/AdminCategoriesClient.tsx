"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertCategoryAction } from "@/actions/admin-catalog";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
}

export function AdminCategoriesClient({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertCategoryAction({
        name,
        slug:
          slug.trim() ||
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        description,
        imageUrl,
        displayOrder: Number.parseInt(displayOrder || "0", 10) || 0,
        isActive: true,
      });
      if (!res.success) {
        setFeedback(res.error.message);
        return;
      }
      setName("");
      setSlug("");
      setDescription("");
      setImageUrl("");
      setFeedback("Category saved.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
      >
        <h2 className="font-serif text-xl text-foreground">Add Category</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (auto if blank)"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <input
            type="number"
            min="0"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
            placeholder="Display order"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="sm:col-span-2 rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <CloudinaryImageUpload
            folder="zavia-casa/categories"
            onUploaded={(url) => setImageUrl(url)}
          />
        </div>
        {imageUrl && (
          <p className="text-[11px] text-muted truncate">Image: {imageUrl}</p>
        )}
        {feedback && <p className="text-xs text-foreground">{feedback}</p>}
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light"
        >
          {isPending ? "Saving..." : "Create Category"}
        </button>
      </form>

      <div className="rounded-[8px] border border-border bg-cream-light overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Name</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="p-3">{cat.display_order}</td>
                <td className="p-3 font-medium">{cat.name}</td>
                <td className="p-3 text-muted">/{cat.slug}</td>
                <td className="p-3">{cat.is_active ? "Active" : "Hidden"}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await upsertCategoryAction({
                          id: cat.id,
                          name: cat.name,
                          slug: cat.slug,
                          description: cat.description ?? undefined,
                          imageUrl: cat.image_url ?? undefined,
                          displayOrder: cat.display_order,
                          isActive: !cat.is_active,
                        });
                        router.refresh();
                      })
                    }
                    className="rounded border border-border-strong px-3 py-1"
                  >
                    {cat.is_active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
