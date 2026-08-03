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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      caminhoes: {
        Row: {
          ano: number
          consumo_medio: number
          created_at: string
          empresa_id: string
          id: string
          km_atual: number
          marca: string
          modelo: string
          placa: string
          proxima_revisao_data: string | null
          proxima_revisao_km: number
          renavam: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ano?: number
          consumo_medio?: number
          created_at?: string
          empresa_id: string
          id?: string
          km_atual?: number
          marca?: string
          modelo?: string
          placa: string
          proxima_revisao_data?: string | null
          proxima_revisao_km?: number
          renavam?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ano?: number
          consumo_medio?: number
          created_at?: string
          empresa_id?: string
          id?: string
          km_atual?: number
          marca?: string
          modelo?: string
          placa?: string
          proxima_revisao_data?: string | null
          proxima_revisao_km?: number
          renavam?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "caminhoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_itens: {
        Row: {
          checklist_id: string
          created_at: string
          foto_path: string | null
          id: string
          item: string
          observacao: string
          ordem: number
          situacao: string
          updated_at: string
        }
        Insert: {
          checklist_id: string
          created_at?: string
          foto_path?: string | null
          id?: string
          item: string
          observacao?: string
          ordem?: number
          situacao?: string
          updated_at?: string
        }
        Update: {
          checklist_id?: string
          created_at?: string
          foto_path?: string | null
          id?: string
          item?: string
          observacao?: string
          ordem?: number
          situacao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_itens_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklists: {
        Row: {
          caminhao_id: string | null
          created_at: string
          data: string
          empresa_id: string
          frete_id: string | null
          id: string
          km: number
          observacoes: string
          responsavel: string
          status: string
          tipo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          caminhao_id?: string | null
          created_at?: string
          data?: string
          empresa_id: string
          frete_id?: string | null
          id?: string
          km?: number
          observacoes?: string
          responsavel?: string
          status?: string
          tipo?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          caminhao_id?: string | null
          created_at?: string
          data?: string
          empresa_id?: string
          frete_id?: string | null
          id?: string
          km?: number
          observacoes?: string
          responsavel?: string
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklists_caminhao_id_fkey"
            columns: ["caminhao_id"]
            isOneToOne: false
            referencedRelation: "caminhoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "fretes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          cnpj: string
          contato: string
          created_at: string
          email: string
          empresa_id: string
          id: string
          nome: string
          telefone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cnpj?: string
          contato?: string
          created_at?: string
          email?: string
          empresa_id: string
          id?: string
          nome: string
          telefone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cnpj?: string
          contato?: string
          created_at?: string
          email?: string
          empresa_id?: string
          id?: string
          nome?: string
          telefone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_membros: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          papel: Database["public"]["Enums"]["papel_empresa"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          papel?: Database["public"]["Enums"]["papel_empresa"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          papel?: Database["public"]["Enums"]["papel_empresa"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_membros_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          cnpj: string
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          cnpj?: string
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Update: {
          cnpj?: string
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      frete_ajudantes: {
        Row: {
          created_at: string
          data_pagamento: string | null
          frete_id: string
          id: string
          nome: string
          percentual: number
          status_pagamento: string
          tipo_pagamento: string
          updated_at: string
          valor: number
        }
        Insert: {
          created_at?: string
          data_pagamento?: string | null
          frete_id: string
          id?: string
          nome?: string
          percentual?: number
          status_pagamento?: string
          tipo_pagamento?: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          data_pagamento?: string | null
          frete_id?: string
          id?: string
          nome?: string
          percentual?: number
          status_pagamento?: string
          tipo_pagamento?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "frete_ajudantes_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "fretes"
            referencedColumns: ["id"]
          },
        ]
      }
      fretes: {
        Row: {
          alimentacao: number
          caminhao_id: string | null
          cliente_id: string | null
          combustivel: number
          created_at: string
          data: string
          destino: string
          distancia: number
          empresa_id: string
          id: string
          motorista: string
          motorista_data_pagamento: string | null
          motorista_percentual: number
          motorista_status_pagamento: string
          motorista_tipo_pagamento: string
          motorista_valor: number
          origem: string
          outros: number
          pedagio: number
          peso: number
          status: string
          tipo_carga: string
          updated_at: string
          user_id: string
          valor: number
        }
        Insert: {
          alimentacao?: number
          caminhao_id?: string | null
          cliente_id?: string | null
          combustivel?: number
          created_at?: string
          data?: string
          destino?: string
          distancia?: number
          empresa_id: string
          id?: string
          motorista?: string
          motorista_data_pagamento?: string | null
          motorista_percentual?: number
          motorista_status_pagamento?: string
          motorista_tipo_pagamento?: string
          motorista_valor?: number
          origem?: string
          outros?: number
          pedagio?: number
          peso?: number
          status?: string
          tipo_carga?: string
          updated_at?: string
          user_id: string
          valor?: number
        }
        Update: {
          alimentacao?: number
          caminhao_id?: string | null
          cliente_id?: string | null
          combustivel?: number
          created_at?: string
          data?: string
          destino?: string
          distancia?: number
          empresa_id?: string
          id?: string
          motorista?: string
          motorista_data_pagamento?: string | null
          motorista_percentual?: number
          motorista_status_pagamento?: string
          motorista_tipo_pagamento?: string
          motorista_valor?: number
          origem?: string
          outros?: number
          pedagio?: number
          peso?: number
          status?: string
          tipo_carga?: string
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "fretes_caminhao_id_fkey"
            columns: ["caminhao_id"]
            isOneToOne: false
            referencedRelation: "caminhoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fretes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fretes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      manutencoes: {
        Row: {
          caminhao_id: string | null
          created_at: string
          custo: number
          empresa_id: string
          id: string
          tipo: string
          updated_at: string
          user_id: string
          vencimento_data: string | null
          vencimento_km: number | null
        }
        Insert: {
          caminhao_id?: string | null
          created_at?: string
          custo?: number
          empresa_id: string
          id?: string
          tipo: string
          updated_at?: string
          user_id: string
          vencimento_data?: string | null
          vencimento_km?: number | null
        }
        Update: {
          caminhao_id?: string | null
          created_at?: string
          custo?: number
          empresa_id?: string
          id?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          vencimento_data?: string | null
          vencimento_km?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "manutencoes_caminhao_id_fkey"
            columns: ["caminhao_id"]
            isOneToOne: false
            referencedRelation: "caminhoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      garantir_empresa: { Args: never; Returns: string }
    }
    Enums: {
      papel_empresa: "dono" | "admin" | "membro"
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
      papel_empresa: ["dono", "admin", "membro"],
    },
  },
} as const
