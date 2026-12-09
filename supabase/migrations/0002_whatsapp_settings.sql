-- Allow public read access to whatsapp_config in site_settings alongside existing storefront keys
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;

CREATE POLICY "site_settings_public_read"
  ON public.site_settings FOR SELECT TO anon, authenticated
  USING (
    key IN (
      'shipping_config',
      'announcement_bar',
      'hero_banner',
      'promo_banners',
      'instagram_gallery',
      'footer_config',
      'about_page',
      'contact_page',
      'whatsapp_config'
    )
    OR public.is_admin()
  );
