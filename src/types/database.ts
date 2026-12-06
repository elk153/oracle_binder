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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      binder_cards: {
        Row: {
          acquired_at: string | null
          acquisition_format: string | null
          acquisition_type: string | null
          binder_id: string | null
          condition: string | null
          created_at: string
          disposal_price: number | null
          disposed_at: string | null
          finish: string | null
          id: string
          language: string | null
          location: string | null
          notes: string | null
          purchase_price: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          acquired_at?: string | null
          acquisition_format?: string | null
          acquisition_type?: string | null
          binder_id?: string | null
          condition?: string | null
          created_at?: string
          disposal_price?: number | null
          disposed_at?: string | null
          finish?: string | null
          id?: string
          language?: string | null
          location?: string | null
          notes?: string | null
          purchase_price?: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          acquired_at?: string | null
          acquisition_format?: string | null
          acquisition_type?: string | null
          binder_id?: string | null
          condition?: string | null
          created_at?: string
          disposal_price?: number | null
          disposed_at?: string | null
          finish?: string | null
          id?: string
          language?: string | null
          location?: string | null
          notes?: string | null
          purchase_price?: number | null
          rarity?: string
          scryfall_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "binder_cards_binder_id_fkey"
            columns: ["binder_id"]
            isOneToOne: false
            referencedRelation: "binders"
            referencedColumns: ["id"]
          },
        ]
      }
      binders: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      deck_cards: {
        Row: {
          binder_card_id: string | null
          created_at: string
          deck_id: string
          id: string
          kind: string
          scryfall_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          binder_card_id?: string | null
          created_at?: string
          deck_id: string
          id?: string
          kind: string
          scryfall_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          binder_card_id?: string | null
          created_at?: string
          deck_id?: string
          id?: string
          kind?: string
          scryfall_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deck_cards_binder_card_id_fkey"
            columns: ["binder_card_id"]
            isOneToOne: false
            referencedRelation: "binder_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deck_cards_deck_id_fkey"
            columns: ["deck_id"]
            isOneToOne: false
            referencedRelation: "decks"
            referencedColumns: ["id"]
          },
        ]
      }
      decks: {
        Row: {
          cover_card_id: string | null
          created_at: string
          format: string | null
          id: string
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cover_card_id?: string | null
          created_at?: string
          format?: string | null
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          cover_card_id?: string | null
          created_at?: string
          format?: string | null
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decks_cover_card_fkey"
            columns: ["id", "cover_card_id"]
            isOneToOne: false
            referencedRelation: "deck_cards"
            referencedColumns: ["deck_id", "id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          scryfall_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          scryfall_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          scryfall_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          hand_breakpoint: number
          hand_layout: string
          language: string
          theme: string
          updated_at: string
          user_id: string
        }
        Insert: {
          hand_breakpoint?: number
          hand_layout?: string
          language?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          hand_breakpoint?: number
          hand_layout?: string
          language?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_binder_copy_to_deck: {
        Args: {
          p_copy_changes: Json
          p_copy_id: string
          p_deck_id: string
          p_rarity: string
          p_scryfall_id: string
        }
        Returns: {
          acquired_at: string | null
          acquisition_format: string | null
          acquisition_type: string | null
          binder_id: string | null
          condition: string | null
          created_at: string
          disposal_price: number | null
          disposed_at: string | null
          finish: string | null
          id: string
          language: string | null
          location: string | null
          notes: string | null
          purchase_price: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "binder_cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_binder_copies: {
        Args: { p_copy_ids: string[] }
        Returns: undefined
      }
      delete_deck_entries: {
        Args: { p_entry_ids: string[] }
        Returns: undefined
      }
      dispose_binder_copies: {
        Args: { p_copy_ids: string[]; p_disposal_status: string }
        Returns: {
          acquired_at: string | null
          acquisition_format: string | null
          acquisition_type: string | null
          binder_id: string | null
          condition: string | null
          created_at: string
          disposal_price: number | null
          disposed_at: string | null
          finish: string | null
          id: string
          language: string | null
          location: string | null
          notes: string | null
          purchase_price: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "binder_cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      move_binder_copy_to_location: {
        Args: {
          p_binder_id: string | null
          p_copy_changes: Json
          p_copy_id: string
          p_deck_id: string | null
        }
        Returns: {
          acquired_at: string | null
          acquisition_format: string | null
          acquisition_type: string | null
          binder_id: string | null
          condition: string | null
          created_at: string
          disposal_price: number | null
          disposed_at: string | null
          finish: string | null
          id: string
          language: string | null
          location: string | null
          notes: string | null
          purchase_price: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "binder_cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_deck_entries: {
        Args: { p_binder_id: string | null; p_entry_ids: string[] }
        Returns: {
          acquired_at: string | null
          acquisition_format: string | null
          acquisition_type: string | null
          binder_id: string | null
          condition: string | null
          created_at: string
          disposal_price: number | null
          disposed_at: string | null
          finish: string | null
          id: string
          language: string | null
          location: string | null
          notes: string | null
          purchase_price: number | null
          rarity: string
          scryfall_id: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "binder_cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_or_dispose_binder_copy: {
        Args: {
          p_copy_changes: Json
          p_copy_id: string
          p_disposal_status: string | null
        }
        Returns: undefined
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
