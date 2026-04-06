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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string | null
          claim_id: string
          created_at: string | null
          id: number
          notes: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          appointment_date?: string | null
          claim_id: string
          created_at?: string | null
          id?: number
          notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          appointment_date?: string | null
          claim_id?: string
          created_at?: string | null
          id?: number
          notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      claims: {
        Row: {
          claim_id: string | null
          claimant_email: string | null
          claimant_name: string | null
          created_at: string
          id: number
          insurer_name: string | null
          is_demo: boolean | null
          notes: string | null
          policy_number: string | null
          source: string | null
          status: string | null
          summary: string | null
          title: string | null
          updated_at: string | null
          user_name: string | null
        }
        Insert: {
          claim_id?: string | null
          claimant_email?: string | null
          claimant_name?: string | null
          created_at?: string
          id?: number
          insurer_name?: string | null
          is_demo?: boolean | null
          notes?: string | null
          policy_number?: string | null
          source?: string | null
          status?: string | null
          summary?: string | null
          title?: string | null
          updated_at?: string | null
          user_name?: string | null
        }
        Update: {
          claim_id?: string | null
          claimant_email?: string | null
          claimant_name?: string | null
          created_at?: string
          id?: number
          insurer_name?: string | null
          is_demo?: boolean | null
          notes?: string | null
          policy_number?: string | null
          source?: string | null
          status?: string | null
          summary?: string | null
          title?: string | null
          updated_at?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      conversation_messages: {
        Row: {
          content: string
          conversation_id: number | null
          created_at: string
          id: number
          message_type: string
          timestamp_ms: number | null
        }
        Insert: {
          content: string
          conversation_id?: number | null
          created_at?: string
          id?: number
          message_type: string
          timestamp_ms?: number | null
        }
        Update: {
          content?: string
          conversation_id?: number | null
          created_at?: string
          id?: number
          message_type?: string
          timestamp_ms?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_id: string
          claim_id: string | null
          created_at: string
          device_id: string | null
          elevenlabs_conversation_id: string | null
          ended_at: string | null
          id: number
          started_at: string | null
          status: string
          summary: string | null
          user_name: string | null
        }
        Insert: {
          agent_id?: string
          claim_id?: string | null
          created_at?: string
          device_id?: string | null
          elevenlabs_conversation_id?: string | null
          ended_at?: string | null
          id?: number
          started_at?: string | null
          status?: string
          summary?: string | null
          user_name?: string | null
        }
        Update: {
          agent_id?: string
          claim_id?: string | null
          created_at?: string
          device_id?: string | null
          elevenlabs_conversation_id?: string | null
          ended_at?: string | null
          id?: number
          started_at?: string | null
          status?: string
          summary?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      demo_access_logs: {
        Row: {
          accessed_at: string | null
          claim_id: string | null
          id: number
          ip_address: unknown
          token_hash: string | null
          user_agent: string | null
        }
        Insert: {
          accessed_at?: string | null
          claim_id?: string | null
          id?: number
          ip_address?: unknown
          token_hash?: string | null
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string | null
          claim_id?: string | null
          id?: number
          ip_address?: unknown
          token_hash?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      demo_links: {
        Row: {
          claim_id: string
          created_at: string | null
          email: string
          expires_at: string
          id: number
          notes: string | null
          token: string
        }
        Insert: {
          claim_id: string
          created_at?: string | null
          email: string
          expires_at: string
          id?: number
          notes?: string | null
          token: string
        }
        Update: {
          claim_id?: string
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: number
          notes?: string | null
          token?: string
        }
        Relationships: []
      }
      evidence: {
        Row: {
          audit_result: Json | null
          audit_status: string | null
          audit_timestamp: string | null
          claim_id: string | null
          created_at: string
          details: string | null
          evidence_type: string | null
          file_path: string | null
          gcs_url: string | null
          id: number
          signed_url: string | null
          signed_url_expires_at: string | null
        }
        Insert: {
          audit_result?: Json | null
          audit_status?: string | null
          audit_timestamp?: string | null
          claim_id?: string | null
          created_at?: string
          details?: string | null
          evidence_type?: string | null
          file_path?: string | null
          gcs_url?: string | null
          id?: number
          signed_url?: string | null
          signed_url_expires_at?: string | null
        }
        Update: {
          audit_result?: Json | null
          audit_status?: string | null
          audit_timestamp?: string | null
          claim_id?: string | null
          created_at?: string
          details?: string | null
          evidence_type?: string | null
          file_path?: string | null
          gcs_url?: string | null
          id?: number
          signed_url?: string | null
          signed_url_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claims"
            referencedColumns: ["claim_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"] | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      valuations: {
        Row: {
          amount: number | null
          claim_id: string
          created_at: string | null
          id: number
          notes: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount?: number | null
          claim_id: string
          created_at?: string | null
          id?: number
          notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          claim_id?: string
          created_at?: string | null
          id?: number
          notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_demo_token: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_valid_demo_token: {
        Args: { claim_id_param: string; token_param: string }
        Returns: boolean
      }
      validate_demo_access: {
        Args: { p_claim_id: string; p_token: string }
        Returns: boolean
      }
    }
    Enums: {
      user_role: "user" | "admin"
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
    Enums: {
      user_role: ["user", "admin"],
    },
  },
} as const
