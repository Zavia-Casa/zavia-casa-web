"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

interface CloudinaryImageUploadProps {
  folder:
    | "zavia-casa/products"
    | "zavia-casa/categories"
    | "zavia-casa/banners";
  onUploaded: (secureUrl: string) => void;
}

export function CloudinaryImageUpload({
  folder,
  onUploaded,
}: CloudinaryImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      const signRes = await fetch("/api/admin/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder,
          mimeType: file.type,
          fileSizeBytes: file.size,
        }),
      });

      const signJson = (await signRes.json()) as {
        success: boolean;
        data?: {
          cloudName: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        };
        error?: { message?: string };
      };

      if (!signRes.ok || !signJson.success || !signJson.data) {
        throw new Error(
          signJson.error?.message || "Unable to authorize image upload."
        );
      }

      const { cloudName, apiKey, timestamp, signature } = signJson.data;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("folder", folder);
      formData.append("signature", signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!uploadRes.ok) {
        throw new Error("Image upload failed.");
      }

      const uploaded = (await uploadRes.json()) as { secure_url?: string };
      if (!uploaded.secure_url) {
        throw new Error("Missing image URL from upload.");
      }

      onUploaded(uploaded.secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-border-strong bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-chocolate">
        <Upload className="h-3.5 w-3.5" />
        <span>{uploading ? "Uploading..." : "Upload Image"}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={uploading}
          className="sr-only"
        />
      </label>
      {error && <p className="text-[11px] text-[#8A2C2C]">{error}</p>}
    </div>
  );
}
