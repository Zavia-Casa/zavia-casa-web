-- ============================================================================
-- ZAVIA CASA — SUPABASE STOREFRONT DATA SEED (IDEMPOTENT)
-- Execute this script in the Supabase SQL Editor AFTER running
-- supabase/migrations/0001_schema.sql. Safe to re-run without duplicating rows.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. STORAGE BUCKET & ADMIN USER REGISTRATION
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_users (id)
SELECT id
FROM auth.users
WHERE lower(email) = 'admin@zaviacasa.com'
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 1. CATEGORIES
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (name, slug, description, image_url, is_active, display_order)
VALUES
  (
    'Hijabs & Shawls',
    'hijabs-shawls',
    'Breathable modal, silk-blend, and everyday draped hijabs and shawls.',
    '/images/cat-hijabs.jpg',
    true,
    1
  ),
  (
    'Innerwear',
    'innerwear',
    'Seamless, supportive, and whisper-soft intimates in warm neutrals.',
    '/images/cat-innerwear.jpg',
    true,
    2
  ),
  (
    'Nightwear',
    'nightwear',
    'Lustrous satin and organic cotton sleepwear designed for quiet comfort.',
    '/images/cat-nightwear.jpg',
    true,
    3
  ),
  (
    'Tops & Tunics',
    'tops-tunics',
    'Tailored linen shirts, relaxed tunics, and elevated everyday separates.',
    '/images/cat-tops.jpg',
    true,
    4
  ),
  (
    'Co-ord Sets',
    'co-ord-sets',
    'Effortlessly paired blazers, wide-leg trousers, and matching sets.',
    '/images/cat-coords.jpg',
    true,
    5
  ),
  (
    'Churidars & Sets',
    'churidars-sets',
    'Graceful kurtas, churidars, and flowing dupattas in earthy palettes.',
    '/images/cat-churidars.jpg',
    true,
    6
  ),
  (
    'Accessories',
    'accessories',
    'Structured top-handle bags, woven footwear, and understated accents.',
    '/images/banner-accessories.svg',
    true,
    7
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- ----------------------------------------------------------------------------
-- 2. COLLECTIONS
-- ----------------------------------------------------------------------------
INSERT INTO public.collections (name, slug, subtitle, description, image_url, is_active, display_order)
VALUES
  (
    'New Arrivals',
    'new-arrivals',
    'Fresh styles just in',
    'Be the first to explore our latest warm-neutral silhouettes and refined everyday essentials.',
    '/images/banner-new-arrivals.jpg',
    true,
    1
  ),
  (
    'Summer Essentials',
    'summer-essentials',
    'Light. Effortless. Essential.',
    'Airy linens, breathable modal weaves, and sunlit tones crafted for warm-weather ease.',
    '/images/banner-summer.jpg',
    true,
    2
  ),
  (
    'Accessory Edit',
    'accessories',
    'The finishing touch you deserve',
    'Structured top-handle bags, woven footwear, and understated accents in cream and travertine.',
    '/images/banner-accessories.svg',
    true,
    3
  ),
  (
    'Everyday Intimates',
    'everyday-intimates',
    'Second-skin comfort',
    'Wire-free silhouettes and satin nightwear designed to move gently with you.',
    '/images/cat-innerwear.jpg',
    true,
    4
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- ----------------------------------------------------------------------------
-- 3. SIZES MASTER TABLE
-- ----------------------------------------------------------------------------
INSERT INTO public.sizes (name, display_order, is_active)
VALUES
  ('XS', 1, true),
  ('S', 2, true),
  ('M', 3, true),
  ('L', 4, true),
  ('XL', 5, true),
  ('Standard', 6, true),
  ('One Size', 7, true),
  ('36', 8, true),
  ('37', 9, true),
  ('38', 10, true),
  ('39', 11, true),
  ('40', 12, true)
ON CONFLICT (name) DO UPDATE SET
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- ----------------------------------------------------------------------------
-- 4. COLORS MASTER TABLE (with HEX color codes)
-- ----------------------------------------------------------------------------
INSERT INTO public.colors (name, hex_code, display_order, is_active)
VALUES
  ('Mocha', '#7B5E4B', 1, true),
  ('Sand', '#D8C7B2', 2, true),
  ('Espresso', '#3B2820', 3, true),
  ('Champagne', '#E6D5BE', 4, true),
  ('Taupe', '#A69382', 5, true),
  ('Cocoa', '#5C4033', 6, true),
  ('Rose Taupe', '#B8968D', 7, true),
  ('Ivory', '#F5EFE6', 8, true),
  ('Oatmeal', '#DDD2C2', 9, true),
  ('Warm Taupe', '#9E8B7A', 10, true),
  ('Earth Taupe', '#8C7462', 11, true),
  ('Sandstone', '#C9B59C', 12, true),
  ('Cream', '#F2E9DC', 13, true),
  ('Stone', '#B5ADA3', 14, true),
  ('Natural Cream', '#EAE0D0', 15, true)
ON CONFLICT (name) DO UPDATE SET
  hex_code = EXCLUDED.hex_code,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- ----------------------------------------------------------------------------
-- 5. PRODUCTS
-- ----------------------------------------------------------------------------
WITH product_seed (
  name,
  slug,
  category_slug,
  description,
  price_paise,
  compare_at_price_paise,
  product_type,
  is_featured
) AS (
  VALUES
    (
      'Mocha Modal Draped Hijab',
      'mocha-modal-draped-hijab',
      'hijabs-shawls',
      'Featherlight modal-viscose hijab with a fluid drape and matte finish.',
      129900,
      159900,
      'variants',
      true
    ),
    (
      'Champagne Seamless Lace Bralette',
      'champagne-seamless-lace-bralette',
      'innerwear',
      'Soft-cup lace bralette with wide supportive band and invisible seams.',
      149900,
      NULL::integer,
      'variants',
      true
    ),
    (
      'Rose Taupe Satin Pajama Set',
      'rose-taupe-satin-pajama-set',
      'nightwear',
      'Relaxed button-down satin shirt paired with drawstring lounge trousers.',
      289900,
      349900,
      'variants',
      true
    ),
    (
      'Ivory Tailored Linen Tunic',
      'ivory-tailored-linen-tunic',
      'tops-tunics',
      'Crisp European linen-cotton tunic with concealed placket and relaxed cuffs.',
      219900,
      279900,
      'variants',
      true
    ),
    (
      'Oatmeal Structured Co-ord Set',
      'oatmeal-structured-co-ord-set',
      'co-ord-sets',
      'Single-breasted relaxed blazer and matching high-rise pleated trousers.',
      449900,
      NULL::integer,
      'variants',
      true
    ),
    (
      'Earth Taupe Churidar & Dupatta Set',
      'earth-taupe-churidar-dupatta-set',
      'churidars-sets',
      'Three-piece breathable viscose kurta, churidar, and sheer chiffon dupatta.',
      369900,
      429900,
      'variants',
      true
    ),
    (
      'Sleeveless Mock-Neck Summer Top',
      'sleeveless-mock-neck-summer-top',
      'tops-tunics',
      'Minimalist sleeveless linen-blend top with subtle front seam detailing.',
      169900,
      229900,
      'variants',
      false
    ),
    (
      'Travertine Top-Handle Handbag',
      'travertine-top-handle-handbag',
      'accessories',
      'Structured vegan pebble leather satchel with brushed brass clasp.',
      329900,
      NULL::integer,
      'variants',
      false
    ),
    (
      'Natural Jute Espadrille Wedges',
      'natural-jute-espadrille-wedges',
      'accessories',
      'Hand-braided jute sole with soft organic canvas upper and ankle tie.',
      249900,
      299900,
      'variants',
      false
    )
)
INSERT INTO public.products (
  category_id,
  name,
  slug,
  description,
  price_paise,
  compare_at_price_paise,
  product_type,
  is_active,
  is_featured
)
SELECT
  c.id,
  s.name,
  s.slug,
  s.description,
  s.price_paise,
  s.compare_at_price_paise,
  s.product_type,
  true,
  s.is_featured
FROM product_seed s
LEFT JOIN public.categories c ON c.slug = s.category_slug
ON CONFLICT (slug) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_paise = EXCLUDED.price_paise,
  compare_at_price_paise = EXCLUDED.compare_at_price_paise,
  product_type = EXCLUDED.product_type,
  is_active = EXCLUDED.is_active,
  is_featured = EXCLUDED.is_featured;

-- ----------------------------------------------------------------------------
-- 6. COLLECTION <-> PRODUCT LINKS
-- ----------------------------------------------------------------------------
WITH cp_seed (collection_slug, product_slug, display_order) AS (
  VALUES
    ('new-arrivals', 'mocha-modal-draped-hijab', 1),
    ('new-arrivals', 'champagne-seamless-lace-bralette', 2),
    ('new-arrivals', 'rose-taupe-satin-pajama-set', 3),
    ('new-arrivals', 'ivory-tailored-linen-tunic', 4),
    ('new-arrivals', 'oatmeal-structured-co-ord-set', 5),
    ('new-arrivals', 'earth-taupe-churidar-dupatta-set', 6),
    ('summer-essentials', 'ivory-tailored-linen-tunic', 1),
    ('summer-essentials', 'sleeveless-mock-neck-summer-top', 2),
    ('accessories', 'travertine-top-handle-handbag', 1),
    ('accessories', 'natural-jute-espadrille-wedges', 2),
    ('everyday-intimates', 'champagne-seamless-lace-bralette', 1),
    ('everyday-intimates', 'rose-taupe-satin-pajama-set', 2)
)
INSERT INTO public.collection_products (collection_id, product_id, display_order)
SELECT
  col.id,
  p.id,
  s.display_order
FROM cp_seed s
JOIN public.collections col ON col.slug = s.collection_slug
JOIN public.products p ON p.slug = s.product_slug
ON CONFLICT (collection_id, product_id) DO UPDATE SET
  display_order = EXCLUDED.display_order;

-- ----------------------------------------------------------------------------
-- 7. PRODUCT FEATURES (key-value specifications)
-- ----------------------------------------------------------------------------
WITH feature_seed (product_slug, feature_key, feature_value, display_order) AS (
  VALUES
    ('mocha-modal-draped-hijab', 'Fabric', '100% Beechwood Modal', 0),
    ('mocha-modal-draped-hijab', 'Dimensions', '190 cm x 75 cm', 1),
    ('mocha-modal-draped-hijab', 'Care', 'Gentle hand wash cold', 2),
    ('champagne-seamless-lace-bralette', 'Fabric', 'Soft Stretch Nylon-Elastane Lace', 0),
    ('champagne-seamless-lace-bralette', 'Support', 'Wire-free everyday comfort', 1),
    ('rose-taupe-satin-pajama-set', 'Fabric', 'Matte Lustre Mulberry-Blend Satin', 0),
    ('rose-taupe-satin-pajama-set', 'Fit', 'Relaxed drape with elastic drawstring waist', 1),
    ('ivory-tailored-linen-tunic', 'Fabric', 'European Linen-Cotton Blend', 0),
    ('ivory-tailored-linen-tunic', 'Fit', 'Relaxed tailored silhouette', 1),
    ('oatmeal-structured-co-ord-set', 'Fabric', 'Breathable Suiting Viscose-Linen', 0),
    ('oatmeal-structured-co-ord-set', 'Set Includes', 'Single-breasted blazer & pleated trousers', 1),
    ('earth-taupe-churidar-dupatta-set', 'Fabric', 'Soft Viscose Kurta & Chiffon Dupatta', 0),
    ('earth-taupe-churidar-dupatta-set', 'Set Includes', 'Kurta, churidar, and matching dupatta', 1),
    ('sleeveless-mock-neck-summer-top', 'Fabric', 'Lightweight Linen-Cotton', 0),
    ('travertine-top-handle-handbag', 'Material', 'Pebbled Vegan Leather & Brushed Brass', 0),
    ('natural-jute-espadrille-wedges', 'Material', 'Organic Canvas Upper & Hand-Braided Jute', 0)
)
INSERT INTO public.product_features (product_id, feature_key, feature_value, display_order)
SELECT
  p.id,
  s.feature_key,
  s.feature_value,
  s.display_order
FROM feature_seed s
JOIN public.products p ON p.slug = s.product_slug
WHERE NOT EXISTS (
  SELECT 1
  FROM public.product_features pf
  WHERE pf.product_id = p.id
    AND pf.feature_key = s.feature_key
);

-- ----------------------------------------------------------------------------
-- 8. PRODUCT VARIANTS (linked to sizes & colors, with price_paise & compare_at_price_paise)
-- ----------------------------------------------------------------------------
WITH variant_seed (product_slug, sku, size, color, stock_quantity) AS (
  VALUES
    -- Mocha Modal Draped Hijab
    ('mocha-modal-draped-hijab', 'ZC-MMDH-STD-MOC', 'Standard', 'Mocha', 25),
    ('mocha-modal-draped-hijab', 'ZC-MMDH-STD-SND', 'Standard', 'Sand', 20),
    ('mocha-modal-draped-hijab', 'ZC-MMDH-STD-ESP', 'Standard', 'Espresso', 18),

    -- Champagne Seamless Lace Bralette
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-XS-CHP', 'XS', 'Champagne', 12),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-S-CHP', 'S', 'Champagne', 18),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-M-CHP', 'M', 'Champagne', 22),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-L-CHP', 'L', 'Champagne', 16),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-XL-CHP', 'XL', 'Champagne', 10),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-S-TPE', 'S', 'Taupe', 15),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-M-TPE', 'M', 'Taupe', 18),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-L-TPE', 'L', 'Taupe', 14),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-S-COC', 'S', 'Cocoa', 12),
    ('champagne-seamless-lace-bralette', 'ZC-CSLB-M-COC', 'M', 'Cocoa', 16),

    -- Rose Taupe Satin Pajama Set
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-S-RTP', 'S', 'Rose Taupe', 14),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-M-RTP', 'M', 'Rose Taupe', 18),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-L-RTP', 'L', 'Rose Taupe', 12),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-XL-RTP', 'XL', 'Rose Taupe', 8),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-S-IVR', 'S', 'Ivory', 10),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-M-IVR', 'M', 'Ivory', 14),
    ('rose-taupe-satin-pajama-set', 'ZC-RTSP-L-IVR', 'L', 'Ivory', 10),

    -- Ivory Tailored Linen Tunic
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-XS-IVR', 'XS', 'Ivory', 10),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-S-IVR', 'S', 'Ivory', 16),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-M-IVR', 'M', 'Ivory', 20),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-L-IVR', 'L', 'Ivory', 14),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-XL-IVR', 'XL', 'Ivory', 8),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-S-OAT', 'S', 'Oatmeal', 12),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-M-OAT', 'M', 'Oatmeal', 16),
    ('ivory-tailored-linen-tunic', 'ZC-ITLT-L-OAT', 'L', 'Oatmeal', 12),

    -- Oatmeal Structured Co-ord Set
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-S-OAT', 'S', 'Oatmeal', 10),
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-M-OAT', 'M', 'Oatmeal', 14),
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-L-OAT', 'L', 'Oatmeal', 10),
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-S-WTP', 'S', 'Warm Taupe', 8),
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-M-WTP', 'M', 'Warm Taupe', 12),
    ('oatmeal-structured-co-ord-set', 'ZC-OSCS-L-WTP', 'L', 'Warm Taupe', 8),

    -- Earth Taupe Churidar & Dupatta Set
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-S-ETP', 'S', 'Earth Taupe', 12),
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-M-ETP', 'M', 'Earth Taupe', 16),
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-L-ETP', 'L', 'Earth Taupe', 14),
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-XL-ETP', 'XL', 'Earth Taupe', 8),
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-S-SST', 'S', 'Sandstone', 10),
    ('earth-taupe-churidar-dupatta-set', 'ZC-ETCD-M-SST', 'M', 'Sandstone', 12),

    -- Sleeveless Mock-Neck Summer Top
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-XS-CRM', 'XS', 'Cream', 10),
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-S-CRM', 'S', 'Cream', 16),
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-M-CRM', 'M', 'Cream', 18),
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-L-CRM', 'L', 'Cream', 12),
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-S-STN', 'S', 'Stone', 12),
    ('sleeveless-mock-neck-summer-top', 'ZC-SMST-M-STN', 'M', 'Stone', 14),

    -- Travertine Top-Handle Handbag
    ('travertine-top-handle-handbag', 'ZC-TTHB-OS-CRM', 'One Size', 'Cream', 15),
    ('travertine-top-handle-handbag', 'ZC-TTHB-OS-ESP', 'One Size', 'Espresso', 12),

    -- Natural Jute Espadrille Wedges
    ('natural-jute-espadrille-wedges', 'ZC-NJEW-36-NCR', '36', 'Natural Cream', 8),
    ('natural-jute-espadrille-wedges', 'ZC-NJEW-37-NCR', '37', 'Natural Cream', 12),
    ('natural-jute-espadrille-wedges', 'ZC-NJEW-38-NCR', '38', 'Natural Cream', 14),
    ('natural-jute-espadrille-wedges', 'ZC-NJEW-39-NCR', '39', 'Natural Cream', 12),
    ('natural-jute-espadrille-wedges', 'ZC-NJEW-40-NCR', '40', 'Natural Cream', 8)
)
INSERT INTO public.product_variants (
  product_id,
  sku,
  size,
  color,
  size_id,
  color_id,
  stock_quantity,
  price_paise,
  compare_at_price_paise,
  is_active
)
SELECT
  p.id,
  s.sku,
  s.size,
  s.color,
  sz.id,
  cl.id,
  s.stock_quantity,
  p.price_paise,
  p.compare_at_price_paise,
  true
