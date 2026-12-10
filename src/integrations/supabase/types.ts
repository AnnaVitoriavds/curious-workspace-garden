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
      account_details: {
        Row: {
          city: string
          company_name: string
          created_at: string
          experience_level: string | null
          hirer_type: string | null
          phone: string
          state: string
          terms_accepted_at: string | null
          updated_at: string
          user_id: string
          work_mode: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string
          company_name?: string
          created_at?: string
          experience_level?: string | null
          hirer_type?: string | null
          phone?: string
          state?: string
          terms_accepted_at?: string | null
          updated_at?: string
          user_id: string
          work_mode?: string | null
        }
        Update: {
          city?: string
          company_name?: string
          created_at?: string
          experience_level?: string | null
          hirer_type?: string | null
          phone?: string
          state?: string
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string
          work_mode?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_status: {
        Row: {
          reason: string
          status: string
          updated_at: string
          updated_by: string | null
          user_id: string
          verification: string
        }
        ComputedFields: never
        Insert: {
          reason?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          verification?: string
        }
        Update: {
          reason?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          verification?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_status_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_user: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user?: string | null
        }
        Relationships: []
      }
      admin_staff: {
        Row: {
          created_at: string
          created_by: string | null
          job_title: string
          staff_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          job_title?: string
          staff_role: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          job_title?: string
          staff_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          tool: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title: string
          tool: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          tool?: string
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
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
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
      ai_usage_logs: {
        Row: {
          created_at: string
          estimated_credits: number | null
          id: string
          input_tokens: number | null
          output_tokens: number | null
          status: string
          tool: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estimated_credits?: number | null
          id?: string
          input_tokens?: number | null
          output_tokens?: number | null
          status?: string
          tool: string
          user_id: string
        }
        Update: {
          created_at?: string
          estimated_credits?: number | null
          id?: string
          input_tokens?: number | null
          output_tokens?: number | null
          status?: string
          tool?: string
          user_id?: string
        }
        Relationships: []
      }
      connection_actions: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          mode: string
          opportunity_id: string | null
          scope: string
          target_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          mode: string
          opportunity_id?: string | null
          scope: string
          target_id: string
          updated_at?: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          mode?: string
          opportunity_id?: string | null
          scope?: string
          target_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connection_actions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      connection_messages: {
        Row: {
          client_key: string
          content: string
          created_at: string
          id: string
          match_id: string
          sender_id: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          client_key: string
          content: string
          created_at?: string
          id?: string
          match_id: string
          sender_id: string
          seq?: never
        }
        Update: {
          client_key?: string
          content?: string
          created_at?: string
          id?: string
          match_id?: string
          sender_id?: string
          seq?: never
        }
        Relationships: [
          {
            foreignKeyName: "connection_messages_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "professional_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      connection_notifications: {
        Row: {
          action_id: string | null
          actor_id: string
          created_at: string
          id: string
          kind: string
          match_id: string | null
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_id?: string | null
          actor_id: string
          created_at?: string
          id?: string
          kind: string
          match_id?: string | null
          read_at?: string | null
          user_id: string
        }
        Update: {
          action_id?: string | null
          actor_id?: string
          created_at?: string
          id?: string
          kind?: string
          match_id?: string | null
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connection_notifications_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "connection_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connection_notifications_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "professional_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_payments: {
        Row: {
          amount: number
          attempt: number
          contract_id: string
          created_at: string
          currency: string
          hirer_id: string
          id: string
          mp_payment_id: string | null
          mp_preference_id: string | null
          paid_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempt?: number
          contract_id: string
          created_at?: string
          currency?: string
          hirer_id: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          paid_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          attempt?: number
          contract_id?: string
          created_at?: string
          currency?: string
          hirer_id?: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          paid_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_payments_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          deliverables: string
          delivery_days: number
          fee_amount: number
          fee_rate: number
          hirer_accepted_at: string | null
          hirer_id: string
          hirer_total: number
          id: string
          opportunity_id: string
          proposal_id: string
          provider_accepted_at: string | null
          provider_id: string
          scope: string
          service_amount: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          deliverables: string
          delivery_days: number
          fee_amount: number
          fee_rate: number
          hirer_accepted_at?: string | null
          hirer_id: string
          hirer_total: number
          id?: string
          opportunity_id: string
          proposal_id: string
          provider_accepted_at?: string | null
          provider_id: string
          scope: string
          service_amount: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          deliverables?: string
          delivery_days?: number
          fee_amount?: number
          fee_rate?: number
          hirer_accepted_at?: string | null
          hirer_id?: string
          hirer_total?: number
          id?: string
          opportunity_id?: string
          proposal_id?: string
          provider_accepted_at?: string | null
          provider_id?: string
          scope?: string
          service_amount?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: true
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_brackets: {
        Row: {
          position: number
          rate: number
          up_to: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          position: number
          rate: number
          up_to?: number | null
          updated_at?: string
        }
        Update: {
          position?: number
          rate?: number
          up_to?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      job_fee_payments: {
        Row: {
          amount: number
          attempt: number
          created_at: string
          currency: string
          fee_rate: number
          hired_name: string
          hirer_id: string
          id: string
          mp_payment_id: string | null
          mp_preference_id: string | null
          opportunity_id: string
          paid_at: string | null
          salary: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempt?: number
          created_at?: string
          currency?: string
          fee_rate: number
          hired_name: string
          hirer_id: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          opportunity_id: string
          paid_at?: string | null
          salary: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          attempt?: number
          created_at?: string
          currency?: string
          fee_rate?: number
          hired_name?: string
          hirer_id?: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          opportunity_id?: string
          paid_at?: string | null
          salary?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_fee_payments_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      match_members: {
        Row: {
          archived: boolean
          id: string
          last_read_seq: number
          match_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          id?: string
          last_read_seq?: number
          match_id: string
          user_id: string
        }
        Update: {
          archived?: boolean
          id?: string
          last_read_seq?: number
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_members_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "professional_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_settings: {
        Row: {
          id: boolean
          super_daily_limit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          super_daily_limit?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          super_daily_limit?: number
          updated_at?: string
        }
        Relationships: []
      }
      moderation_incidents: {
        Row: {
          appeal: string
          client_key: string | null
          content: string
          created_at: string
          decision_note: string
          id: string
          match_id: string | null
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
          warning_level: string
        }
        ComputedFields: never
        Insert: {
          appeal?: string
          client_key?: string | null
          content: string
          created_at?: string
          decision_note?: string
          id?: string
          match_id?: string | null
          reason: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
          warning_level: string
        }
        Update: {
          appeal?: string
          client_key?: string | null
          content?: string
          created_at?: string
          decision_note?: string
          id?: string
          match_id?: string | null
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
          warning_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_incidents_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "professional_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          budget: number
          budget_max: number | null
          budget_min: number | null
          budget_mode: string | null
          category: string
          created_at: string
          description: string
          details: NonNullable<Json>
          id: string
          job_benefits: string | null
          job_contract_type: string | null
          job_fee_amount: number | null
          job_fee_rate: number | null
          job_hours: string | null
          job_requirements: string | null
          job_salary: number | null
          location: string
          owner_id: string
          service_category: string | null
          skills: string[]
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          budget?: number
          budget_max?: number | null
          budget_min?: number | null
          budget_mode?: string | null
          category: string
          created_at?: string
          description: string
          details?: NonNullable<Json>
          id?: string
          job_benefits?: string | null
          job_contract_type?: string | null
          job_fee_amount?: number | null
          job_fee_rate?: number | null
          job_hours?: string | null
          job_requirements?: string | null
          job_salary?: number | null
          location?: string
          owner_id: string
          service_category?: string | null
          skills?: string[]
          status?: string
          title: string
        }
        Update: {
          budget?: number
          budget_max?: number | null
          budget_min?: number | null
          budget_mode?: string | null
          category?: string
          created_at?: string
          description?: string
          details?: NonNullable<Json>
          id?: string
          job_benefits?: string | null
          job_contract_type?: string | null
          job_fee_amount?: number | null
          job_fee_rate?: number | null
          job_hours?: string | null
          job_requirements?: string | null
          job_salary?: number | null
          location?: string
          owner_id?: string
          service_category?: string | null
          skills?: string[]
          status?: string
          title?: string
        }
        Relationships: []
      }
      portfolio_items: {
        Row: {
          created_at: string
          description: string
          id: string
          image_path: string | null
          institution: string
          kind: string
          title: string
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          institution?: string
          kind: string
          title: string
          user_id: string
          year?: number | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          institution?: string
          kind?: string
          title?: string
          user_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_simulations: {
        Row: {
          created_at: string
          id: string
          inputs: NonNullable<Json>
          result: NonNullable<Json>
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inputs: NonNullable<Json>
          result: NonNullable<Json>
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          inputs?: NonNullable<Json>
          result?: NonNullable<Json>
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      professional_interests: {
        Row: {
          action: string
          created_at: string
          id: string
          mode: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          mode: string
          target_id: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          mode?: string
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_interests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_matches: {
        Row: {
          closed_at: string | null
          created_at: string
          id: string
          mode: string
          opportunity_id: string | null
          scope: string
          status: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          id?: string
          mode: string
          opportunity_id?: string | null
          scope: string
          status?: string
          user_a: string
          user_b: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          id?: string
          mode?: string
          opportunity_id?: string | null
          scope?: string
          status?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_matches_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          available: boolean
          avatar_path: string | null
          bio: string
          cover_path: string | null
          created_at: string
          hourly_rate: number
          id: string
          is_public: boolean
          location: string
          name: string
          service_intent: string | null
          skills: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          avatar_path?: string | null
          bio?: string
          cover_path?: string | null
          created_at?: string
          hourly_rate?: number
          id: string
          is_public?: boolean
          location?: string
          name?: string
          service_intent?: string | null
          skills?: string[]
          title?: string
        }
        Update: {
          available?: boolean
          avatar_path?: string | null
          bio?: string
          cover_path?: string | null
          created_at?: string
          hourly_rate?: number
          id?: string
          is_public?: boolean
          location?: string
          name?: string
          service_intent?: string | null
          skills?: string[]
          title?: string
        }
        Relationships: []
      }
      proposals: {
        Row: {
          amount: number
          created_at: string
          deliverables: string
          delivery_days: number
          hirer_id: string
          id: string
          message: string
          opportunity_id: string
          provider_id: string
          scope: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          deliverables: string
          delivery_days: number
          hirer_id: string
          id?: string
          message?: string
          opportunity_id: string
          provider_id: string
          scope: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          deliverables?: string
          delivery_days?: number
          hirer_id?: string
          id?: string
          message?: string
          opportunity_id?: string
          provider_id?: string
          scope?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      super_match_usage: {
        Row: {
          action_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          action_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "super_match_usage_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: true
            referencedRelation: "connection_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          audience: string
          document_id: string
          id: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          audience: string
          document_id: string
          id?: string
          user_id: string
          version: number
        }
        Update: {
          accepted_at?: string
          audience?: string
          document_id?: string
          id?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "terms_acceptances_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "terms_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_documents: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string | null
          id: string
          published_at: string | null
          requires_reacceptance: boolean
          status: string
          summary: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          requires_reacceptance?: boolean
          status?: string
          summary?: string
          title: string
          updated_at?: string
          version: number
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          requires_reacceptance?: boolean
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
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
      accept_terms: { Args: { _document_id: string }; Returns: string }
      admin_audit_log: {
        Args: { _limit?: number }
        Returns: {
          action: string
          actor_name: string
          created_at: string
          details: Json
          id: string
          target_name: string
        }[]
      }
      admin_finance_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          contract_id: string
          contract_title: string
          created_at: string
          hirer_name: string
          kind: string
          mp_payment_id: string
          paid_at: string
          payment_id: string
          status: string
        }[]
      }
      admin_list_incidents: {
        Args: { _status?: string }
        Returns: {
          appeal: string
          content: string
          created_at: string
          decision_note: string
          id: string
          mode: string
          reason: string
          status: string
          user_id: string
          user_incidents: number
          user_name: string
          warning_level: string
        }[]
      }
      admin_list_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          job_title: string
          name: string
          staff_role: string
          user_id: string
        }[]
      }
      admin_list_terms: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          body: string
          created_at: string
          created_by: string | null
          id: string
          published_at: string | null
          requires_reacceptance: boolean
          status: string
          summary: string
          title: string
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "terms_documents"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_users: {
        Args: {
          _intent?: string
          _limit?: number
          _offset?: number
          _search?: string
          _status?: string
        }
        Returns: {
          created_at: string
          email: string
          id: string
          is_public: boolean
          last_sign_in_at: string
          location: string
          name: string
          service_intent: string
          staff_role: string
          status: string
          title: string
          total: number
          verification: string
        }[]
      }
      admin_log_access: { Args: Record<PropertyKey, never>; Returns: undefined }
      admin_log_password_reset: { Args: { _user: string }; Returns: undefined }
      admin_overview: { Args: { _days?: number }; Returns: Json }
      admin_publish_terms: { Args: { _id: string }; Returns: undefined }
      admin_review_incident: {
        Args: { _decision: string; _incident: string; _note?: string }
        Returns: undefined
      }
      admin_save_terms: {
        Args: {
          _audience: string
          _body: string
          _id: string
          _requires_reacceptance: boolean
          _summary: string
          _title: string
        }
        Returns: string
      }
      admin_set_account_status: {
        Args: { _reason?: string; _status: string; _user: string }
        Returns: undefined
      }
      admin_set_fee_brackets: { Args: { _brackets: Json }; Returns: undefined }
      admin_set_staff_role: {
        Args: { _role: string; _title?: string; _user: string }
        Returns: undefined
      }
      admin_set_verification: {
        Args: { _user: string; _verified: boolean }
        Returns: undefined
      }
      appeal_moderation_incident: {
        Args: { _incident: string; _text: string }
        Returns: undefined
      }
      can_see_avatar: { Args: { _path: string }; Returns: boolean }
      close_connection: { Args: { _match: string }; Returns: undefined }
      connect_professional: {
        Args: {
          _action: string
          _mode: string
          _opportunity?: string
          _target: string
        }
        Returns: Json
      }
      create_contract: { Args: { _proposal: string }; Returns: string }
      detect_external_contact: { Args: { _content: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hirer_fee_rate: { Args: { _amount: number }; Returns: number }
      job_fee_rate: { Args: { _salary: number }; Returns: number }
      pending_terms: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          body: string
          id: string
          previously_accepted: number
          published_at: string
          summary: string
          title: string
          version: number
        }[]
      }
      require_staff: { Args: { _allowed: string[] }; Returns: string }
      reserve_ai_request: { Args: { _tool: string }; Returns: string }
      respond_contract: {
        Args: { _action: string; _contract: string }
        Returns: string
      }
      respond_proposal: {
        Args: { _action: string; _proposal: string }
        Returns: string
      }
      send_connection_message: {
        Args: { _client_key: string; _content: string; _match: string }
        Returns: string
      }
      send_protected_message: {
        Args: { _client_key: string; _content: string; _match: string }
        Returns: Json
      }
      set_connection_state: {
        Args: { _archived?: boolean; _match: string; _read_seq?: number }
        Returns: undefined
      }
      submit_proposal: {
        Args: {
          _amount: number
          _days: number
          _deliverables: string
          _message?: string
          _opportunity: string
          _scope: string
        }
        Returns: string
      }
      undo_connection_pass: { Args: { _action_id: string }; Returns: undefined }
      update_match_settings: { Args: { _limit: number }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
