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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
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
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