FROM variant_seed s
JOIN public.products p ON p.slug = s.product_slug
LEFT JOIN public.sizes sz ON sz.name = s.size
LEFT JOIN public.colors cl ON cl.name = s.color
ON CONFLICT (product_id, size, color) DO UPDATE SET
  sku = EXCLUDED.sku,
  size_id = EXCLUDED.size_id,
  color_id = EXCLUDED.color_id,
  stock_quantity = EXCLUDED.stock_quantity,
  price_paise = EXCLUDED.price_paise,
  compare_at_price_paise = EXCLUDED.compare_at_price_paise,
  is_active = EXCLUDED.is_active;

-- ----------------------------------------------------------------------------
-- 9. VARIANT IMAGES (color-wise images attached to variants)
-- ----------------------------------------------------------------------------
WITH image_seed (product_slug, cloudinary_url, alt_text, display_order) AS (
  VALUES
    ('mocha-modal-draped-hijab', '/images/cat-hijabs.jpg', 'Mocha Modal Draped Hijab', 0),
    ('champagne-seamless-lace-bralette', '/images/cat-innerwear.jpg', 'Champagne Seamless Lace Bralette', 0),
    ('rose-taupe-satin-pajama-set', '/images/cat-nightwear.jpg', 'Rose Taupe Satin Pajama Set', 0),
    ('ivory-tailored-linen-tunic', '/images/cat-tops.jpg', 'Ivory Tailored Linen Tunic', 0),
    ('oatmeal-structured-co-ord-set', '/images/cat-coords.jpg', 'Oatmeal Structured Co-ord Set', 0),
    ('earth-taupe-churidar-dupatta-set', '/images/cat-churidars.jpg', 'Earth Taupe Churidar & Dupatta Set', 0),
    ('sleeveless-mock-neck-summer-top', '/images/banner-summer.jpg', 'Sleeveless Mock-Neck Summer Top', 0),
    ('travertine-top-handle-handbag', '/images/banner-accessories.svg', 'Travertine Top-Handle Handbag', 0),
    ('natural-jute-espadrille-wedges', '/images/ig-shoes.jpg', 'Natural Jute Espadrille Wedges', 0)
)
INSERT INTO public.product_images (product_id, variant_id, cloudinary_url, alt_text, display_order)
SELECT
  p.id,
  pv.id,
  s.cloudinary_url,
  s.alt_text || ' - ' || pv.color,
  s.display_order
