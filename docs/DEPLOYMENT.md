# ZAVIA CASA — Vercel Production Deployment Guide

## 1. Environment Variables (Vercel Project Settings)

Configure all variables from `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (Server-only)
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` (Live `rzp_live_*` key for production)
- `RAZORPAY_KEY_SECRET` (Server-only)
- `RAZORPAY_WEBHOOK_SECRET` (Server-only)
- `BREVO_API_KEY` (Server-only)
- `BREVO_SENDER_EMAIL` (Verified sender in Brevo)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET` (Server-only)
- `GUEST_TRACKING_SECRET` (Minimum 32-character random secret)
- `CRON_SECRET` (Minimum 16-character random secret; Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`)
- `NEXT_PUBLIC_SITE_URL` (`https://yourdomain.com`)

## 2. Supabase Production Setup

1. Run SQL migrations in `supabase/migrations/` in exact order (`0001` through `0006`).
2. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to `https://yourdomain.com`.
   - Add **Redirect URLs**: `https://yourdomain.com/auth/callback`.
3. Provision administrator account(s) following `docs/ADMIN_SETUP.md`.

## 3. Razorpay Production Webhook Setup

In **Razorpay Dashboard → Settings → Webhooks → Add New Webhook**:

- **Webhook URL**: `https://yourdomain.com/api/webhooks/razorpay`
- **Secret**: Set the exact value of `RAZORPAY_WEBHOOK_SECRET`
- **Active Events** (required):
  - `payment.captured`
  - `order.paid`
  - `payment.failed`

## 4. Brevo Setup

1. Verify your domain / sender email (`BREVO_SENDER_EMAIL`) in **Brevo → Senders & IP**.
2. Create a transactional API key and store it in `BREVO_API_KEY`.

## 5. Cloudinary Setup

1. Create a Cloudinary account and copy `Cloud Name`, `API Key`, and `API Secret`.
2. Uploads are signed server-side via `/api/admin/cloudinary/sign` into `zavia-casa/products` and `zavia-casa/categories`.

## 6. Vercel Cron

`vercel.json` schedules `/api/cron/cleanup-reservations` daily (`0 0 * * *`) so it is compatible with Vercel Hobby plans. Note that `create_order_with_reservations` also automatically releases expired reservations on-demand during checkout. If you want 5-minute periodic cleanup on Hobby, trigger `/api/cron/cleanup-reservations` from an external scheduler with `Authorization: Bearer <CRON_SECRET>`, or upgrade to Vercel Pro for `*/5 * * * *`.
