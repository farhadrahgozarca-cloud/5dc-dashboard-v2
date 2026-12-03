// Generated from the peter-dashboard database (schemas ingest, config, core, derived, ads, app, ops, api).
// Do not edit by hand. Regenerate after every migration.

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
  ads: {
    Tables: {
      daily_stats: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string | null
          campaign_name: string
          created_at: string
          id: string
          impressions: number
          launch_id: string
          link_clicks: number
          raw_event_id: string | null
          spend_cents: number
          stat_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name: string
          created_at?: string
          id?: string
          impressions?: number
          launch_id: string
          link_clicks?: number
          raw_event_id?: string | null
          spend_cents?: number
          stat_date: string
          updated_at?: string
        }
        Update: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string
          created_at?: string
          id?: string
          impressions?: number
          launch_id?: string
          link_clicks?: number
          raw_event_id?: string | null
          spend_cents?: number
          stat_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      previous_vip_buyers: {
        Row: {
          created_at: string
          email: string | null
          email_key: string | null
          id: string
          name: string | null
          phone: string | null
          phone_key: string | null
          promo_label: string
          purchased_on: string
          raw_event_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          email_key?: never
          id?: string
          name?: string | null
          phone?: string | null
          phone_key?: never
          promo_label: string
          purchased_on: string
          raw_event_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          email_key?: never
          id?: string
          name?: string | null
          phone?: string | null
          phone_key?: never
          promo_label?: string
          purchased_on?: string
          raw_event_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  api: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  app: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          after: Json | null
          at: string
          before: Json | null
          entity: string
          entity_id: string | null
          id: string
          ip: unknown
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after?: Json | null
          at?: string
          before?: Json | null
          entity: string
          entity_id?: string | null
          id?: string
          ip?: unknown
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after?: Json | null
          at?: string
          before?: Json | null
          entity?: string
          entity_id?: string | null
          id?: string
          ip?: unknown
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string
          display_name: string | null
          is_active: boolean
          last_login_at: string | null
          partner_id: string | null
          role: Database["app"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          is_active?: boolean
          last_login_at?: string | null
          partner_id?: string | null
          role: Database["app"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          is_active?: boolean
          last_login_at?: string | null
          partner_id?: string | null
          role?: Database["app"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      app_role: "super_admin" | "exec" | "team" | "manager" | "partner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  config: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      balance_offers: {
        Row: {
          created_at: string
          deleted_at: string | null
          ghl_event_text: string
          hidden: boolean
          id: string
          launch_id: string
          name: string
          never_credit_partner: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          ghl_event_text: string
          hidden?: boolean
          id?: string
          launch_id: string
          name: string
          never_credit_partner?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          ghl_event_text?: string
          hidden?: boolean
          id?: string
          launch_id?: string
          name?: string
          never_credit_partner?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_offers_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_items: {
        Row: {
          answer: string
          created_at: string
          deleted_at: string | null
          id: string
          launch_id: string
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id: string
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "faq_items_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_rounds: {
        Row: {
          code: string
          created_at: string
          deleted_at: string | null
          ends_at: string
          id: string
          label: string
          launch_id: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          deleted_at?: string | null
          ends_at: string
          id?: string
          label: string
          launch_id: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          deleted_at?: string | null
          ends_at?: string
          id?: string
          label?: string
          launch_id?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flash_rounds_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_tiers: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          deleted_at: string | null
          id: string
          round_id: string
          slots: number
          target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          deleted_at?: string | null
          id?: string
          round_id: string
          slots: number
          target: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          deleted_at?: string | null
          id?: string
          round_id?: string
          slots?: number
          target?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flash_tiers_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "flash_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      key_dates: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          dow: string
          id: string
          is_last: boolean
          launch_id: string
          on_date: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          dow: string
          id?: string
          is_last?: boolean
          launch_id: string
          on_date: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          dow?: string
          id?: string
          is_last?: boolean
          launch_id?: string
          on_date?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "key_dates_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_sessions: {
        Row: {
          created_at: string
          deleted_at: string | null
          event_label: string
          id: string
          launch_id: string
          registered_before: string | null
          session_date: string
          short: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          event_label: string
          id?: string
          launch_id: string
          registered_before?: string | null
          session_date: string
          short: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          event_label?: string
          id?: string
          launch_id?: string
          registered_before?: string | null
          session_date?: string
          short?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_sessions_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      launches: {
        Row: {
          board_closes_at: string
          board_closes_text: string | null
          created_at: string
          deleted_at: string | null
          ghl_launch_label: string
          id: string
          is_current: boolean
          name: string
          points_per_optin: number
          points_per_vip_ticket: number
          promo_starts_at: string
          qualify_tickets: number
          refund_window_ends_at: string | null
          replay_opens_at: string | null
          replay_warning: string | null
          slug: string
          status: Database["config"]["Enums"]["launch_status"]
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          board_closes_at: string
          board_closes_text?: string | null
          created_at?: string
          deleted_at?: string | null
          ghl_launch_label: string
          id?: string
          is_current?: boolean
          name: string
          points_per_optin?: number
          points_per_vip_ticket?: number
          promo_starts_at: string
          qualify_tickets?: number
          refund_window_ends_at?: string | null
          replay_opens_at?: string | null
          replay_warning?: string | null
          slug: string
          status?: Database["config"]["Enums"]["launch_status"]
          timezone?: string
          updated_at?: string
        }
        Update: {
          board_closes_at?: string
          board_closes_text?: string | null
          created_at?: string
          deleted_at?: string | null
          ghl_launch_label?: string
          id?: string
          is_current?: boolean
          name?: string
          points_per_optin?: number
          points_per_vip_ticket?: number
          promo_starts_at?: string
          qualify_tickets?: number
          refund_window_ends_at?: string | null
          replay_opens_at?: string | null
          replay_warning?: string | null
          slug?: string
          status?: Database["config"]["Enums"]["launch_status"]
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      multiplier_windows: {
        Row: {
          created_at: string
          deleted_at: string | null
          ends_at: string
          id: string
          label: string
          launch_id: string
          multiplier: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          ends_at: string
          id?: string
          label: string
          launch_id: string
          multiplier: number
          starts_at: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          ends_at?: string
          id?: string
          label?: string
          launch_id?: string
          multiplier?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "multiplier_windows_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          kind: Database["config"]["Enums"]["offer_kind"]
          launch_id: string
          name: string
          never_credit_partner: boolean
          package_price_cents: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind: Database["config"]["Enums"]["offer_kind"]
          launch_id: string
          name: string
          never_credit_partner?: boolean
          package_price_cents?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: Database["config"]["Enums"]["offer_kind"]
          launch_id?: string
          name?: string
          never_credit_partner?: boolean
          package_price_cents?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      paid_ad_exclusions: {
        Row: {
          campaign_name: string
          created_at: string
          deleted_at: string | null
          id: string
          launch_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_name: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id: string
          updated_at?: string
        }
        Update: {
          campaign_name?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paid_ad_exclusions_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      paid_baselines: {
        Row: {
          backend_cents: number
          created_at: string
          deleted_at: string | null
          deposit_to_backend: number
          deposits_cents: number
          fe_revenue_cents: number
          id: string
          label: string
          launch_id: string
          lead_to_vip: number
          spend_cents: number
          updated_at: string
          vip_to_deposit: number
        }
        ComputedFields: never
        Insert: {
          backend_cents: number
          created_at?: string
          deleted_at?: string | null
          deposit_to_backend: number
          deposits_cents: number
          fe_revenue_cents: number
          id?: string
          label: string
          launch_id: string
          lead_to_vip: number
          spend_cents: number
          updated_at?: string
          vip_to_deposit: number
        }
        Update: {
          backend_cents?: number
          created_at?: string
          deleted_at?: string | null
          deposit_to_backend?: number
          deposits_cents?: number
          fe_revenue_cents?: number
          id?: string
          label?: string
          launch_id?: string
          lead_to_vip?: number
          spend_cents?: number
          updated_at?: string
          vip_to_deposit?: number
        }
        Relationships: [
          {
            foreignKeyName: "paid_baselines_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          balance_offer_id: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_archived: boolean
          is_paid_media_plan: boolean
          is_unknown: boolean
          name: string | null
          offer_id: string | null
          price_cents: number | null
          product_id: string
          updated_at: string
          whop_plan_id: string
        }
        ComputedFields: never
        Insert: {
          balance_offer_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_archived?: boolean
          is_paid_media_plan?: boolean
          is_unknown?: boolean
          name?: string | null
          offer_id?: string | null
          price_cents?: number | null
          product_id: string
          updated_at?: string
          whop_plan_id: string
        }
        Update: {
          balance_offer_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_archived?: boolean
          is_paid_media_plan?: boolean
          is_unknown?: boolean
          name?: string | null
          offer_id?: string | null
          price_cents?: number | null
          product_id?: string
          updated_at?: string
          whop_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plans_balance_offer_id_fkey"
            columns: ["balance_offer_id"]
            isOneToOne: false
            referencedRelation: "balance_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plans_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plans_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      point_rule_texts: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          launch_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_rule_texts_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      previous_promos: {
        Row: {
          created_at: string
          deleted_at: string | null
          ends_month: string | null
          id: string
          label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          ends_month?: string | null
          id?: string
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          ends_month?: string | null
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      prizes: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          deleted_at: string | null
          id: string
          launch_id: string
          place: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          deleted_at?: string | null
          id?: string
          launch_id: string
          place: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          deleted_at?: string | null
          id?: string
          launch_id?: string
          place?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prizes_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: Database["config"]["Enums"]["product_category"]
          created_at: string
          deleted_at: string | null
          id: string
          is_back_end: boolean
          is_front_end: boolean
          is_vip: boolean
          name: string
          updated_at: string
          whop_product_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["config"]["Enums"]["product_category"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_back_end?: boolean
          is_front_end?: boolean
          is_vip?: boolean
          name: string
          updated_at?: string
          whop_product_id: string
        }
        Update: {
          category?: Database["config"]["Enums"]["product_category"]
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_back_end?: boolean
          is_front_end?: boolean
          is_vip?: boolean
          name?: string
          updated_at?: string
          whop_product_id?: string
        }
        Relationships: []
      }
      source_rules: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          kind: Database["config"]["Enums"]["source_rule_kind"]
          launch_id: string
          match: Database["config"]["Enums"]["source_match"]
          sort_order: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind: Database["config"]["Enums"]["source_rule_kind"]
          launch_id: string
          match?: Database["config"]["Enums"]["source_match"]
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: Database["config"]["Enums"]["source_rule_kind"]
          launch_id?: string
          match?: Database["config"]["Enums"]["source_match"]
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "source_rules_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
        ]
      }
      test_filters: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          kind: Database["config"]["Enums"]["test_filter_kind"]
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind: Database["config"]["Enums"]["test_filter_kind"]
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: Database["config"]["Enums"]["test_filter_kind"]
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      ticket_rules: {
        Row: {
          amount_cents: number | null
          created_at: string
          deleted_at: string | null
          id: string
          launch_id: string
          note: string | null
          plan_id: string | null
          product_id: string | null
          tickets: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id: string
          note?: string | null
          plan_id?: string | null
          product_id?: string | null
          tickets: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          launch_id?: string
          note?: string | null
          plan_id?: string | null
          product_id?: string | null
          tickets?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_rules_launch_id_fkey"
            columns: ["launch_id"]
            isOneToOne: false
            referencedRelation: "launches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_rules_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      launch_status: "draft" | "live" | "closed" | "archived"
      offer_kind: "deposit" | "resit"
      product_category:
        | "vip_ticket"
        | "vip_upgrade"
        | "general_ticket"
        | "fe_other"
        | "be_product"
      source_match: "exact" | "prefix_dash" | "regex"
      source_rule_kind:
        | "internal_code"
        | "paid_code"
        | "paid_utm_source"
        | "own_channel"
        | "older_code_regex"
      test_filter_kind: "partner_prefix" | "email_domain" | "name_regex"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  core: {
    Tables: {
      be_balance_payments: {
        Row: {
          amount_cents: number
          balance_offer_id: string | null
          buyer_email: string | null
          buyer_email_key: string | null
          buyer_name: string | null
          buyer_phone: string | null
          classification: Database["core"]["Enums"]["sale_classification"]
          contact_id: string | null
          created_at: string
          currency: string
          ghl_hint_id: string | null
          id: string
          installment_no: number | null
          launch_id: string
          occurred_at: string
          plan_id: string | null
          product_id: string | null
          raw_event_id: string
          status: Database["core"]["Enums"]["sale_status"]
          updated_at: string
          whop_payment_id: string
          whop_plan_id: string | null
          whop_product_id: string | null
          whop_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          balance_offer_id?: string | null
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          installment_no?: number | null
          launch_id: string
          occurred_at: string
          plan_id?: string | null
          product_id?: string | null
          raw_event_id: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Update: {
          amount_cents?: number
          balance_offer_id?: string | null
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          installment_no?: number | null
          launch_id?: string
          occurred_at?: string
          plan_id?: string | null
          product_id?: string | null
          raw_event_id?: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id?: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "be_balance_payments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "be_balance_payments_ghl_hint_id_fkey"
            columns: ["ghl_hint_id"]
            isOneToOne: false
            referencedRelation: "purchase_hints"
            referencedColumns: ["id"]
          },
        ]
      }
      be_deposits: {
        Row: {
          amount_cents: number
          buyer_email: string | null
          buyer_email_key: string | null
          buyer_name: string | null
          buyer_phone: string | null
          classification: Database["core"]["Enums"]["sale_classification"]
          contact_id: string | null
          created_at: string
          currency: string
          ghl_hint_id: string | null
          id: string
          launch_id: string
          occurred_at: string
          offer_id: string | null
          plan_id: string | null
          product_id: string | null
          raw_event_id: string
          status: Database["core"]["Enums"]["sale_status"]
          updated_at: string
          whop_payment_id: string
          whop_plan_id: string | null
          whop_product_id: string | null
          whop_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          launch_id: string
          occurred_at: string
          offer_id?: string | null
          plan_id?: string | null
          product_id?: string | null
          raw_event_id: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Update: {
          amount_cents?: number
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          launch_id?: string
          occurred_at?: string
          offer_id?: string | null
          plan_id?: string | null
          product_id?: string | null
          raw_event_id?: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id?: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "be_deposits_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "be_deposits_ghl_hint_id_fkey"
            columns: ["ghl_hint_id"]
            isOneToOne: false
            referencedRelation: "purchase_hints"
            referencedColumns: ["id"]
          },
        ]
      }
      breakout_attendance: {
        Row: {
          attended_at: string
          created_at: string
          email: string | null
          id: string
          launch_id: string
          name: string
          name_key: string | null
          raw_event_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attended_at: string
          created_at?: string
          email?: string | null
          id?: string
          launch_id: string
          name: string
          name_key?: never
          raw_event_id: string
          updated_at?: string
        }
        Update: {
          attended_at?: string
          created_at?: string
          email?: string | null
          id?: string
          launch_id?: string
          name?: string
          name_key?: never
          raw_event_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      challenge_attendance: {
        Row: {
          attended_at: string
          contact_id: string | null
          created_at: string
          day_label: string
          day_number: number
          email: string | null
          email_key: string | null
          ghl_contact_id: string | null
          id: string
          launch_id: string
          raw_event_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attended_at: string
          contact_id?: string | null
          created_at?: string
          day_label: string
          day_number?: number
          email?: string | null
          email_key?: never
          ghl_contact_id?: string | null
          id?: string
          launch_id: string
          raw_event_id: string
          updated_at?: string
        }
        Update: {
          attended_at?: string
          contact_id?: string | null
          created_at?: string
          day_label?: string
          day_number?: number
          email?: string | null
          email_key?: never
          ghl_contact_id?: string | null
          id?: string
          launch_id?: string
          raw_event_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_attendance_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_identities: {
        Row: {
          contact_id: string
          created_at: string
          first_seen_at: string
          id: string
          kind: Database["core"]["Enums"]["identity_kind"]
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          first_seen_at?: string
          id?: string
          kind: Database["core"]["Enums"]["identity_kind"]
          updated_at?: string
          value: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          first_seen_at?: string
          id?: string
          kind?: Database["core"]["Enums"]["identity_kind"]
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_identities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          created_at: string
          email: string | null
          email_key: string | null
          first_seen_at: string
          ghl_contact_id: string | null
          ghl_created_at: string | null
          id: string
          is_test: boolean
          last_seen_at: string
          name: string | null
          name_key: string | null
          phone: string | null
          phone_key: string | null
          raw_event_id: string | null
          updated_at: string
          whop_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          email_key?: never
          first_seen_at?: string
          ghl_contact_id?: string | null
          ghl_created_at?: string | null
          id?: string
          is_test?: boolean
          last_seen_at?: string
          name?: string | null
          name_key?: never
          phone?: string | null
          phone_key?: never
          raw_event_id?: string | null
          updated_at?: string
          whop_user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          email_key?: never
          first_seen_at?: string
          ghl_contact_id?: string | null
          ghl_created_at?: string | null
          id?: string
          is_test?: boolean
          last_seen_at?: string
          name?: string | null
          name_key?: never
          phone?: string | null
          phone_key?: never
          raw_event_id?: string | null
          updated_at?: string
          whop_user_id?: string | null
        }
        Relationships: []
      }
      disputes: {
        Row: {
          amount_cents: number | null
          closed_at: string | null
          created_at: string
          id: string
          launch_id: string
          opened_at: string | null
          raw_event_id: string
          status: string
          updated_at: string
          whop_dispute_id: string
          whop_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          closed_at?: string | null
          created_at?: string
          id?: string
          launch_id: string
          opened_at?: string | null
          raw_event_id: string
          status: string
          updated_at?: string
          whop_dispute_id: string
          whop_payment_id: string
        }
        Update: {
          amount_cents?: number | null
          closed_at?: string | null
          created_at?: string
          id?: string
          launch_id?: string
          opened_at?: string | null
          raw_event_id?: string
          status?: string
          updated_at?: string
          whop_dispute_id?: string
          whop_payment_id?: string
        }
        Relationships: []
      }
      fe_sales: {
        Row: {
          amount_cents: number
          buyer_email: string | null
          buyer_email_key: string | null
          buyer_name: string | null
          buyer_phone: string | null
          classification: Database["core"]["Enums"]["sale_classification"]
          contact_id: string | null
          created_at: string
          currency: string
          ghl_hint_id: string | null
          id: string
          launch_id: string
          occurred_at: string
          plan_id: string | null
          product_id: string | null
          raw_event_id: string
          status: Database["core"]["Enums"]["sale_status"]
          updated_at: string
          whop_payment_id: string
          whop_plan_id: string | null
          whop_product_id: string | null
          whop_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          launch_id: string
          occurred_at: string
          plan_id?: string | null
          product_id?: string | null
          raw_event_id: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Update: {
          amount_cents?: number
          buyer_email?: string | null
          buyer_email_key?: never
          buyer_name?: string | null
          buyer_phone?: string | null
          classification?: Database["core"]["Enums"]["sale_classification"]
          contact_id?: string | null
          created_at?: string
          currency?: string
          ghl_hint_id?: string | null
          id?: string
          launch_id?: string
          occurred_at?: string
          plan_id?: string | null
          product_id?: string | null
          raw_event_id?: string
          status?: Database["core"]["Enums"]["sale_status"]
          updated_at?: string
          whop_payment_id?: string
          whop_plan_id?: string | null
          whop_product_id?: string | null
          whop_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fe_sales_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fe_sales_ghl_hint_id_fkey"
            columns: ["ghl_hint_id"]
            isOneToOne: false
            referencedRelation: "purchase_hints"
            referencedColumns: ["id"]
          },
        ]
      }
      generic_events: {
        Row: {
          contact_id: string | null
          created_at: string
          data: NonNullable<Json>
          event_name: string
          id: string
          launch_id: string | null
          occurred_at: string
          raw_event_id: string
          source: Database["ingest"]["Enums"]["source_name"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          event_name: string
          id?: string
          launch_id?: string | null
          occurred_at: string
          raw_event_id: string
          source: Database["ingest"]["Enums"]["source_name"]
          updated_at?: string
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          event_name?: string
          id?: string
          launch_id?: string | null
          occurred_at?: string
          raw_event_id?: string
          source?: Database["ingest"]["Enums"]["source_name"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "generic_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_partners: {
        Row: {
          be_pct: number | null
          be_raw: string | null
          commission_type: string | null
          created_at: string
          epl_rate_cents: number | null
          fe_pct: number | null
          fe_raw: string | null
          group_type: Database["core"]["Enums"]["partner_group_type"]
          id: string
          jv_kit_link: string | null
          launch_id: string
          on_leaderboard: boolean
          partner_id: string
          promo_link: string | null
          raw_event_id: string | null
          replay_link: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          be_pct?: number | null
          be_raw?: string | null
          commission_type?: string | null
          created_at?: string
          epl_rate_cents?: number | null
          fe_pct?: number | null
          fe_raw?: string | null
          group_type: Database["core"]["Enums"]["partner_group_type"]
          id?: string
          jv_kit_link?: string | null
          launch_id: string
          on_leaderboard?: boolean
          partner_id: string
          promo_link?: string | null
          raw_event_id?: string | null
          replay_link?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          be_pct?: number | null
          be_raw?: string | null
          commission_type?: string | null
          created_at?: string
          epl_rate_cents?: number | null
          fe_pct?: number | null
          fe_raw?: string | null
          group_type?: Database["core"]["Enums"]["partner_group_type"]
          id?: string
          jv_kit_link?: string | null
          launch_id?: string
          on_leaderboard?: boolean
          partner_id?: string
          promo_link?: string | null
          raw_event_id?: string | null
          replay_link?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_partners_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      optins: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          launch_id: string
          occurred_at: string
          raw_event_id: string
          session_short: string
          touchpoint_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          launch_id: string
          occurred_at: string
          raw_event_id: string
          session_short: string
          touchpoint_id?: string | null
          updated_at?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          launch_id?: string
          occurred_at?: string
          raw_event_id?: string
          session_short?: string
          touchpoint_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "optins_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "optins_touchpoint_id_fkey"
            columns: ["touchpoint_id"]
            isOneToOne: true
            referencedRelation: "touchpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_group_members: {
        Row: {
          created_at: string
          display_name: string
          group_id: string
          id: string
          partner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          group_id: string
          id?: string
          partner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          group_id?: string
          id?: string
          partner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "partner_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_group_members_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_groups: {
        Row: {
          created_at: string
          id: string
          launch_id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          launch_id: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          launch_id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      partners: {
        Row: {
          code: string
          created_at: string
          display_name: string | null
          email: string | null
          first_name: string | null
          id: string
          is_test: boolean
          last_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_test?: boolean
          last_name?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_test?: boolean
          last_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_failures: {
        Row: {
          amount_cents: number | null
          contact_id: string | null
          created_at: string
          decline_code: string | null
          failure_message: string | null
          id: string
          launch_id: string
          occurred_at: string
          raw_event_id: string
          updated_at: string
          whop_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          contact_id?: string | null
          created_at?: string
          decline_code?: string | null
          failure_message?: string | null
          id?: string
          launch_id: string
          occurred_at: string
          raw_event_id: string
          updated_at?: string
          whop_payment_id: string
        }
        Update: {
          amount_cents?: number | null
          contact_id?: string | null
          created_at?: string
          decline_code?: string | null
          failure_message?: string | null
          id?: string
          launch_id?: string
          occurred_at?: string
          raw_event_id?: string
          updated_at?: string
          whop_payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_failures_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_hints: {
        Row: {
          amount_cents: number | null
          contact_id: string
          created_at: string
          funnel: string | null
          ghl_event_name: string
          id: string
          launch_id: string
          matched_at: string | null
          matched_payment_id: string | null
          matched_payment_table: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at: string
          page: string | null
          partner_code_raw: string | null
          product_name: string | null
          raw_event_id: string
          receipt_id: string | null
          subid1: string | null
          subid2: string | null
          subid3: string | null
          touchpoint_id: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          whop_plan_id: string | null
          whop_product_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          contact_id: string
          created_at?: string
          funnel?: string | null
          ghl_event_name: string
          id?: string
          launch_id: string
          matched_at?: string | null
          matched_payment_id?: string | null
          matched_payment_table?: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at: string
          page?: string | null
          partner_code_raw?: string | null
          product_name?: string | null
          raw_event_id: string
          receipt_id?: string | null
          subid1?: string | null
          subid2?: string | null
          subid3?: string | null
          touchpoint_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whop_plan_id?: string | null
          whop_product_id?: string | null
        }
        Update: {
          amount_cents?: number | null
          contact_id?: string
          created_at?: string
          funnel?: string | null
          ghl_event_name?: string
          id?: string
          launch_id?: string
          matched_at?: string | null
          matched_payment_id?: string | null
          matched_payment_table?: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at?: string
          page?: string | null
          partner_code_raw?: string | null
          product_name?: string | null
          raw_event_id?: string
          receipt_id?: string | null
          subid1?: string | null
          subid2?: string | null
          subid3?: string | null
          touchpoint_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whop_plan_id?: string | null
          whop_product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_hints_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_hints_touchpoint_id_fkey"
            columns: ["touchpoint_id"]
            isOneToOne: false
            referencedRelation: "touchpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_cents: number
          contact_id: string | null
          created_at: string
          currency: string
          id: string
          is_vip_refund: boolean | null
          launch_id: string
          match_method: Database["core"]["Enums"]["refund_match_method"] | null
          matched_sale_id: string | null
          matched_table: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at: string
          raw_event_id: string
          status: string | null
          updated_at: string
          whop_payment_id: string | null
          whop_refund_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          contact_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_vip_refund?: boolean | null
          launch_id: string
          match_method?: Database["core"]["Enums"]["refund_match_method"] | null
          matched_sale_id?: string | null
          matched_table?: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at: string
          raw_event_id: string
          status?: string | null
          updated_at?: string
          whop_payment_id?: string | null
          whop_refund_id?: string | null
        }
        Update: {
          amount_cents?: number
          contact_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_vip_refund?: boolean | null
          launch_id?: string
          match_method?: Database["core"]["Enums"]["refund_match_method"] | null
          matched_sale_id?: string | null
          matched_table?: Database["core"]["Enums"]["sale_kind"] | null
          occurred_at?: string
          raw_event_id?: string
          status?: string | null
          updated_at?: string
          whop_payment_id?: string | null
          whop_refund_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      soft_apps: {
        Row: {
          answers: NonNullable<Json>
          contact_id: string | null
          created_at: string
          id: string
          launch_id: string
          raw_event_id: string
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          contact_id?: string | null
          created_at?: string
          id?: string
          launch_id: string
          raw_event_id: string
          submitted_at: string
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          contact_id?: string | null
          created_at?: string
          id?: string
          launch_id?: string
          raw_event_id?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "soft_apps_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      touchpoints: {
        Row: {
          contact_id: string
          created_at: string
          event_name: string
          first_attr_source: string | null
          funnel: string | null
          id: string
          last_attr_source: string | null
          launch_id: string
          occurred_at: string
          page: string | null
          partner_code_raw: string | null
          raw_event_id: string
          receipt_id: string | null
          subid1: string | null
          subid2: string | null
          subid3: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          event_name: string
          first_attr_source?: string | null
          funnel?: string | null
          id?: string
          last_attr_source?: string | null
          launch_id: string
          occurred_at: string
          page?: string | null
          partner_code_raw?: string | null
          raw_event_id: string
          receipt_id?: string | null
          subid1?: string | null
          subid2?: string | null
          subid3?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          contact_id?: string
          created_at?: string
          event_name?: string
          first_attr_source?: string | null
          funnel?: string | null
          id?: string
          last_attr_source?: string | null
          launch_id?: string
          occurred_at?: string
          page?: string | null
          partner_code_raw?: string | null
          raw_event_id?: string
          receipt_id?: string | null
          subid1?: string | null
          subid2?: string | null
          subid3?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "touchpoints_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      webinar_attendance: {
        Row: {
          attended_at: string
          contact_id: string | null
          created_at: string
          email: string | null
          email_key: string | null
          ghl_contact_id: string | null
          id: string
          launch_id: string
          raw_event_id: string
          session_short: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attended_at: string
          contact_id?: string | null
          created_at?: string
          email?: string | null
          email_key?: never
          ghl_contact_id?: string | null
          id?: string
          launch_id: string
          raw_event_id: string
          session_short: string
          updated_at?: string
        }
        Update: {
          attended_at?: string
          contact_id?: string | null
          created_at?: string
          email?: string | null
          email_key?: never
          ghl_contact_id?: string | null
          id?: string
          launch_id?: string
          raw_event_id?: string
          session_short?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "webinar_attendance_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      all_purchases: {
        Row: {
          amount_cents: number | null
          balance_offer_id: string | null
          classification:
            | Database["core"]["Enums"]["sale_classification"]
            | null
          contact_id: string | null
          currency: string | null
          id: string | null
          kind: Database["core"]["Enums"]["sale_kind"] | null
          launch_id: string | null
          occurred_at: string | null
          offer_id: string | null
          plan_id: string | null
          product_id: string | null
          status: Database["core"]["Enums"]["sale_status"] | null
          whop_payment_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      email_key: { Args: { e: string }; Returns: string }
      match_attendee: {
        Args: { p_email: string; p_ghl_id: string }
        Returns: string
      }
      name_key: { Args: { n: string }; Returns: string }
      phone_key: { Args: { p: string }; Returns: string }
    }
    Enums: {
      identity_kind: "email" | "phone" | "ghl_id" | "whop_user_id"
      partner_group_type: "affiliate" | "internal" | "paid"
      refund_match_method: "whop_payment_id" | "legacy_heuristic"
      sale_classification: "known" | "unknown"
      sale_kind: "fe_sales" | "be_deposits" | "be_balance_payments"
      sale_status: "succeeded" | "refunded" | "partially_refunded" | "disputed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  derived: {
    Tables: {
      attribution_overrides: {
        Row: {
          contact_id: string
          created_at: string
          created_by: string | null
          id: string
          launch_id: string
          owner_group: Database["derived"]["Enums"]["owner_group"]
          partner_id: string | null
          reason: string
          revoked_at: string | null
          revoked_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          launch_id: string
          owner_group: Database["derived"]["Enums"]["owner_group"]
          partner_id?: string | null
          reason: string
          revoked_at?: string | null
          revoked_by?: string | null
          updated_at?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          launch_id?: string
          owner_group?: Database["derived"]["Enums"]["owner_group"]
          partner_id?: string | null
          reason?: string
          revoked_at?: string | null
          revoked_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      commissions: {
        Row: {
          amount_cents: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          currency: string
          id: string
          kind: Database["derived"]["Enums"]["commission_kind"]
          launch_id: string
          paid_at: string | null
          partner_id: string
          payout_batch_id: string | null
          sale_id: string | null
          sale_table: Database["core"]["Enums"]["sale_kind"] | null
          status: Database["derived"]["Enums"]["commission_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind: Database["derived"]["Enums"]["commission_kind"]
          launch_id: string
          paid_at?: string | null
          partner_id: string
          payout_batch_id?: string | null
          sale_id?: string | null
          sale_table?: Database["core"]["Enums"]["sale_kind"] | null
          status?: Database["derived"]["Enums"]["commission_status"]
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind?: Database["derived"]["Enums"]["commission_kind"]
          launch_id?: string
          paid_at?: string | null
          partner_id?: string
          payout_batch_id?: string | null
          sale_id?: string | null
          sale_table?: Database["core"]["Enums"]["sale_kind"] | null
          status?: Database["derived"]["Enums"]["commission_status"]
          updated_at?: string
        }
        Relationships: []
      }
      contact_attribution: {
        Row: {
          channel: string | null
          computed_at: string
          contact_id: string
          created_at: string
          launch_id: string
          legacy_code: string | null
          live_no_reg: boolean
          matched_contact_id: string | null
          owner_code: string | null
          owner_group: Database["derived"]["Enums"]["owner_group"]
          partner_id: string | null
          rule: Database["derived"]["Enums"]["attribution_rule"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          computed_at?: string
          contact_id: string
          created_at?: string
          launch_id: string
          legacy_code?: string | null
          live_no_reg?: boolean
          matched_contact_id?: string | null
          owner_code?: string | null
          owner_group: Database["derived"]["Enums"]["owner_group"]
          partner_id?: string | null
          rule: Database["derived"]["Enums"]["attribution_rule"]
          updated_at?: string
        }
        Update: {
          channel?: string | null
          computed_at?: string
          contact_id?: string
          created_at?: string
          launch_id?: string
          legacy_code?: string | null
          live_no_reg?: boolean
          matched_contact_id?: string | null
          owner_code?: string | null
          owner_group?: Database["derived"]["Enums"]["owner_group"]
          partner_id?: string | null
          rule?: Database["derived"]["Enums"]["attribution_rule"]
          updated_at?: string
        }
        Relationships: []
      }
      contact_facts: {
        Row: {
          attended: NonNullable<Json>
          computed_at: string
          contact_id: string
          created_at: string
          distinct_partner_count: number
          first_reg_at: string | null
          first_reg_multiplier: number
          first_reg_session: string | null
          has_refund: boolean
          is_registrant: boolean
          launch_id: string
          partner_chain: NonNullable<Json>
          qual_tickets: number
          reg_points: number
          revenue_all_cents: number
          total_points: number
          updated_at: string
          utm_chain: NonNullable<Json>
          vip_gross: number
          vip_net: number
          vip_points: number
        }
        ComputedFields: never
        Insert: {
          attended?: NonNullable<Json>
          computed_at?: string
          contact_id: string
          created_at?: string
          distinct_partner_count?: number
          first_reg_at?: string | null
          first_reg_multiplier?: number
          first_reg_session?: string | null
          has_refund?: boolean
          is_registrant?: boolean
          launch_id: string
          partner_chain?: NonNullable<Json>
          qual_tickets?: number
          reg_points?: number
          revenue_all_cents?: number
          total_points?: number
          updated_at?: string
          utm_chain?: NonNullable<Json>
          vip_gross?: number
          vip_net?: number
          vip_points?: number
        }
        Update: {
          attended?: NonNullable<Json>
          computed_at?: string
          contact_id?: string
          created_at?: string
          distinct_partner_count?: number
          first_reg_at?: string | null
          first_reg_multiplier?: number
          first_reg_session?: string | null
          has_refund?: boolean
          is_registrant?: boolean
          launch_id?: string
          partner_chain?: NonNullable<Json>
          qual_tickets?: number
          reg_points?: number
          revenue_all_cents?: number
          total_points?: number
          updated_at?: string
          utm_chain?: NonNullable<Json>
          vip_gross?: number
          vip_net?: number
          vip_points?: number
        }
        Relationships: []
      }
      final_standings: {
        Row: {
          created_at: string
          display_name: string | null
          entry_code: string
          flash_cents: number
          frozen_at: string
          frozen_by: string | null
          id: string
          is_group: boolean
          launch_id: string
          member_codes: string[]
          optins: number
          place: number | null
          prize_cents: number
          qual_tickets: number
          qualified: boolean
          rank: number | null
          reg_points: number
          registrants: number
          revenue_all_cents: number
          total_points: number
          updated_at: string
          vip_net: number
          vip_points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          entry_code: string
          flash_cents?: number
          frozen_at?: string
          frozen_by?: string | null
          id?: string
          is_group?: boolean
          launch_id: string
          member_codes?: string[]
          optins?: number
          place?: number | null
          prize_cents?: number
          qual_tickets?: number
          qualified?: boolean
          rank?: number | null
          reg_points?: number
          registrants?: number
          revenue_all_cents?: number
          total_points?: number
          updated_at?: string
          vip_net?: number
          vip_points?: number
        }
        Update: {
          created_at?: string
          display_name?: string | null
          entry_code?: string
          flash_cents?: number
          frozen_at?: string
          frozen_by?: string | null
          id?: string
          is_group?: boolean
          launch_id?: string
          member_codes?: string[]
          optins?: number
          place?: number | null
          prize_cents?: number
          qual_tickets?: number
          qualified?: boolean
          rank?: number | null
          reg_points?: number
          registrants?: number
          revenue_all_cents?: number
          total_points?: number
          updated_at?: string
          vip_net?: number
          vip_points?: number
        }
        Relationships: []
      }
      flash_results: {
        Row: {
          amount_cents: number
          computed_at: string
          created_at: string
          entry_code: string
          id: string
          is_latest: boolean
          launch_id: string
          place: number | null
          progress: number
          reached_at: string | null
          round_code: string
          tier_target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          computed_at: string
          created_at?: string
          entry_code: string
          id?: string
          is_latest?: boolean
          launch_id: string
          place?: number | null
          progress?: number
          reached_at?: string | null
          round_code: string
          tier_target: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          computed_at?: string
          created_at?: string
          entry_code?: string
          id?: string
          is_latest?: boolean
          launch_id?: string
          place?: number | null
          progress?: number
          reached_at?: string | null
          round_code?: string
          tier_target?: number
          updated_at?: string
        }
        Relationships: []
      }
      leaderboard_snapshot: {
        Row: {
          computed_at: string
          contacts: number
          created_at: string
          display_name: string | null
          entry_code: string
          id: string
          is_group: boolean
          is_latest: boolean
          launch_id: string
          member_codes: string[]
          optins: number
          place: number | null
          prize_cents: number
          qual_tickets: number
          qualified: boolean
          rank: number | null
          reg_points: number
          registrants: number
          revenue_all_cents: number
          rpl_cents: number
          to_qualify: number
          total_points: number
          updated_at: string
          vip_net: number
          vip_points: number
        }
        ComputedFields: never
        Insert: {
          computed_at: string
          contacts?: number
          created_at?: string
          display_name?: string | null
          entry_code: string
          id?: string
          is_group?: boolean
          is_latest?: boolean
          launch_id: string
          member_codes?: string[]
          optins?: number
          place?: number | null
          prize_cents?: number
          qual_tickets?: number
          qualified?: boolean
          rank?: number | null
          reg_points?: number
          registrants?: number
          revenue_all_cents?: number
          rpl_cents?: number
          to_qualify?: number
          total_points?: number
          updated_at?: string
          vip_net?: number
          vip_points?: number
        }
        Update: {
          computed_at?: string
          contacts?: number
          created_at?: string
          display_name?: string | null
          entry_code?: string
          id?: string
          is_group?: boolean
          is_latest?: boolean
          launch_id?: string
          member_codes?: string[]
          optins?: number
          place?: number | null
          prize_cents?: number
          qual_tickets?: number
          qualified?: boolean
          rank?: number | null
          reg_points?: number
          registrants?: number
          revenue_all_cents?: number
          rpl_cents?: number
          to_qualify?: number
          total_points?: number
          updated_at?: string
          vip_net?: number
          vip_points?: number
        }
        Relationships: []
      }
      recompute_state: {
        Row: {
          created_at: string
          dirty_since: string | null
          is_dirty: boolean
          last_duration_ms: number | null
          last_error: string | null
          last_finished_at: string | null
          last_started_at: string | null
          launch_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dirty_since?: string | null
          is_dirty?: boolean
          last_duration_ms?: number | null
          last_error?: string | null
          last_finished_at?: string | null
          last_started_at?: string | null
          launch_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dirty_since?: string | null
          is_dirty?: boolean
          last_duration_ms?: number | null
          last_error?: string | null
          last_finished_at?: string | null
          last_started_at?: string | null
          launch_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_facts: {
        Row: {
          commission_cents: number
          commission_pct: number | null
          computed_at: string
          contact_id: string | null
          created_at: string
          is_back_end: boolean
          is_balance: boolean
          is_bundle: boolean
          is_duplicate: boolean
          is_vip: boolean
          launch_id: string
          multiplier: number
          never_credit_partner: boolean
          offer_name: string | null
          refunded_by: string | null
          sale_id: string
          sale_table: Database["core"]["Enums"]["sale_kind"]
          tickets: number
          updated_at: string
          vip_points: number
        }
        ComputedFields: never
        Insert: {
          commission_cents?: number
          commission_pct?: number | null
          computed_at?: string
          contact_id?: string | null
          created_at?: string
          is_back_end?: boolean
          is_balance?: boolean
          is_bundle?: boolean
          is_duplicate?: boolean
          is_vip?: boolean
          launch_id: string
          multiplier?: number
          never_credit_partner?: boolean
          offer_name?: string | null
          refunded_by?: string | null
          sale_id: string
          sale_table: Database["core"]["Enums"]["sale_kind"]
          tickets?: number
          updated_at?: string
          vip_points?: number
        }
        Update: {
          commission_cents?: number
          commission_pct?: number | null
          computed_at?: string
          contact_id?: string | null
          created_at?: string
          is_back_end?: boolean
          is_balance?: boolean
          is_bundle?: boolean
          is_duplicate?: boolean
          is_vip?: boolean
          launch_id?: string
          multiplier?: number
          never_credit_partner?: boolean
          offer_name?: string | null
          refunded_by?: string | null
          sale_id?: string
          sale_table?: Database["core"]["Enums"]["sale_kind"]
          tickets?: number
          updated_at?: string
          vip_points?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      mark_dirty: { Args: { p_launch_id: string }; Returns: undefined }
    }
    Enums: {
      attribution_rule:
        | "r01_partner_code"
        | "r02_same_email_code"
        | "r03_utm_source"
        | "r04_paid_plan"
        | "r05_paid_utm"
        | "r06_exact_email"
        | "r07_full_name"
        | "r08_email_one_off"
        | "r09_first_last_name"
        | "r10_receipt_id"
        | "r11_gmail_key"
        | "r12_local_part"
        | "r13_soft_app"
        | "r14_older_code"
        | "r15_own_channel"
        | "manual"
        | "none"
      commission_kind: "fe_pct" | "epl" | "be_pct" | "prize" | "flash"
      commission_status: "pending" | "approved" | "paid" | "void"
      owner_group: "affiliate" | "internal" | "paid" | "none"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  ingest: {
    Tables: {
      dead_letters: {
        Row: {
          attempts: number
          created_at: string
          error: string
          failed_at: string
          id: string
          raw_event_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          stack: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          created_at?: string
          error: string
          failed_at?: string
          id?: string
          raw_event_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          stack?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error?: string
          failed_at?: string
          id?: string
          raw_event_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          stack?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dead_letters_raw_event_id_fkey"
            columns: ["raw_event_id"]
            isOneToOne: false
            referencedRelation: "raw_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_map: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          match_type: Database["ingest"]["Enums"]["match_type"]
          match_value: string
          notes: string | null
          priority: number
          source: Database["ingest"]["Enums"]["source_name"]
          target: Database["ingest"]["Enums"]["event_target"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          match_type?: Database["ingest"]["Enums"]["match_type"]
          match_value: string
          notes?: string | null
          priority?: number
          source: Database["ingest"]["Enums"]["source_name"]
          target: Database["ingest"]["Enums"]["event_target"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          match_type?: Database["ingest"]["Enums"]["match_type"]
          match_value?: string
          notes?: string | null
          priority?: number
          source?: Database["ingest"]["Enums"]["source_name"]
          target?: Database["ingest"]["Enums"]["event_target"]
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          created_at: string
          hits: number
          ip: unknown
          source: Database["ingest"]["Enums"]["source_name"]
          updated_at: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hits?: number
          ip: unknown
          source: Database["ingest"]["Enums"]["source_name"]
          updated_at?: string
          window_start: string
        }
        Update: {
          created_at?: string
          hits?: number
          ip?: unknown
          source?: Database["ingest"]["Enums"]["source_name"]
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      raw_events: {
        Row: {
          attempts: number
          created_at: string
          event_type: string | null
          headers: NonNullable<Json>
          id: string
          idempotency_key: string
          last_error: string | null
          launch_id: string | null
          locked_until: string | null
          next_attempt_at: string | null
          occurred_at: string | null
          payload: NonNullable<Json>
          payload_sha256: string
          processed_at: string | null
          received_at: string
          request_id: string | null
          request_ip: unknown
          signature_valid: boolean | null
          source: Database["ingest"]["Enums"]["source_name"]
          source_event_id: string | null
          status: Database["ingest"]["Enums"]["event_status"]
          target: Database["ingest"]["Enums"]["event_target"] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          event_type?: string | null
          headers?: NonNullable<Json>
          id?: string
          idempotency_key: string
          last_error?: string | null
          launch_id?: string | null
          locked_until?: string | null
          next_attempt_at?: string | null
          occurred_at?: string | null
          payload: NonNullable<Json>
          payload_sha256: string
          processed_at?: string | null
          received_at?: string
          request_id?: string | null
          request_ip?: unknown
          signature_valid?: boolean | null
          source: Database["ingest"]["Enums"]["source_name"]
          source_event_id?: string | null
          status?: Database["ingest"]["Enums"]["event_status"]
          target?: Database["ingest"]["Enums"]["event_target"] | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_type?: string | null
          headers?: NonNullable<Json>
          id?: string
          idempotency_key?: string
          last_error?: string | null
          launch_id?: string | null
          locked_until?: string | null
          next_attempt_at?: string | null
          occurred_at?: string | null
          payload?: NonNullable<Json>
          payload_sha256?: string
          processed_at?: string | null
          received_at?: string
          request_id?: string | null
          request_ip?: unknown
          signature_valid?: boolean | null
          source?: Database["ingest"]["Enums"]["source_name"]
          source_event_id?: string | null
          status?: Database["ingest"]["Enums"]["event_status"]
          target?: Database["ingest"]["Enums"]["event_target"] | null
          updated_at?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_processing_enabled: boolean
          last_received_at: string | null
          name: Database["ingest"]["Enums"]["source_name"]
          secret_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_processing_enabled?: boolean
          last_received_at?: string | null
          name: Database["ingest"]["Enums"]["source_name"]
          secret_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_processing_enabled?: boolean
          last_received_at?: string | null
          name?: Database["ingest"]["Enums"]["source_name"]
          secret_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_events: {
        Args: { p_limit?: number; p_lock_seconds?: number }
        Returns: {
          attempts: number
          created_at: string
          event_type: string | null
          headers: NonNullable<Json>
          id: string
          idempotency_key: string
          last_error: string | null
          launch_id: string | null
          locked_until: string | null
          next_attempt_at: string | null
          occurred_at: string | null
          payload: NonNullable<Json>
          payload_sha256: string
          processed_at: string | null
          received_at: string
          request_id: string | null
          request_ip: unknown
          signature_valid: boolean | null
          source: Database["ingest"]["Enums"]["source_name"]
          source_event_id: string | null
          status: Database["ingest"]["Enums"]["event_status"]
          target: Database["ingest"]["Enums"]["event_target"] | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "raw_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      current_launch: { Args: Record<PropertyKey, never>; Returns: string }
      fail_event: {
        Args: { p_error: string; p_id: string; p_retry?: boolean }
        Returns: Database["ingest"]["Enums"]["event_status"]
      }
      finish_event: {
        Args: {
          p_id: string
          p_launch_id: string
          p_note: string
          p_status: Database["ingest"]["Enums"]["event_status"]
          p_target: Database["ingest"]["Enums"]["event_target"]
        }
        Returns: undefined
      }
      hit_rate_limit: {
        Args: {
          p_ip: unknown
          p_limit?: number
          p_source: Database["ingest"]["Enums"]["source_name"]
        }
        Returns: boolean
      }
      match_event: {
        Args: {
          p_event_name: string
          p_source: Database["ingest"]["Enums"]["source_name"]
        }
        Returns: Database["ingest"]["Enums"]["event_target"]
      }
      record_raw_events: {
        Args: {
          p_events: Json
          p_headers: Json
          p_request_id: string
          p_request_ip: unknown
          p_source: Database["ingest"]["Enums"]["source_name"]
        }
        Returns: {
          duplicate: boolean
          id: string
          idx: number
        }[]
      }
      resolve_launch: { Args: { p_label: string }; Returns: string }
      webhook_secrets: {
        Args: { p_source: Database["ingest"]["Enums"]["source_name"] }
        Returns: string[]
      }
    }
    Enums: {
      event_status:
        | "received"
        | "processing"
        | "processed"
        | "ignored"
        | "unmapped"
        | "failed"
        | "dead"
      event_target:
        | "optin"
        | "fe_sale_hint"
        | "be_sale_hint"
        | "refund_hint"
        | "webinar_attendance"
        | "challenge_attendance"
        | "breakout_attendance"
        | "soft_app"
        | "ad_daily_stat"
        | "previous_vip_buyer"
        | "partner_upsert"
        | "generic_event"
        | "ignore"
      match_type: "exact" | "regex" | "prefix"
      source_name: "ghl" | "whop" | "zapier" | "legacy_import" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  ops: {
    Tables: {
      alerts: {
        Row: {
          count: number
          created_at: string
          first_seen_at: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["ops"]["Enums"]["alert_severity"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          first_seen_at?: string
          id?: string
          kind: string
          last_seen_at?: string
          message: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["ops"]["Enums"]["alert_severity"]
          updated_at?: string
        }
        Update: {
          count?: number
          created_at?: string
          first_seen_at?: string
          id?: string
          kind?: string
          last_seen_at?: string
          message?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["ops"]["Enums"]["alert_severity"]
          updated_at?: string
        }
        Relationships: []
      }
      job_runs: {
        Row: {
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          job: string
          launch_id: string | null
          meta: NonNullable<Json>
          rows_in: number | null
          rows_out: number | null
          started_at: string
          status: Database["ops"]["Enums"]["job_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          job: string
          launch_id?: string | null
          meta?: NonNullable<Json>
          rows_in?: number | null
          rows_out?: number | null
          started_at?: string
          status?: Database["ops"]["Enums"]["job_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          job?: string
          launch_id?: string | null
          meta?: NonNullable<Json>
          rows_in?: number | null
          rows_out?: number | null
          started_at?: string
          status?: Database["ops"]["Enums"]["job_status"]
          updated_at?: string
        }
        Relationships: []
      }
      review_queue: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          id: string
          kind: Database["ops"]["Enums"]["review_kind"]
          launch_id: string | null
          ref_id: string
          ref_table: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind: Database["ops"]["Enums"]["review_kind"]
          launch_id?: string | null
          ref_id: string
          ref_table: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind?: Database["ops"]["Enums"]["review_kind"]
          launch_id?: string | null
          ref_id?: string
          ref_table?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_review_item: {
        Args: {
          p_details: Json
          p_kind: Database["ops"]["Enums"]["review_kind"]
          p_launch_id: string
          p_ref_id: string
          p_ref_table: string
        }
        Returns: undefined
      }
      apply_table_conventions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      kick_processor: { Args: Record<PropertyKey, never>; Returns: undefined }
      processor_secret: { Args: Record<PropertyKey, never>; Returns: string }
      raise_alert: {
        Args: {
          p_kind: string
          p_message: string
          p_severity: Database["ops"]["Enums"]["alert_severity"]
        }
        Returns: undefined
      }
    }
    Enums: {
      alert_severity: "info" | "warning" | "critical"
      job_status: "running" | "succeeded" | "failed" | "skipped"
      review_kind:
        | "unknown_plan"
        | "unknown_product"
        | "unmatched_purchase_hint"
        | "payment_without_contact"
        | "unmapped_event"
        | "no_launch"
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
  ads: {
    Enums: {},
  },
  api: {
    Enums: {},
  },
  app: {
    Enums: {
      app_role: ["super_admin", "exec", "team", "manager", "partner"],
    },
  },
  config: {
    Enums: {
      launch_status: ["draft", "live", "closed", "archived"],
      offer_kind: ["deposit", "resit"],
      product_category: [
        "vip_ticket",
        "vip_upgrade",
        "general_ticket",
        "fe_other",
        "be_product",
      ],
      source_match: ["exact", "prefix_dash", "regex"],
      source_rule_kind: [
        "internal_code",
        "paid_code",
        "paid_utm_source",
        "own_channel",
        "older_code_regex",
      ],
      test_filter_kind: ["partner_prefix", "email_domain", "name_regex"],
    },
  },
  core: {
    Enums: {
      identity_kind: ["email", "phone", "ghl_id", "whop_user_id"],
      partner_group_type: ["affiliate", "internal", "paid"],
      refund_match_method: ["whop_payment_id", "legacy_heuristic"],
      sale_classification: ["known", "unknown"],
      sale_kind: ["fe_sales", "be_deposits", "be_balance_payments"],
      sale_status: ["succeeded", "refunded", "partially_refunded", "disputed"],
    },
  },
  derived: {
    Enums: {
      attribution_rule: [
        "r01_partner_code",
        "r02_same_email_code",
        "r03_utm_source",
        "r04_paid_plan",
        "r05_paid_utm",
        "r06_exact_email",
        "r07_full_name",
        "r08_email_one_off",
        "r09_first_last_name",
        "r10_receipt_id",
        "r11_gmail_key",
        "r12_local_part",
        "r13_soft_app",
        "r14_older_code",
        "r15_own_channel",
        "manual",
        "none",
      ],
      commission_kind: ["fe_pct", "epl", "be_pct", "prize", "flash"],
      commission_status: ["pending", "approved", "paid", "void"],
      owner_group: ["affiliate", "internal", "paid", "none"],
    },
  },
  ingest: {
    Enums: {
      event_status: [
        "received",
        "processing",
        "processed",
        "ignored",
        "unmapped",
        "failed",
        "dead",
      ],
      event_target: [
        "optin",
        "fe_sale_hint",
        "be_sale_hint",
        "refund_hint",
        "webinar_attendance",
        "challenge_attendance",
        "breakout_attendance",
        "soft_app",
        "ad_daily_stat",
        "previous_vip_buyer",
        "partner_upsert",
        "generic_event",
        "ignore",
      ],
      match_type: ["exact", "regex", "prefix"],
      source_name: ["ghl", "whop", "zapier", "legacy_import", "admin"],
    },
  },
  ops: {
    Enums: {
      alert_severity: ["info", "warning", "critical"],
      job_status: ["running", "succeeded", "failed", "skipped"],
      review_kind: [
        "unknown_plan",
        "unknown_product",
        "unmatched_purchase_hint",
        "payment_without_contact",
        "unmapped_event",
        "no_launch",
      ],
    },
  },
} as const