FROM image_seed s
JOIN public.products p ON p.slug = s.product_slug
JOIN public.product_variants pv ON pv.product_id = p.id
WHERE NOT EXISTS (
  SELECT 1
  FROM public.product_images pi
  WHERE pi.product_id = p.id
    AND pi.variant_id = pv.id
    AND pi.cloudinary_url = s.cloudinary_url
);

-- ----------------------------------------------------------------------------
-- 10. SITE SETTINGS (shipping, announcement bar, hero, promos, instagram, footer, about, contact)
-- ----------------------------------------------------------------------------
INSERT INTO public.site_settings (key, value)
VALUES
  (
    'shipping_config',
    '{
      "free_shipping_threshold_paise": 99900,
      "standard_shipping_paise": 9900
    }'::jsonb
  ),
  (
    'announcement_bar',
    '{
      "messages": [
        "Free Shipping on Orders Over ₹999",
        "Easy Returns within 30 Days"
      ],
      "links": [
        { "label": "Track Order", "href": "/orders/track" },
        { "label": "Help Center", "href": "/contact" }
      ]
    }'::jsonb
  ),
  (
    'hero_banner',
    '{
      "slides": [
        {
          "id": "hero-1",
          "title_lines": ["Timeless Style.", "Modern Elegance."],
          "subtitle": "Elegant, everyday pieces, designed to make you feel confident.",
          "cta_label": "Shop New Arrivals",
          "cta_href": "/collections/new-arrivals",
          "image_url": "/images/hero-model.jpg",
          "image_alt": "Model wearing Zavia Casa draped taupe hijab and cream silk blouse"
        }
      ]
    }'::jsonb
  ),
  (
    'promo_banners',
    '{
      "featured": {
        "title": "New Arrivals",
        "subtitle": "Fresh styles just in. Be the first to shop our latest drops.",
        "cta_label": "Shop All",
        "cta_href": "/collections/new-arrivals",
        "image_url": "/images/banner-new-arrivals.jpg",
        "image_alt": "New Arrivals curated neutral garment rack"
      },
      "dual": [
        {
          "id": "summer-essentials",
          "title_lines": ["Summer", "Essentials"],
          "subtitle": "Light. Effortless. Essential.",
          "badge": "UP TO 30% OFF",
          "cta_label": "Shop All",
          "cta_href": "/collections/summer-essentials",
          "image_url": "/images/banner-summer.jpg",
          "image_alt": "Summer Essentials collection"
        },
        {
          "id": "accessory-edit",
          "title_lines": ["Accessory", "Edit"],
          "subtitle": "The finishing touch you deserve.",
          "badge": null,
          "cta_label": "Shop Accessories",
          "cta_href": "/collections/accessories",
          "image_url": "/images/banner-accessories.svg",
          "image_alt": "Accessory Edit structured cream handbag"
        }
      ]
    }'::jsonb
  ),
  (
    'instagram_gallery',
    '{
      "handle": "@zaviacasa",
      "url": "https://instagram.com/zaviacasa",
      "items": [
        {
          "id": "ig-1",
          "image_url": "/images/cat-hijabs.jpg",
          "alt": "Draped mocha hijab editorial look",
          "href": "https://instagram.com/zaviacasa"
        },
        {
          "id": "ig-2",
          "image_url": "/images/ig-fabric.svg",
          "alt": "Warm champagne silk and modal fabric drape",
          "href": "https://instagram.com/zaviacasa"
        },
        {
          "id": "ig-3",
          "image_url": "/images/banner-new-arrivals.jpg",
          "alt": "Neutral capsule wardrobe rack at Zavia Casa",
          "href": "https://instagram.com/zaviacasa"
        },
        {
          "id": "ig-4",
          "image_url": "/images/cat-tops.jpg",
          "alt": "Ivory tailored linen tunic",
          "href": "https://instagram.com/zaviacasa"
        },
        {
          "id": "ig-5",
          "image_url": "/images/ig-flowers.jpg",
          "alt": "Dried botanicals on cream studio table",
          "href": "https://instagram.com/zaviacasa"
        },
        {
          "id": "ig-6",
          "image_url": "/images/ig-shoes.jpg",
          "alt": "Cream canvas and jute espadrille wedges",
          "href": "https://instagram.com/zaviacasa"
        }
      ]
    }'::jsonb
  ),
  (
    'footer_config',
    '{
      "tagline": "Timeless fashion for the modern woman. Effortless style, every day.",
      "copyright": "© 2026 Zavia Casa. All Rights Reserved.",
      "social_links": {
        "instagram": "https://instagram.com/zaviacasa",
        "facebook": null,
        "pinterest": null,
        "tiktok": null,
        "youtube": null
      },
      "columns": [
        {
          "title": "Customer Care",
          "links": [
            { "label": "Track Order", "href": "/orders/track" },
            { "label": "Returns & Exchanges", "href": "/contact#returns" },
            { "label": "Shipping Info", "href": "/contact#shipping" },
            { "label": "Size Guide", "href": "/contact#size-guide" },
            { "label": "FAQ", "href": "/contact#faq" },
            { "label": "Contact Us", "href": "/contact" }
          ]
        },
        {
          "title": "About",
          "links": [
            { "label": "Our Story", "href": "/about" },
            { "label": "Sustainability", "href": "/about#sustainability" },
            { "label": "Careers", "href": "/about#careers" },
            { "label": "Press", "href": "/about#press" }
          ]
        },
        {
          "title": "Legal",
          "links": [
            { "label": "Terms & Conditions", "href": "/contact#terms" },
            { "label": "Privacy Policy", "href": "/contact#privacy" },
            { "label": "Cookie Policy", "href": "/contact#cookies" }
          ]
        }
      ]
    }'::jsonb
  ),
  (
    'about_page',
    '{
      "eyebrow": "Our Story",
      "headline": "Quiet luxury for everyday moments.",
      "body": "Zavia Casa was founded on a simple belief: what you wear closest to your skin and through your daily rituals should feel effortless, considered, and enduring. From breathable modal hijabs and seamless intimates to tailored linen separates, every piece is designed in warm, grounding neutrals.",
      "cta_label": "Explore the Collection",
      "cta_href": "/shop",
      "image_url": "/images/banner-new-arrivals.jpg",
      "image_alt": "Zavia Casa curated neutral wardrobe rack",
      "pillars": [
        {
          "id": "sustainability",
          "title": "Natural Fibres",
          "description": "We prioritize European linen, beechwood modal, organic cotton, and soft-touch satin selected for breathability in warm climates."
        },
        {
          "id": "careers",
          "title": "Thoughtful Fit",
          "description": "Every silhouette is wear-tested across sizes to ensure comfort, modesty, and clean drape without restrictive tailoring."
        },
        {
          "id": "press",
          "title": "Small-Batch Craft",
          "description": "We produce in mindful quantities with trusted atelier partners, minimizing excess inventory and honoring garment longevity."
        }
      ]
    }'::jsonb
  ),
  (
    'contact_page',
    '{
      "eyebrow": "Customer Care",
      "headline": "Contact & Help Center",
      "subtitle": "We are here to help with sizing guidance, order tracking, and returns.",
      "cards": [
        {
          "id": "track-order",
          "title": "Track Order",
          "body": "Order tracking links are emailed automatically once your parcel ships. You can also check your order status anytime on our Order Tracking page."
        },
        {
          "id": "returns",
          "title": "Returns & Exchanges",
          "body": "Easy 30-day returns on unworn items with original tags attached. Intimates must remain sealed for hygiene."
        },
        {
          "id": "faq",
          "title": "Size Guide & Legal",
          "body": "Detailed garment measurements are listed on each product page. Contact our team for personalized fit recommendations or legal inquiries."
        }
      ]
    }'::jsonb
  )
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value;

COMMIT;
