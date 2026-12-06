import { Suspense } from "react";
import { AnnouncementBar } from "@/components/storefront/AnnouncementBar";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { FooterVisibility } from "@/components/storefront/FooterVisibility";
import { MobileBottomNav } from "@/components/storefront/MobileBottomNav";
import { CartProvider } from "@/components/storefront/CartProvider";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { AuthModalProvider } from "@/components/storefront/AuthModalProvider";
import { getNavigationCategoriesWithProducts } from "@/lib/catalog";

async function StorefrontHeader() {
  const navCategories = await getNavigationCategoriesWithProducts();
  return <Header categories={navCategories} />;
}

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthModalProvider>
      <CartProvider>
        <div className="min-h-screen flex flex-col bg-background text-foreground">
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
          <Suspense fallback={null}>
            <MobileBottomNav />
          </Suspense>
          <CartDrawer />
        </div>
      </CartProvider>
    </AuthModalProvider>
  );
}
