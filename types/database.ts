export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          country_code: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          line1: string
          line2: string | null
          phone: string
          postal_code: string | null
          recipient_name: string
          region: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city: string
          country_code?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          line1: string
          line2?: string | null
          phone: string
          postal_code?: string | null
          recipient_name: string
          region?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          country_code?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          line1?: string
          line2?: string | null
          phone?: string
          postal_code?: string | null
          recipient_name?: string
          region?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          created_at: string
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "admin_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          context: NonNullable<Json>
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          role: Database["public"]["Enums"]["ai_role"]
          token_count: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role: Database["public"]["Enums"]["ai_role"]
          token_count?: number | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: Database["public"]["Enums"]["ai_role"]
          token_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          id: number
          ip: unknown
          new_data: Json | null
          occurred_at: string
          old_data: Json | null
          record_id: string | null
          table_name: string
          table_schema: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          id?: never
          ip?: unknown
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          table_schema?: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          id?: never
          ip?: unknown
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          table_schema?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          cart_id: string
          created_at: string
          id: string
          quantity: number
          unit_price_xof: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string
          id?: string
          quantity?: number
          unit_price_xof?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          cart_id?: string
          created_at?: string
          id?: string
          quantity?: number
          unit_price_xof?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          created_at: string
          id: string
          status: Database["public"]["Enums"]["cart_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["cart_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["cart_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          accent_color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          image_path: string | null
          is_active: boolean
          meta_description: string | null
          meta_title: string | null
          name: string
          parent_id: string | null
          position: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name: string
          parent_id?: string | null
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          accent_color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name?: string
          parent_id?: string | null
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          category_id: string | null
          code: string
          created_at: string
          description: string | null
          discount_type: Database["public"]["Enums"]["coupon_type"]
          discount_value: number
          ends_at: string | null
          id: string
          is_active: boolean
          max_discount_xof: number | null
          min_order_xof: number
          per_user_limit: number
          starts_at: string | null
          updated_at: string
          usage_count: number
          usage_limit: number | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          code: string
          created_at?: string
          description?: string | null
          discount_type: Database["public"]["Enums"]["coupon_type"]
          discount_value: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_xof?: number | null
          min_order_xof?: number
          per_user_limit?: number
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Update: {
          category_id?: string | null
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: Database["public"]["Enums"]["coupon_type"]
          discount_value?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_xof?: number | null
          min_order_xof?: number
          per_user_limit?: number
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          city: string
          country_code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          position: number
          region: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city: string
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          position?: number
          region?: string | null
          updated_at?: string
        }
        Update: {
          city?: string
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          region?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      exchange_rates: {
        Row: {
          base_currency: Database["public"]["Enums"]["currency_code"]
          created_at: string
          created_by: string | null
          effective_at: string
          id: string
          is_active: boolean
          quote_currency: Database["public"]["Enums"]["currency_code"]
          rate: number
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_currency?: Database["public"]["Enums"]["currency_code"]
          created_at?: string
          created_by?: string | null
          effective_at?: string
          id?: string
          is_active?: boolean
          quote_currency: Database["public"]["Enums"]["currency_code"]
          rate: number
          source?: string
          updated_at?: string
        }
        Update: {
          base_currency?: Database["public"]["Enums"]["currency_code"]
          created_at?: string
          created_by?: string | null
          effective_at?: string
          id?: string
          is_active?: boolean
          quote_currency?: Database["public"]["Enums"]["currency_code"]
          rate?: number
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_rates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          low_stock_threshold: number
          quantity_on_hand: number
          quantity_reserved: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          low_stock_threshold?: number
          quantity_on_hand?: number
          quantity_reserved?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          low_stock_threshold?: number
          quantity_on_hand?: number
          quantity_reserved?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          line_total_xof: number | null
          order_id: string
          product_id: string
          product_name: string
          product_slug: string
          quantity: number
          sku: string
          unit_price_xof: number
          variant_id: string
          variant_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          line_total_xof?: never
          order_id: string
          product_id: string
          product_name: string
          product_slug: string
          quantity: number
          sku: string
          unit_price_xof: number
          variant_id: string
          variant_name: string
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          line_total_xof?: never
          order_id?: string
          product_id?: string
          product_name?: string
          product_slug?: string
          quantity?: number
          sku?: string
          unit_price_xof?: number
          variant_id?: string
          variant_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "admin_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "my_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_product_fk"
            columns: ["variant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id", "product_id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_address: Json | null
          cancellation_reason: string | null
          cancelled_at: string | null
          confirmed_at: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: Database["public"]["Enums"]["currency_code"]
          customer_email: string | null
          customer_note: string | null
          customer_phone: string | null
          delivered_at: string | null
          delivery_zone_id: string | null
          discount_xof: number
          exchange_rate: number
          fulfillment_type: Database["public"]["Enums"]["fulfillment_type"]
          id: string
          internal_note: string | null
          order_number: string
          payment_due_at: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          placed_at: string
          shipping_address: Json | null
          shipping_xof: number
          status: Database["public"]["Enums"]["order_status"]
          stock_committed_at: string | null
          stock_released_at: string | null
          subtotal_xof: number
          tax_xof: number
          total_display: number | null
          total_xof: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: Database["public"]["Enums"]["currency_code"]
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number
          exchange_rate?: number
          fulfillment_type?: Database["public"]["Enums"]["fulfillment_type"]
          id?: string
          internal_note?: string | null
          order_number?: string
          payment_due_at?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          placed_at?: string
          shipping_address?: Json | null
          shipping_xof?: number
          status?: Database["public"]["Enums"]["order_status"]
          stock_committed_at?: string | null
          stock_released_at?: string | null
          subtotal_xof: number
          tax_xof?: number
          total_display?: never
          total_xof?: never
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: Database["public"]["Enums"]["currency_code"]
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number
          exchange_rate?: number
          fulfillment_type?: Database["public"]["Enums"]["fulfillment_type"]
          id?: string
          internal_note?: string | null
          order_number?: string
          payment_due_at?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          placed_at?: string
          shipping_address?: Json | null
          shipping_xof?: number
          status?: Database["public"]["Enums"]["order_status"]
          stock_committed_at?: string | null
          stock_released_at?: string | null
          subtotal_xof?: number
          tax_xof?: number
          total_display?: never
          total_xof?: never
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_proofs: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string
          payment_id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          size_bytes: number
          status: Database["public"]["Enums"]["payment_proof_status"]
          storage_path: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type: string
          payment_id: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes: number
          status?: Database["public"]["Enums"]["payment_proof_status"]
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string
          payment_id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes?: number
          status?: Database["public"]["Enums"]["payment_proof_status"]
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_proofs_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_display: number | null
          amount_xof: number
          created_at: string
          currency: Database["public"]["Enums"]["currency_code"]
          exchange_rate: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          payer_name: string | null
          payer_phone: string | null
          reference: string | null
          rejection_reason: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_display?: never
          amount_xof: number
          created_at?: string
          currency?: Database["public"]["Enums"]["currency_code"]
          exchange_rate?: number
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          payer_name?: string | null
          payer_phone?: string | null
          reference?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_display?: never
          amount_xof?: number
          created_at?: string
          currency?: Database["public"]["Enums"]["currency_code"]
          exchange_rate?: number
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          order_id?: string
          payer_name?: string | null
          payer_phone?: string | null
          reference?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "admin_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "my_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          is_primary: boolean
          position: number
          product_id: string
          storage_path: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          position?: number
          product_id: string
          storage_path: string
          variant_id?: string | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          position?: number
          product_id?: string
          storage_path?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_variant_product_fk"
            columns: ["variant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id", "product_id"]
          },
        ]
      }
      product_variants: {
        Row: {
          color_hex: string | null
          color_name: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          position: number
          price_xof: number | null
          product_id: string
          size: string | null
          sku: string
          updated_at: string
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          color_hex?: string | null
          color_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          price_xof?: number | null
          product_id: string
          size?: string | null
          sku: string
          updated_at?: string
          weight_grams?: number | null
        }
        Update: {
          color_hex?: string | null
          color_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          price_xof?: number | null
          product_id?: string
          size?: string | null
          sku?: string
          updated_at?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          badge: Database["public"]["Enums"]["product_badge"] | null
          base_price_xof: number
          category_id: string
          compare_at_price_xof: number | null
          created_at: string
          description: string | null
          details: string | null
          id: string
          is_featured: boolean
          meta_description: string | null
          meta_title: string | null
          name: string
          published_at: string | null
          rating_average: number
          review_count: number
          search_vector: unknown
          sku: string
          slug: string
          status: Database["public"]["Enums"]["product_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: Database["public"]["Enums"]["product_badge"] | null
          base_price_xof: number
          category_id: string
          compare_at_price_xof?: number | null
          created_at?: string
          description?: string | null
          details?: string | null
          id?: string
          is_featured?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name: string
          published_at?: string | null
          rating_average?: number
          review_count?: number
          search_vector?: never
          sku: string
          slug: string
          status?: Database["public"]["Enums"]["product_status"]
          updated_at?: string
        }
        Update: {
          badge?: Database["public"]["Enums"]["product_badge"] | null
          base_price_xof?: number
          category_id?: string
          compare_at_price_xof?: number | null
          created_at?: string
          description?: string | null
          details?: string | null
          id?: string
          is_featured?: boolean
          meta_description?: string | null
          meta_title?: string | null
          name?: string
          published_at?: string | null
          rating_average?: number
          review_count?: number
          search_vector?: never
          sku?: string
          slug?: string
          status?: Database["public"]["Enums"]["product_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          last_seen_at: string | null
          marketing_opt_in: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean
          last_seen_at?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          last_seen_at?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_verified_purchase: boolean
          order_item_id: string | null
          product_id: string
          rating: number
          status: Database["public"]["Enums"]["review_status"]
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_verified_purchase?: boolean
          order_item_id?: string | null
          product_id: string
          rating: number
          status?: Database["public"]["Enums"]["review_status"]
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_verified_purchase?: boolean
          order_item_id?: string | null
          product_id?: string
          rating?: number
          status?: Database["public"]["Enums"]["review_status"]
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          carrier: string | null
          created_at: string
          delivered_at: string | null
          estimated_delivery_at: string | null
          id: string
          notes: string | null
          order_id: string
          recipient_snapshot: Json | null
          shipped_at: string | null
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          estimated_delivery_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          recipient_snapshot?: Json | null
          shipped_at?: string | null
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          estimated_delivery_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          recipient_snapshot?: Json | null
          shipped_at?: string | null
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "admin_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "my_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_rules: {
        Row: {
          created_at: string
          eta_max_days: number | null
          eta_min_days: number | null
          fee_xof: number
          free_shipping_threshold_xof: number | null
          id: string
          is_active: boolean
          max_order_xof: number | null
          min_order_xof: number
          name: string
          updated_at: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eta_max_days?: number | null
          eta_min_days?: number | null
          fee_xof: number
          free_shipping_threshold_xof?: number | null
          id?: string
          is_active?: boolean
          max_order_xof?: number | null
          min_order_xof?: number
          name: string
          updated_at?: string
          zone_id: string
        }
        Update: {
          created_at?: string
          eta_max_days?: number | null
          eta_min_days?: number | null
          fee_xof?: number
          free_shipping_threshold_xof?: number | null
          id?: string
          is_active?: boolean
          max_order_xof?: number | null
          min_order_xof?: number
          name?: string
          updated_at?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_rules_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          on_hand_after: number
          on_hand_delta: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          reserved_after: number
          reserved_delta: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          on_hand_after: number
          on_hand_delta?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          reserved_after: number
          reserved_delta?: number
          variant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type?: Database["public"]["Enums"]["stock_movement_type"]
          on_hand_after?: number
          on_hand_delta?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          reserved_after?: number
          reserved_delta?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      admin_orders: {
        Row: {
          billing_address: Json | null
          cancellation_reason: string | null
          cancelled_at: string | null
          confirmed_at: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string | null
          currency: Database["public"]["Enums"]["currency_code"] | null
          customer_email: string | null
          customer_note: string | null
          customer_phone: string | null
          delivered_at: string | null
          delivery_zone_id: string | null
          discount_xof: number | null
          exchange_rate: number | null
          fulfillment_type:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id: string | null
          internal_note: string | null
          order_number: string | null
          payment_due_at: string | null
          payment_status: Database["public"]["Enums"]["payment_status"] | null
          placed_at: string | null
          shipping_address: Json | null
          shipping_xof: number | null
          status: Database["public"]["Enums"]["order_status"] | null
          stock_committed_at: string | null
          stock_released_at: string | null
          subtotal_xof: number | null
          tax_xof: number | null
          total_display: number | null
          total_xof: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string | null
          currency?: Database["public"]["Enums"]["currency_code"] | null
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number | null
          exchange_rate?: number | null
          fulfillment_type?:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id?: string | null
          internal_note?: string | null
          order_number?: string | null
          payment_due_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          placed_at?: string | null
          shipping_address?: Json | null
          shipping_xof?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          stock_committed_at?: string | null
          stock_released_at?: string | null
          subtotal_xof?: number | null
          tax_xof?: number | null
          total_display?: number | null
          total_xof?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string | null
          currency?: Database["public"]["Enums"]["currency_code"] | null
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number | null
          exchange_rate?: number | null
          fulfillment_type?:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id?: string | null
          internal_note?: string | null
          order_number?: string | null
          payment_due_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          placed_at?: string | null
          shipping_address?: Json | null
          shipping_xof?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          stock_committed_at?: string | null
          stock_released_at?: string | null
          subtotal_xof?: number | null
          tax_xof?: number | null
          total_display?: number | null
          total_xof?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      current_exchange_rates: {
        Row: {
          base_currency: Database["public"]["Enums"]["currency_code"] | null
          effective_at: string | null
          quote_currency: Database["public"]["Enums"]["currency_code"] | null
          rate: number | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          base_currency?: Database["public"]["Enums"]["currency_code"] | null
          effective_at?: string | null
          quote_currency?: Database["public"]["Enums"]["currency_code"] | null
          rate?: number | null
          source?: string | null
        }
        Update: {
          base_currency?: Database["public"]["Enums"]["currency_code"] | null
          effective_at?: string | null
          quote_currency?: Database["public"]["Enums"]["currency_code"] | null
          rate?: number | null
          source?: string | null
        }
        Relationships: []
      }
      my_orders: {
        Row: {
          billing_address: Json | null
          cancellation_reason: string | null
          cancelled_at: string | null
          confirmed_at: string | null
          coupon_code: string | null
          created_at: string | null
          currency: Database["public"]["Enums"]["currency_code"] | null
          customer_email: string | null
          customer_note: string | null
          customer_phone: string | null
          delivered_at: string | null
          delivery_zone_id: string | null
          discount_xof: number | null
          exchange_rate: number | null
          fulfillment_type:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id: string | null
          order_number: string | null
          payment_due_at: string | null
          payment_status: Database["public"]["Enums"]["payment_status"] | null
          placed_at: string | null
          shipping_address: Json | null
          shipping_xof: number | null
          status: Database["public"]["Enums"]["order_status"] | null
          subtotal_xof: number | null
          tax_xof: number | null
          total_display: number | null
          total_xof: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: Database["public"]["Enums"]["currency_code"] | null
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number | null
          exchange_rate?: number | null
          fulfillment_type?:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id?: string | null
          order_number?: string | null
          payment_due_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          placed_at?: string | null
          shipping_address?: Json | null
          shipping_xof?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          subtotal_xof?: number | null
          tax_xof?: number | null
          total_display?: number | null
          total_xof?: number | null
          updated_at?: string | null
        }
        Update: {
          billing_address?: Json | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: Database["public"]["Enums"]["currency_code"] | null
          customer_email?: string | null
          customer_note?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_zone_id?: string | null
          discount_xof?: number | null
          exchange_rate?: number | null
          fulfillment_type?:
            | Database["public"]["Enums"]["fulfillment_type"]
            | null
          id?: string | null
          order_number?: string | null
          payment_due_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          placed_at?: string | null
          shipping_address?: Json | null
          shipping_xof?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          subtotal_xof?: number | null
          tax_xof?: number | null
          total_display?: number | null
          total_xof?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      product_availability: {
        Row: {
          is_available: boolean | null
          product_id: string | null
          stock_level: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      reviews_public: {
        Row: {
          body: string | null
          created_at: string | null
          id: string | null
          is_verified_purchase: boolean | null
          product_id: string | null
          rating: number | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string | null
          is_verified_purchase?: boolean | null
          product_id?: string | null
          rating?: number | null
          title?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string | null
          is_verified_purchase?: boolean | null
          product_id?: string | null
          rating?: number | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_adjust_stock: {
        Args: {
          p_on_hand_delta: number
          p_reason?: string
          p_reserved_delta?: number
          p_variant_id: string
        }
        Returns: undefined
      }
      admin_expire_unpaid_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_review_payment: {
        Args: { p_approve: boolean; p_payment_id: string; p_reason?: string }
        Returns: undefined
      }
      admin_set_order_note: {
        Args: { p_internal_note: string; p_order_id: string }
        Returns: undefined
      }
      admin_set_user_active: {
        Args: { p_is_active: boolean; p_user_id: string }
        Returns: undefined
      }
      admin_update_order_status: {
        Args: {
          p_order_id: string
          p_reason?: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: undefined
      }
      cancel_my_order: {
        Args: { p_order_id: string; p_reason?: string }
        Returns: undefined
      }
      checkout: {
        Args: {
          p_address_id?: string
          p_coupon_code?: string
          p_currency?: Database["public"]["Enums"]["currency_code"]
          p_customer_note?: string
          p_delivery_zone_id?: string
          p_fulfillment_type?: Database["public"]["Enums"]["fulfillment_type"]
          p_payment_method?: Database["public"]["Enums"]["payment_method"]
        }
        Returns: {
          order_id: string
          order_number: string
          total_display: number
          total_xof: number
        }[]
      }
      create_payment: {
        Args: {
          p_method: Database["public"]["Enums"]["payment_method"]
          p_order_id: string
          p_reference?: string
        }
        Returns: string
      }
      expire_unpaid_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      validate_coupon: {
        Args: { p_code: string; p_subtotal: number }
        Returns: Json
      }
    }
    Enums: {
      ai_role: "system" | "user" | "assistant" | "tool"
      cart_status: "active" | "converted" | "abandoned"
      coupon_type: "percentage" | "fixed_amount"
      currency_code: "XOF" | "EUR" | "USD"
      fulfillment_type: "delivery" | "pickup"
      notification_type:
        | "order_update"
        | "payment"
        | "promotion"
        | "review"
        | "system"
      order_status:
        | "pending"
        | "confirmed"
        | "processing"
        | "ready_for_pickup"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
      payment_method:
        | "orange_money"
        | "mtn_momo"
        | "moov_money"
        | "wave"
        | "bank_transfer"
        | "cash_on_delivery"
        | "cash_in_store"
        | "other"
      payment_proof_status: "pending" | "approved" | "rejected"
      payment_status:
        | "pending"
        | "proof_submitted"
        | "verified"
        | "rejected"
        | "refunded"
        | "cancelled"
      product_badge:
        | "nouveau"
        | "coup_de_coeur"
        | "en_stock"
        | "dernieres_pieces"
        | "edition_abidjan"
      product_status: "draft" | "active" | "archived"
      review_status: "pending" | "approved" | "rejected"
      shipment_status:
        | "pending"
        | "preparing"
        | "in_transit"
        | "out_for_delivery"
        | "delivered"
        | "failed"
        | "returned"
      stock_movement_type:
        | "purchase"
        | "sale"
        | "return"
        | "adjustment"
        | "damage"
        | "loss"
        | "correction"
        | "transfer_in"
        | "transfer_out"
        | "reservation"
        | "reservation_release"
        | "reservation_expired"
      user_role: "customer" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ai_role: ["system", "user", "assistant", "tool"],
      cart_status: ["active", "converted", "abandoned"],
      coupon_type: ["percentage", "fixed_amount"],
      currency_code: ["XOF", "EUR", "USD"],
      fulfillment_type: ["delivery", "pickup"],
      notification_type: [
        "order_update",
        "payment",
        "promotion",
        "review",
        "system",
      ],
      order_status: [
        "pending",
        "confirmed",
        "processing",
        "ready_for_pickup",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ],
      payment_method: [
        "orange_money",
        "mtn_momo",
        "moov_money",
        "wave",
        "bank_transfer",
        "cash_on_delivery",
        "cash_in_store",
        "other",
      ],
      payment_proof_status: ["pending", "approved", "rejected"],
      payment_status: [
        "pending",
        "proof_submitted",
        "verified",
        "rejected",
        "refunded",
        "cancelled",
      ],
      product_badge: [
        "nouveau",
        "coup_de_coeur",
        "en_stock",
        "dernieres_pieces",
        "edition_abidjan",
      ],
      product_status: ["draft", "active", "archived"],
      review_status: ["pending", "approved", "rejected"],
      shipment_status: [
        "pending",
        "preparing",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "failed",
        "returned",
      ],
      stock_movement_type: [
        "purchase",
        "sale",
        "return",
        "adjustment",
        "damage",
        "loss",
        "correction",
        "transfer_in",
        "transfer_out",
        "reservation",
        "reservation_release",
        "reservation_expired",
      ],
      user_role: ["customer", "admin"],
    },
  },
} as const
