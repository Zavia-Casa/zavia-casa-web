import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { AnnouncementBar } from "@/components/storefront/AnnouncementBar";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { FooterVisibility } from "@/components/storefront/FooterVisibility";
import { CartProvider } from "@/components/storefront/CartProvider";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { AuthModalProvider } from "@/components/storefront/AuthModalProvider";
import { PreIntroSplash } from "@/components/storefront/PreIntroSplash";
import {
  getFooterConfig,
  getNavigationCategoriesWithProducts,
} from "@/lib/catalog";
import { buildStorefrontGraphSchema } from "@/lib/schema";

async function StorefrontHeader() {
  const navCategories = await getNavigationCategoriesWithProducts();
  return <Header categories={navCategories} />;
}

async function StorefrontGlobalSchema() {
  const footerConfig = await getFooterConfig();
  return <JsonLd data={buildStorefrontGraphSchema(footerConfig)} />;
}

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthModalProvider>
      <CartProvider>
        <Suspense fallback={null}>
          <StorefrontGlobalSchema />
        </Suspense>
        <div className="min-h-screen flex flex-col bg-background text-foreground">
          <Suspense fallback={null}>
            <PreIntroSplash />
          </Suspense>
          <Suspense fallback={null}>
            <AnnouncementBar />
          </Suspense>
          <Suspense fallback={<Header categories={[]} />}>
            <StorefrontHeader />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Suspense fallback={null}>
            <FooterVisibility>
              <Footer />
            </FooterVisibility>
          </Suspense>
          <CartDrawer />
        </div>
      </CartProvider>
    </AuthModalProvider>
  );
}
