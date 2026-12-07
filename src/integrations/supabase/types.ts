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
      bookings: {
        Row: {
          agency_amount: number | null
          arrival_time: string | null
          beauty: string | null
          brand: string | null
          briefing: string | null
          casting_id: string | null
          client: string | null
          commission_pct: number
          contact: string | null
          contract_path: string | null
          created_at: string
          created_by: string | null
          fee: number
          food: string | null
          id: string
          location: string | null
          model_id: string
          model_net: number | null
          notes: string | null
          participant_id: string | null
          payment_due: string | null
          payment_method: string | null
          production: string | null
          project: string
          status: Database["public"]["Enums"]["booking_status"]
          transport: string | null
          updated_at: string
          wardrobe: string | null
          work_date: string | null
          work_time: string | null
        }
        ComputedFields: never
        Insert: {
          agency_amount?: never
          arrival_time?: string | null
          beauty?: string | null
          brand?: string | null
          briefing?: string | null
          casting_id?: string | null
          client?: string | null
          commission_pct?: number
          contact?: string | null
          contract_path?: string | null
          created_at?: string
          created_by?: string | null
          fee?: number
          food?: string | null
          id?: string
          location?: string | null
          model_id: string
          model_net?: never
          notes?: string | null
          participant_id?: string | null
          payment_due?: string | null
          payment_method?: string | null
          production?: string | null
          project: string
          status?: Database["public"]["Enums"]["booking_status"]
          transport?: string | null
          updated_at?: string
          wardrobe?: string | null
          work_date?: string | null
          work_time?: string | null
        }
        Update: {
          agency_amount?: never
          arrival_time?: string | null
          beauty?: string | null
          brand?: string | null
          briefing?: string | null
          casting_id?: string | null
          client?: string | null
          commission_pct?: number
          contact?: string | null
          contract_path?: string | null
          created_at?: string
          created_by?: string | null
          fee?: number
          food?: string | null
          id?: string
          location?: string | null
          model_id?: string
          model_net?: never
          notes?: string | null
          participant_id?: string | null
          payment_due?: string | null
          payment_method?: string | null
          production?: string | null
          project?: string
          status?: Database["public"]["Enums"]["booking_status"]
          transport?: string | null
          updated_at?: string
          wardrobe?: string | null
          work_date?: string | null
          work_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_casting_id_fkey"
            columns: ["casting_id"]
            isOneToOne: false
            referencedRelation: "castings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "casting_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      casting_participants: {
        Row: {
          availability_note: string | null
          casting_id: string
          created_at: string
          id: string
          is_favorite: boolean
          model_id: string
          model_message: string | null
          responded_at: string | null
          source: string
          staff_notes: string | null
          status: Database["public"]["Enums"]["participation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_note?: string | null
          casting_id: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          model_id: string
          model_message?: string | null
          responded_at?: string | null
          source: string
          staff_notes?: string | null
          status: Database["public"]["Enums"]["participation_status"]
          updated_at?: string
        }
        Update: {
          availability_note?: string | null
          casting_id?: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          model_id?: string
          model_message?: string | null
          responded_at?: string | null
          source?: string
          staff_notes?: string | null
          status?: Database["public"]["Enums"]["participation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "casting_participants_casting_id_fkey"
            columns: ["casting_id"]
            isOneToOne: false
            referencedRelation: "castings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "casting_participants_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      castings: {
        Row: {
          age_max: number | null
          age_min: number | null
          brand: string | null
          categories: string[]
          city: string | null
          client: string | null
          created_at: string
          created_by: string | null
          deadline: string | null
          description: string | null
          desired_profile: string | null
          dress_size: string | null
          event_date: string | null
          event_time: string | null
          fee: number | null
          gender_req: string | null
          height_max: number | null
          height_min: number | null
          id: string
          is_demo: boolean
          job_type: string
          location: string | null
          mode: string
          notes: string | null
          payment_method: string | null
          producer: string | null
          show_fee: boolean
          status: Database["public"]["Enums"]["casting_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_max?: number | null
          age_min?: number | null
          brand?: string | null
          categories?: string[]
          city?: string | null
          client?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          desired_profile?: string | null
          dress_size?: string | null
          event_date?: string | null
          event_time?: string | null
          fee?: number | null
          gender_req?: string | null
          height_max?: number | null
          height_min?: number | null
          id?: string
          is_demo?: boolean
          job_type?: string
          location?: string | null
          mode?: string
          notes?: string | null
          payment_method?: string | null
          producer?: string | null
          show_fee?: boolean
          status?: Database["public"]["Enums"]["casting_status"]
          title: string
          updated_at?: string
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          brand?: string | null
          categories?: string[]
          city?: string | null
          client?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          desired_profile?: string | null
          dress_size?: string | null
          event_date?: string | null
          event_time?: string | null
          fee?: number | null
          gender_req?: string | null
          height_max?: number | null
          height_min?: number | null
          id?: string
          is_demo?: boolean
          job_type?: string
          location?: string | null
          mode?: string
          notes?: string | null
          payment_method?: string | null
          producer?: string | null
          show_fee?: boolean
          status?: Database["public"]["Enums"]["casting_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      finance_entries: {
        Row: {
          amount: number
          category: string
          counterparty: string | null
          created_at: string
          created_by: string | null
          description: string
          direction: string
          due_date: string | null
          id: string
          notes: string | null
          payment_method: string | null
          reference: string | null
          settled_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          counterparty?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          direction: string
          due_date?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          reference?: string | null
          settled_at?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          counterparty?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          direction?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          reference?: string | null
          settled_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      message_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          title?: string
        }
        Relationships: []
      }
      model_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          model_id: string
          notes: string | null
          path: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          model_id: string
          notes?: string | null
          path: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          model_id?: string
          notes?: string | null
          path?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_documents_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      model_favorites: {
        Row: {
          created_at: string
          model_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          model_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          model_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_favorites_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      model_media: {
        Row: {
          created_at: string
          id: string
          kind: string
          model_id: string
          path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          model_id: string
          path: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          model_id?: string
          path?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_media_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      model_portfolio_share_media: {
        Row: {
          media_id: string
          share_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          media_id: string
          share_id: string
          sort_order?: number
        }
        Update: {
          media_id?: string
          share_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "model_portfolio_share_media_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "model_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_portfolio_share_media_share_id_fkey"
            columns: ["share_id"]
            isOneToOne: false
            referencedRelation: "model_portfolio_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      model_portfolio_shares: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          model_id: string
          revoked_at: string | null
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          model_id: string
          revoked_at?: string | null
          token_hash: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          model_id?: string
          revoked_at?: string | null
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_portfolio_shares_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      models: {
        Row: {
          artistic_name: string | null
          availability: string
          avatar_path: string | null
          bio: string | null
          birth_date: string | null
          bust_cm: number | null
          categories: string[]
          city: string | null
          created_at: string
          data_consent: boolean
          dress_size: string | null
          full_name: string
          gender: string | null
          guardian_consent: boolean
          guardian_consent_at: string | null
          guardian_name: string | null
          guardian_phone: string | null
          guardian_relation: string | null
          height_cm: number | null
          hips_cm: number | null
          id: string
          instagram: string | null
          is_demo: boolean
          minor_reviewed: boolean
          pending_review: boolean
          review_notes: string | null
          shoe_size: string | null
          state: string | null
          status: Database["public"]["Enums"]["model_status"]
          updated_at: string
          user_id: string | null
          waist_cm: number | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          artistic_name?: string | null
          availability?: string
          avatar_path?: string | null
          bio?: string | null
          birth_date?: string | null
          bust_cm?: number | null
          categories?: string[]
          city?: string | null
          created_at?: string
          data_consent?: boolean
          dress_size?: string | null
          full_name: string
          gender?: string | null
          guardian_consent?: boolean
          guardian_consent_at?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_relation?: string | null
          height_cm?: number | null
          hips_cm?: number | null
          id?: string
          instagram?: string | null
          is_demo?: boolean
          minor_reviewed?: boolean
          pending_review?: boolean
          review_notes?: string | null
          shoe_size?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["model_status"]
          updated_at?: string
          user_id?: string | null
          waist_cm?: number | null
          whatsapp?: string | null
        }
        Update: {
          artistic_name?: string | null
          availability?: string
          avatar_path?: string | null
          bio?: string | null
          birth_date?: string | null
          bust_cm?: number | null
          categories?: string[]
          city?: string | null
          created_at?: string
          data_consent?: boolean
          dress_size?: string | null
          full_name?: string
          gender?: string | null
          guardian_consent?: boolean
          guardian_consent_at?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_relation?: string | null
          height_cm?: number | null
          hips_cm?: number | null
          id?: string
          instagram?: string | null
          is_demo?: boolean
          minor_reviewed?: boolean
          pending_review?: boolean
          review_notes?: string | null
          shoe_size?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["model_status"]
          updated_at?: string
          user_id?: string | null
          waist_cm?: number | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          booking_id: string | null
          casting_id: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          sent_by: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          booking_id?: string | null
          casting_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          sent_by?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          booking_id?: string | null
          casting_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          sent_by?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_casting_id_fkey"
            columns: ["casting_id"]
            isOneToOne: false
            referencedRelation: "castings"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_to_casting: {
        Args: { _availability: string; _casting_id: string; _message: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      my_casting_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_model_approved: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_model_id: { Args: Record<PropertyKey, never>; Returns: string }
      notify_model: {
        Args: {
          _body: string
          _booking?: string
          _casting?: string
          _link: string
          _model_id: string
          _title: string
        }
        Returns: undefined
      }
      notify_staff: {
        Args: {
          _body: string
          _casting?: string
          _link: string
          _title: string
        }
        Returns: undefined
      }
      respond_participation: {
        Args: { _message: string; _participation_id: string; _response: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "booker" | "model"
      booking_status:
        | "pre_booking"
        | "aguardando_confirmacao"
        | "confirmado"
        | "em_andamento"
        | "realizado"
        | "aguardando_pagamento"
        | "pago"
        | "cancelado"
      casting_status:
        | "rascunho"
        | "aberto"
        | "convites_enviados"
        | "inscricoes_abertas"
        | "em_selecao"
        | "selecionados"
        | "reserva"
        | "finalizado"
        | "cancelado"
      model_status: "pendente" | "aprovado" | "reprovado" | "ajustes"
      participation_status:
        | "inscrito"
        | "convite_recebido"
        | "aguardando_resposta"
        | "disponivel"
        | "indisponivel"
        | "selecionado"
        | "pre_selecionado"
        | "reserva"
        | "reprovado"
        | "confirmado"
        | "contratado"
        | "info_solicitada"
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
      app_role: ["admin", "booker", "model"],
      booking_status: [
        "pre_booking",
        "aguardando_confirmacao",
        "confirmado",
        "em_andamento",
        "realizado",
        "aguardando_pagamento",
        "pago",
        "cancelado",
      ],
      casting_status: [
        "rascunho",
        "aberto",
        "convites_enviados",
        "inscricoes_abertas",
        "em_selecao",
        "selecionados",
        "reserva",
        "finalizado",
        "cancelado",
      ],
      model_status: ["pendente", "aprovado", "reprovado", "ajustes"],
      participation_status: [
        "inscrito",
        "convite_recebido",
        "aguardando_resposta",
        "disponivel",
        "indisponivel",
        "selecionado",
        "pre_selecionado",
        "reserva",
        "reprovado",
        "confirmado",
        "contratado",
        "info_solicitada",
      ],
    },
  },
} as const
