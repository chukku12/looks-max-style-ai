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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      ai_features: {
        Row: {
          api_endpoint: string | null
          created_at: string
          credit_cost: number
          default_config: Json
          description: string
          feature_id: string
          icon: string | null
          name: string
          sort_order: number
          status: string
          widget_component: string | null
        }
        Insert: {
          api_endpoint?: string | null
          created_at?: string
          credit_cost?: number
          default_config?: Json
          description: string
          feature_id: string
          icon?: string | null
          name: string
          sort_order?: number
          status?: string
          widget_component?: string | null
        }
        Update: {
          api_endpoint?: string | null
          created_at?: string
          credit_cost?: number
          default_config?: Json
          description?: string
          feature_id?: string
          icon?: string | null
          name?: string
          sort_order?: number
          status?: string
          widget_component?: string | null
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          merchant_id: string
          name: string
          public_key: string | null
          revoked: boolean
          store_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          merchant_id: string
          name?: string
          public_key?: string | null
          revoked?: boolean
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          merchant_id?: string
          name?: string
          public_key?: string | null
          revoked?: boolean
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_sources: {
        Row: {
          config: Json
          created_at: string
          id: string
          last_error: string | null
          last_synced_at: string | null
          merchant_id: string
          name: string
          product_count: number
          status: string
          store_id: string
          type: string
        }
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          merchant_id: string
          name?: string
          product_count?: number
          status?: string
          store_id: string
          type?: string
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          merchant_id?: string
          name?: string
          product_count?: number
          status?: string
          store_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_sources_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_sources_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          feature_id: string | null
          id: string
          merchant_id: string
          type: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          feature_id?: string | null
          id?: string
          merchant_id: string
          type: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          feature_id?: string | null
          id?: string
          merchant_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_wallets: {
        Row: {
          balance: number
          low_balance_threshold: number
          merchant_id: string
          updated_at: string
        }
        Insert: {
          balance?: number
          low_balance_threshold?: number
          merchant_id: string
          updated_at?: string
        }
        Update: {
          balance?: number
          low_balance_threshold?: number
          merchant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_wallets_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_features: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          feature_id: string
          id: string
          merchant_id: string
          store_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          feature_id: string
          id?: string
          merchant_id: string
          store_id: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          feature_id?: string
          id?: string
          merchant_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_features_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["feature_id"]
          },
          {
            foreignKeyName: "merchant_features_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_features_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          company_name: string
          contact_email: string | null
          created_at: string
          id: string
          owner_id: string
        }
        Insert: {
          company_name: string
          contact_email?: string | null
          created_at?: string
          id?: string
          owner_id: string
        }
        Update: {
          company_name?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      outfit_battles: {
        Row: {
          created_at: string
          id: string
          image_a: string | null
          image_b: string | null
          occasion: string | null
          reasoning: string | null
          score_a: number | null
          score_b: number | null
          store_id: string | null
          user_id: string | null
          winner: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_a?: string | null
          image_b?: string | null
          occasion?: string | null
          reasoning?: string | null
          score_a?: number | null
          score_b?: number | null
          store_id?: string | null
          user_id?: string | null
          winner?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_a?: string | null
          image_b?: string | null
          occasion?: string | null
          reasoning?: string | null
          score_a?: number | null
          score_b?: number | null
          store_id?: string | null
          user_id?: string | null
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outfit_battles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      outfit_favourites: {
        Row: {
          created_at: string
          id: string
          image_url: string
          occasion: string | null
          prompt: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          occasion?: string | null
          prompt?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          occasion?: string | null
          prompt?: string | null
          user_id?: string
        }
        Relationships: []
      }
      outfit_ratings: {
        Row: {
          color_score: number
          created_at: string
          fit_score: number
          id: string
          image_url: string | null
          improvements: Json | null
          overall_score: number
          strengths: Json | null
          style_score: number
          summary: string | null
          tips: Json | null
          user_id: string
        }
        Insert: {
          color_score: number
          created_at?: string
          fit_score: number
          id?: string
          image_url?: string | null
          improvements?: Json | null
          overall_score: number
          strengths?: Json | null
          style_score: number
          summary?: string | null
          tips?: Json | null
          user_id: string
        }
        Update: {
          color_score?: number
          created_at?: string
          fit_score?: number
          id?: string
          image_url?: string | null
          improvements?: Json | null
          overall_score?: number
          strengths?: Json | null
          style_score?: number
          summary?: string | null
          tips?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          available: boolean
          category: string | null
          created_at: string
          currency: string
          description: string | null
          external_id: string | null
          id: string
          image_url: string | null
          merchant_id: string
          price: number | null
          product_url: string | null
          raw: Json
          source_id: string | null
          store_id: string
          title: string
          updated_at: string
        }
        Insert: {
          available?: boolean
          category?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          external_id?: string | null
          id?: string
          image_url?: string | null
          merchant_id: string
          price?: number | null
          product_url?: string | null
          raw?: Json
          source_id?: string | null
          store_id: string
          title: string
          updated_at?: string
        }
        Update: {
          available?: boolean
          category?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          external_id?: string | null
          id?: string
          image_url?: string | null
          merchant_id?: string
          price?: number | null
          product_url?: string | null
          raw?: Json
          source_id?: string | null
          store_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "catalog_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age_range: string | null
          avatar_url: string | null
          avoid_colors: Json | null
          avoid_styles: Json | null
          best_colors: Json | null
          best_styles: Json | null
          body_description: string | null
          body_shape: string | null
          created_at: string
          date_of_birth: string | null
          display_name: string | null
          face_analysis: Json | null
          face_shape: string | null
          gender: string | null
          height_estimate: string | null
          id: string
          seasonal_palette: string | null
          shoulder_width: string | null
          skin_description: string | null
          skin_undertone: string | null
          style_preference: string[] | null
          waist_proportion: string | null
        }
        Insert: {
          age_range?: string | null
          avatar_url?: string | null
          avoid_colors?: Json | null
          avoid_styles?: Json | null
          best_colors?: Json | null
          best_styles?: Json | null
          body_description?: string | null
          body_shape?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          face_analysis?: Json | null
          face_shape?: string | null
          gender?: string | null
          height_estimate?: string | null
          id: string
          seasonal_palette?: string | null
          shoulder_width?: string | null
          skin_description?: string | null
          skin_undertone?: string | null
          style_preference?: string[] | null
          waist_proportion?: string | null
        }
        Update: {
          age_range?: string | null
          avatar_url?: string | null
          avoid_colors?: Json | null
          avoid_styles?: Json | null
          best_colors?: Json | null
          best_styles?: Json | null
          body_description?: string | null
          body_shape?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          face_analysis?: Json | null
          face_shape?: string | null
          gender?: string | null
          height_estimate?: string | null
          id?: string
          seasonal_palette?: string | null
          shoulder_width?: string | null
          skin_description?: string | null
          skin_undertone?: string | null
          style_preference?: string[] | null
          waist_proportion?: string | null
        }
        Relationships: []
      }
      stores: {
        Row: {
          created_at: string
          domain: string | null
          id: string
          merchant_id: string
          name: string
          platform: string
          status: string
        }
        Insert: {
          created_at?: string
          domain?: string | null
          id?: string
          merchant_id: string
          name: string
          platform?: string
          status?: string
        }
        Update: {
          created_at?: string
          domain?: string | null
          id?: string
          merchant_id?: string
          name?: string
          platform?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      style_reports: {
        Row: {
          created_at: string
          id: string
          report_data: Json
          user_id: string
          week_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          report_data: Json
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          report_data?: Json
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      tryon_generations: {
        Row: {
          created_at: string
          id: string
          product_id: string | null
          product_image_url: string | null
          product_name: string | null
          product_url: string | null
          profile_id: string | null
          result_image_url: string | null
          saved: boolean
          store_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_image_url?: string | null
          product_name?: string | null
          product_url?: string | null
          profile_id?: string | null
          result_image_url?: string | null
          saved?: boolean
          store_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_image_url?: string | null
          product_name?: string | null
          product_url?: string | null
          profile_id?: string | null
          result_image_url?: string | null
          saved?: boolean
          store_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tryon_generations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "tryon_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tryon_generations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      tryon_profile_stores: {
        Row: {
          consented_at: string
          id: string
          profile_id: string
          store_id: string
        }
        Insert: {
          consented_at?: string
          id?: string
          profile_id: string
          store_id: string
        }
        Update: {
          consented_at?: string
          id?: string
          profile_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tryon_profile_stores_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "tryon_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tryon_profile_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      tryon_profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          photo_path: string | null
          photo_updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          photo_path?: string | null
          photo_updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          photo_path?: string | null
          photo_updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      usage_events: {
        Row: {
          created_at: string
          credits_used: number
          feature_id: string
          id: string
          latency_ms: number | null
          merchant_id: string
          metadata: Json
          status: string
          store_id: string | null
        }
        Insert: {
          created_at?: string
          credits_used?: number
          feature_id: string
          id?: string
          latency_ms?: number | null
          merchant_id: string
          metadata?: Json
          status?: string
          store_id?: string | null
        }
        Update: {
          created_at?: string
          credits_used?: number
          feature_id?: string
          id?: string
          latency_ms?: number | null
          merchant_id?: string
          metadata?: Json
          status?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usage_events_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usage_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      wardrobe_items: {
        Row: {
          category: string
          color: string
          created_at: string
          id: string
          image_url: string | null
          name: string
          user_id: string
        }
        Insert: {
          category?: string
          color?: string
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          user_id: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      webhooks: {
        Row: {
          active: boolean
          created_at: string
          events: string[]
          id: string
          merchant_id: string
          store_id: string | null
          url: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          events?: string[]
          id?: string
          merchant_id: string
          store_id?: string | null
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          events?: string[]
          id?: string
          merchant_id?: string
          store_id?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhooks_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhooks_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      spend_credits: {
        Args: {
          _feature_id: string
          _merchant_id: string
          _metadata?: Json
          _store_id: string
        }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
