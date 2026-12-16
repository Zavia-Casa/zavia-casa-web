export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PaymentStatus =
  | "pending"
  | "authorized"
  | "paid"
  | "failed"
  | "refunded";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "reconciliation_required";

export type ReservationStatus = "active" | "consumed" | "released" | "expired";
export type PaymentRecordStatus =
  | "created"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded";
export type EmailOutboxStatus = "pending" | "sent" | "failed";
export type NewsletterStatus = "subscribed" | "unsubscribed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      admin_users: {
        Row: {
          id: string;
          created_at: string;
        };
        Insert: {
          id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          name: string;
          slug: string;
          subtitle: string | null;
          description: string | null;
          image_url: string | null;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          subtitle?: string | null;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          subtitle?: string | null;
          description?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string | null;
          name: string;
          slug: string;
          product_code: string | null;
          description: string;
          price_paise: number;
          compare_at_price_paise: number | null;
          is_active: boolean;
          is_featured: boolean;
          product_type: "single" | "variants";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          slug: string;
          product_code?: string | null;
          description?: string;
          price_paise: number;
          compare_at_price_paise?: number | null;
          is_active?: boolean;
          is_featured?: boolean;
          product_type?: "single" | "variants";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          name?: string;
          slug?: string;
          product_code?: string | null;
          description?: string;
          price_paise?: number;
          compare_at_price_paise?: number | null;
          is_active?: boolean;
          is_featured?: boolean;
          product_type?: "single" | "variants";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      collection_products: {
        Row: {
          collection_id: string;
          product_id: string;
          display_order: number;
        };
        Insert: {
          collection_id: string;
          product_id: string;
          display_order?: number;
        };
        Update: {
          collection_id?: string;
          product_id?: string;
          display_order?: number;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          cloudinary_url: string;
          alt_text: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          variant_id?: string | null;
          cloudinary_url: string;
          alt_text?: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          variant_id?: string | null;
          cloudinary_url?: string;
          alt_text?: string;
          display_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      product_features: {
        Row: {
          id: string;
          product_id: string;
          feature_key: string;
          feature_value: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          feature_key: string;
          feature_value: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          feature_key?: string;
          feature_value?: string;
          display_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      sizes: {
        Row: {
          id: string;
          name: string;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      colors: {
        Row: {
          id: string;
          name: string;
          hex_code: string;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          hex_code: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          hex_code?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          size: string;
          color: string;
          size_id: string | null;
          color_id: string | null;
          stock_quantity: number;
          price_paise: number | null;
          compare_at_price_paise: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          sku: string;
          size: string;
          color: string;
          size_id?: string | null;
          color_id?: string | null;
          stock_quantity?: number;
          price_paise?: number | null;
          compare_at_price_paise?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          sku?: string;
          size?: string;
          color?: string;
          size_id?: string | null;
          color_id?: string | null;
          stock_quantity?: number;
          price_paise?: number | null;
          compare_at_price_paise?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          shipping_address_line1: string;
          shipping_address_line2: string | null;
          shipping_landmark: string | null;
          shipping_city: string;
          shipping_district: string | null;
          shipping_state: string;
          shipping_postal_code: string;
          shipping_country: string;
          subtotal_paise: number;
          discount_paise: number;
          shipping_paise: number;
          total_paise: number;
          payment_status: PaymentStatus;
          order_status: OrderStatus;
          tracking_id: string | null;
          courier_name: string | null;
          tracking_url: string | null;
          guest_tracking_token_hash: string | null;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id?: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          shipping_address_line1: string;
          shipping_address_line2?: string | null;
          shipping_landmark?: string | null;
          shipping_city: string;
          shipping_district?: string | null;
          shipping_state: string;
          shipping_postal_code: string;
          shipping_country?: string;
          subtotal_paise: number;
          discount_paise?: number;
          shipping_paise?: number;
          total_paise: number;
          payment_status?: PaymentStatus;
          order_status?: OrderStatus;
          tracking_id?: string | null;
          courier_name?: string | null;
          tracking_url?: string | null;
          guest_tracking_token_hash?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string | null;
          customer_name?: string;
          customer_email?: string;
          customer_phone?: string;
          shipping_address_line1?: string;
          shipping_address_line2?: string | null;
          shipping_landmark?: string | null;
          shipping_city?: string;
          shipping_district?: string | null;
          shipping_state?: string;
          shipping_postal_code?: string;
          shipping_country?: string;
          subtotal_paise?: number;
          discount_paise?: number;
          shipping_paise?: number;
          total_paise?: number;
          payment_status?: PaymentStatus;
          order_status?: OrderStatus;
          tracking_id?: string | null;
          courier_name?: string | null;
          tracking_url?: string | null;
          guest_tracking_token_hash?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          product_name: string;
          variant_size: string;
          variant_color: string;
          sku: string;
          unit_price_paise: number;
          quantity: number;
          line_total_paise: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name: string;
          variant_size: string;
          variant_color: string;
          sku: string;
          unit_price_paise: number;
          quantity: number;
          line_total_paise: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name?: string;
          variant_size?: string;
          variant_color?: string;
          sku?: string;
          unit_price_paise?: number;
          quantity?: number;
          line_total_paise?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      inventory_reservations: {
        Row: {
          id: string;
          variant_id: string;
          order_id: string;
          quantity: number;
          status: ReservationStatus;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          variant_id: string;
          order_id: string;
          quantity: number;
          status?: ReservationStatus;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          variant_id?: string;
          order_id?: string;
          quantity?: number;
          status?: ReservationStatus;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          provider: string;
          provider_order_id: string | null;
          provider_payment_id: string | null;
          amount_paise: number;
          currency: string;
          status: PaymentRecordStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          provider?: string;
          provider_order_id?: string | null;
          provider_payment_id?: string | null;
          amount_paise: number;
          currency?: string;
          status?: PaymentRecordStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          provider?: string;
          provider_order_id?: string | null;
          provider_payment_id?: string | null;
          amount_paise?: number;
          currency?: string;
          status?: PaymentRecordStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_webhook_events: {
        Row: {
          id: string;
          provider: string;
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          provider?: string;
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          provider?: string;
          event_id?: string;
          event_type?: string;
          payload?: Json;
          processed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      order_status_history: {
        Row: {
          id: string;
          order_id: string;
          from_status: string | null;
          to_status: string;
          note: string | null;
          changed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          from_status?: string | null;
          to_status: string;
          note?: string | null;
          changed_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          from_status?: string | null;
          to_status?: string;
          note?: string | null;
          changed_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      email_outbox: {
        Row: {
          id: string;
          recipient_email: string;
          template_key: string;
          subject: string;
          payload: Json;
          status: EmailOutboxStatus;
          attempts: number;
          last_error: string | null;
          dedup_key: string | null;
          scheduled_at: string;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_email: string;
          template_key: string;
          subject: string;
          payload?: Json;
          status?: EmailOutboxStatus;
          attempts?: number;
          last_error?: string | null;
          dedup_key?: string | null;
          scheduled_at?: string;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          recipient_email?: string;
          template_key?: string;
          subject?: string;
          payload?: Json;
          status?: EmailOutboxStatus;
          attempts?: number;
          last_error?: string | null;
          dedup_key?: string | null;
          scheduled_at?: string;
          sent_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          email: string;
          status: NewsletterStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          status?: NewsletterStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          status?: NewsletterStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          full_name: string;
          phone: string;
          address_line1: string;
          landmark: string | null;
          city: string;
          district: string;
          state: string;
          postal_code: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label?: string;
          full_name: string;
          phone: string;
          address_line1: string;
          landmark?: string | null;
          city: string;
          district: string;
          state: string;
          postal_code: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          label?: string;
          full_name?: string;
          phone?: string;
          address_line1?: string;
          landmark?: string | null;
          city?: string;
          district?: string;
          state?: string;
          postal_code?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          user_id: string;
          variant_id: string;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          variant_id: string;
          quantity: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          variant_id?: string;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          key: string;
          value: Json;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          value?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
