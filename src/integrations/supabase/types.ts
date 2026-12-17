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
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: NonNullable<Json>
          new_value: Json | null
          previous_value: Json | null
          reason: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          full_name: string
          id: string
          invited_by: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          full_name: string
          id?: string
          invited_by: string
          role: Database["public"]["Enums"]["app_role"]
          status?: string
          token: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string
          id?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          token?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          sender_id: string
          sent_count: number
          target_filter: NonNullable<Json>
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          sender_id: string
          sent_count?: number
          target_filter?: NonNullable<Json>
          title: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          sender_id?: string
          sent_count?: number
          target_filter?: NonNullable<Json>
          title?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          diff: Json | null
          entity: string
          entity_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          diff?: Json | null
          entity: string
          entity_id: string
          id?: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          diff?: Json | null
          entity?: string
          entity_id?: string
          id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          default_limit: number | null
          icon: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_limit?: number | null
          icon?: string | null
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          default_limit?: number | null
          icon?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      certificates: {
        Row: {
          code: string
          completion_percentage: number | null
          created_at: string | null
          hours: number
          id: string
          issued_at: string
          kind: string
          module_id: string | null
          module_name_snapshot: string | null
          revocation_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          score: number
          status: string
          study_time_seconds: number | null
          user_id: string
          user_name_snapshot: string | null
          user_photo_snapshot: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          completion_percentage?: number | null
          created_at?: string | null
          hours?: number
          id?: string
          issued_at?: string
          kind?: string
          module_id?: string | null
          module_name_snapshot?: string | null
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          score?: number
          status?: string
          study_time_seconds?: number | null
          user_id: string
          user_name_snapshot?: string | null
          user_photo_snapshot?: string | null
        }
        Update: {
          code?: string
          completion_percentage?: number | null
          created_at?: string | null
          hours?: number
          id?: string
          issued_at?: string
          kind?: string
          module_id?: string | null
          module_name_snapshot?: string | null
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          score?: number
          status?: string
          study_time_seconds?: number | null
          user_id?: string
          user_name_snapshot?: string | null
          user_photo_snapshot?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificates_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      content_history: {
        Row: {
          change_type: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          snapshot: NonNullable<Json>
          summary: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          change_type: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          snapshot: NonNullable<Json>
          summary?: string | null
          user_id: string
        }
        Update: {
          change_type?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          snapshot?: NonNullable<Json>
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      content_references: {
        Row: {
          created_at: string
          entity: string
          entity_id: string
          id: string
          last_reviewed_at: string | null
          organization: string | null
          reviewed_by: string | null
          source: string | null
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          url: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity: string
          entity_id: string
          id?: string
          last_reviewed_at?: string | null
          organization?: string | null
          reviewed_by?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          url?: string | null
          year?: number | null
        }
        Update: {
          created_at?: string
          entity?: string
          entity_id?: string
          id?: string
          last_reviewed_at?: string | null
          organization?: string | null
          reviewed_by?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          url?: string | null
          year?: number | null
        }
        Relationships: []
      }
      content_reviews: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          entity: string
          entity_id: string
          entity_title: string | null
          id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          entity: string
          entity_id: string
          entity_title?: string | null
          id?: string
          notes?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          entity?: string
          entity_id?: string
          entity_title?: string | null
          id?: string
          notes?: string | null
        }
        Relationships: []
      }
      content_views: {
        Row: {
          created_at: string
          entity: string
          entity_id: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity: string
          entity_id: string
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          entity?: string
          entity_id?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      emergency_services: {
        Row: {
          address: string
          created_at: string | null
          id: string
          latitude: number
          longitude: number
          name: string
          phone: string | null
          reference_city: string | null
          status: string | null
          type: string
          updated_at: string | null
          verified: boolean | null
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string | null
          id?: string
          latitude: number
          longitude: number
          name: string
          phone?: string | null
          reference_city?: string | null
          status?: string | null
          type: string
          updated_at?: string | null
          verified?: boolean | null
        }
        Update: {
          address?: string
          created_at?: string | null
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          phone?: string | null
          reference_city?: string | null
          status?: string | null
          type?: string
          updated_at?: string | null
          verified?: boolean | null
        }
        Relationships: []
      }
      expense_comments: {
        Row: {
          body: string
          created_at: string
          expense_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          expense_id: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          expense_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_comments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_reports: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          description: string | null
          end_date: string | null
          id: string
          start_date: string | null
          status: Database["public"]["Enums"]["report_status"]
          submitted_at: string | null
          title: string
          type: Database["public"]["Enums"]["report_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          submitted_at?: string | null
          title: string
          type?: Database["public"]["Enums"]["report_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          submitted_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["report_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          currency: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          expense_date: string
          id: string
          merchant: string | null
          notes: string | null
          ocr_raw: Json | null
          policy_flags: NonNullable<Json>
          receipt_path: string | null
          reimbursed_at: string | null
          report_id: string | null
          status: Database["public"]["Enums"]["expense_status"]
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          expense_date?: string
          id?: string
          merchant?: string | null
          notes?: string | null
          ocr_raw?: Json | null
          policy_flags?: NonNullable<Json>
          receipt_path?: string | null
          reimbursed_at?: string | null
          report_id?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          expense_date?: string
          id?: string
          merchant?: string | null
          notes?: string | null
          ocr_raw?: Json | null
          policy_flags?: NonNullable<Json>
          receipt_path?: string | null
          reimbursed_at?: string | null
          report_id?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "expense_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_activities: {
        Row: {
          context: string | null
          correct_index: number
          created_at: string
          explanation: string | null
          id: string
          lesson_id: string
          options: NonNullable<Json>
          order_index: number
          prompt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          correct_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          lesson_id: string
          options?: NonNullable<Json>
          order_index?: number
          prompt: string
          updated_at?: string
        }
        Update: {
          context?: string | null
          correct_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          lesson_id?: string
          options?: NonNullable<Json>
          order_index?: number
          prompt?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_activities_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_illustrations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          lesson_id: string
          order_index: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          lesson_id: string
          order_index?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          lesson_id?: string
          order_index?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_illustrations_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          last_seen_at: string
          lesson_id: string
          module_id: string
          reached_end: boolean
          seconds_spent: number
          updated_at: string
          user_id: string
          video_position_seconds: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          lesson_id: string
          module_id: string
          reached_end?: boolean
          seconds_spent?: number
          updated_at?: string
          user_id: string
          video_position_seconds?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          lesson_id?: string
          module_id?: string
          reached_end?: boolean
          seconds_spent?: number
          updated_at?: string
          user_id?: string
          video_position_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_sections: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_required: boolean | null
          lesson_id: string
          order_index: number | null
          title: string | null
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_required?: boolean | null
          lesson_id: string
          order_index?: number | null
          title?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_required?: boolean | null
          lesson_id?: string
          order_index?: number | null
          title?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_sections_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_situations: {
        Row: {
          created_at: string
          elements: NonNullable<Json>
          explanation: string | null
          id: string
          image_url: string | null
          lesson_id: string
          order_index: number
          scenario: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elements?: NonNullable<Json>
          explanation?: string | null
          id?: string
          image_url?: string | null
          lesson_id: string
          order_index?: number
          scenario: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          elements?: NonNullable<Json>
          explanation?: string | null
          id?: string
          image_url?: string | null
          lesson_id?: string
          order_index?: number
          scenario?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_situations_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_step_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          lesson_id: string
          module_id: string
          pages_read: number
          payload: NonNullable<Json>
          seconds_spent: number
          step: string
          total_pages: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id: string
          module_id: string
          pages_read?: number
          payload?: NonNullable<Json>
          seconds_spent?: number
          step: string
          total_pages?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id?: string
          module_id?: string
          pages_read?: number
          payload?: NonNullable<Json>
          seconds_spent?: number
          step?: string
          total_pages?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_step_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_step_progress_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_subtopics: {
        Row: {
          content_md: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          order_index: number | null
          section_id: string
          slug: string
          status: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content_md?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          order_index?: number | null
          section_id: string
          slug: string
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          content_md?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          order_index?: number | null
          section_id?: string
          slug?: string
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_subtopics_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "lesson_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          availability: string | null
          content_md: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_required: boolean | null
          kind: Database["public"]["Enums"]["lesson_kind"]
          materials: NonNullable<Json>
          module_id: string
          objective: string | null
          objectives: NonNullable<Json>
          order_index: number
          pdf_download_allowed: boolean | null
          pdf_last_page_min_seconds: number | null
          pdf_pages: number | null
          pdf_url: string | null
          required_steps: NonNullable<Json>
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tags: string[] | null
          title: string
          updated_at: string
          video_duration_seconds: number | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          content_md?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_required?: boolean | null
          kind?: Database["public"]["Enums"]["lesson_kind"]
          materials?: NonNullable<Json>
          module_id: string
          objective?: string | null
          objectives?: NonNullable<Json>
          order_index?: number
          pdf_download_allowed?: boolean | null
          pdf_last_page_min_seconds?: number | null
          pdf_pages?: number | null
          pdf_url?: string | null
          required_steps?: NonNullable<Json>
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[] | null
          title: string
          updated_at?: string
          video_duration_seconds?: number | null
          video_url?: string | null
        }
        Update: {
          availability?: string | null
          content_md?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_required?: boolean | null
          kind?: Database["public"]["Enums"]["lesson_kind"]
          materials?: NonNullable<Json>
          module_id?: string
          objective?: string | null
          objectives?: NonNullable<Json>
          order_index?: number
          pdf_download_allowed?: boolean | null
          pdf_last_page_min_seconds?: number | null
          pdf_pages?: number | null
          pdf_url?: string | null
          required_steps?: NonNullable<Json>
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[] | null
          title?: string
          updated_at?: string
          video_duration_seconds?: number | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      module_reviews: {
        Row: {
          algorithm: NonNullable<Json>
          common_mistakes: NonNullable<Json>
          created_at: string
          id: string
          key_concepts: NonNullable<Json>
          key_points: NonNullable<Json>
          module_id: string
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          algorithm?: NonNullable<Json>
          common_mistakes?: NonNullable<Json>
          created_at?: string
          id?: string
          key_concepts?: NonNullable<Json>
          key_points?: NonNullable<Json>
          module_id: string
          summary?: string | null
          updated_at?: string
        }
        Update: {
          algorithm?: NonNullable<Json>
          common_mistakes?: NonNullable<Json>
          created_at?: string
          id?: string
          key_concepts?: NonNullable<Json>
          key_points?: NonNullable<Json>
          module_id?: string
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_reviews_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: true
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          additional_info: string | null
          category: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          estimated_minutes: number
          icon: string | null
          id: string
          intro_text: string | null
          level: string
          objectives: NonNullable<Json>
          order_index: number
          prerequisites: Json | null
          published_at: string | null
          reviewed_by: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          summary: string | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_info?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_minutes?: number
          icon?: string | null
          id?: string
          intro_text?: string | null
          level?: string
          objectives?: NonNullable<Json>
          order_index?: number
          prerequisites?: Json | null
          published_at?: string | null
          reviewed_by?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          additional_info?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_minutes?: number
          icon?: string | null
          id?: string
          intro_text?: string | null
          level?: string
          objectives?: NonNullable<Json>
          order_index?: number
          prerequisites?: Json | null
          published_at?: string | null
          reviewed_by?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["platform_role"]
          user_id?: string
        }
        Relationships: []
      }
      policies: {
        Row: {
          active: boolean
          ai_generated: boolean
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          rule_json: NonNullable<Json>
          severity: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          ai_generated?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          rule_json: NonNullable<Json>
          severity?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          ai_generated?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          rule_json?: NonNullable<Json>
          severity?: string
          updated_at?: string
        }
        Relationships: []
      }
      policy_violations: {
        Row: {
          created_at: string
          expense_id: string
          id: string
          message: string
          policy_id: string | null
          policy_name: string
          severity: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expense_id: string
          id?: string
          message: string
          policy_id?: string | null
          policy_name: string
          severity: string
        }
        Update: {
          created_at?: string
          expense_id?: string
          id?: string
          message?: string
          policy_id?: string | null
          policy_name?: string
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_violations_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_violations_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          ban_reason: string | null
          created_at: string
          current_streak: number | null
          department: string | null
          email: string | null
          full_name: string | null
          id: string
          is_protected: boolean
          last_activity_date: string | null
          level: number | null
          longest_streak: number | null
          manager_id: string | null
          phone: string | null
          phone_country: string | null
          reference_city: string | null
          status: Database["public"]["Enums"]["user_status"]
          suspended_until: string | null
          updated_at: string
          xp: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string
          current_streak?: number | null
          department?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          is_protected?: boolean
          last_activity_date?: string | null
          level?: number | null
          longest_streak?: number | null
          manager_id?: string | null
          phone?: string | null
          phone_country?: string | null
          reference_city?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          suspended_until?: string | null
          updated_at?: string
          xp?: number | null
        }
        Update: {
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string
          current_streak?: number | null
          department?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_protected?: boolean
          last_activity_date?: string | null
          level?: number | null
          longest_streak?: number | null
          manager_id?: string | null
          phone?: string | null
          phone_country?: string | null
          reference_city?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          suspended_until?: string | null
          updated_at?: string
          xp?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          active: boolean
          category: string | null
          context: string | null
          correct_index: number
          created_at: string
          created_by: string | null
          difficulty: string
          explanation: string | null
          id: string
          module_id: string
          options: NonNullable<Json>
          prompt: string
          reference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          context?: string | null
          correct_index?: number
          created_at?: string
          created_by?: string | null
          difficulty?: string
          explanation?: string | null
          id?: string
          module_id: string
          options?: NonNullable<Json>
          prompt: string
          reference?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          context?: string | null
          correct_index?: number
          created_at?: string
          created_by?: string | null
          difficulty?: string
          explanation?: string | null
          id?: string
          module_id?: string
          options?: NonNullable<Json>
          prompt?: string
          reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_reference: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          id: string
          level: Database["public"]["Enums"]["emergency_level"]
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          steps: NonNullable<Json>
          summary: string
          title: string
          updated_at: string
          warnings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database["public"]["Enums"]["emergency_level"]
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          steps?: NonNullable<Json>
          summary: string
          title: string
          updated_at?: string
          warnings?: NonNullable<Json>
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database["public"]["Enums"]["emergency_level"]
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          steps?: NonNullable<Json>
          summary?: string
          title?: string
          updated_at?: string
          warnings?: NonNullable<Json>
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          answers: NonNullable<Json>
          attempt_number: number
          correct_count: number
          created_at: string
          id: string
          module_id: string
          passed: boolean
          score: number
          total_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          attempt_number?: number
          correct_count?: number
          created_at?: string
          id?: string
          module_id: string
          passed?: boolean
          score?: number
          total_count?: number
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          attempt_number?: number
          correct_count?: number
          created_at?: string
          id?: string
          module_id?: string
          passed?: boolean
          score?: number
          total_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      receipt_jobs: {
        Row: {
          consumed: boolean
          created_at: string
          error: string | null
          expense_id: string | null
          finished_at: string | null
          id: string
          receipt_path: string
          result_json: Json | null
          started_at: string | null
          status: Database["public"]["Enums"]["receipt_job_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed?: boolean
          created_at?: string
          error?: string | null
          expense_id?: string | null
          finished_at?: string | null
          id?: string
          receipt_path: string
          result_json?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["receipt_job_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          consumed?: boolean
          created_at?: string
          error?: string | null
          expense_id?: string | null
          finished_at?: string | null
          id?: string
          receipt_path?: string
          result_json?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["receipt_job_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_reports: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          spec_json: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          spec_json: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          spec_json?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      tips: {
        Row: {
          active: boolean
          body: string
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      tester_overrides: {
        Row: {
          achievement_keys: string[]
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          achievement_keys?: string[]
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          achievement_keys?: string[]
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_key: string
          description: string | null
          icon: string | null
          id: string
          title: string
          unlocked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_key: string
          description?: string | null
          icon?: string | null
          id?: string
          title: string
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          achievement_key?: string
          description?: string | null
          icon?: string | null
          id?: string
          title?: string
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          notification_id: string | null
          read: boolean
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          notification_id?: string | null
          read?: boolean
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          notification_id?: string | null
          read?: boolean
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "admin_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      apply_policy_violations: {
        Args: { _expense_id: string; _violations: Json }
        Returns: undefined
      }
      calculate_module_completion_status: {
        Args: { p_module_id: string; p_user_id: string }
        Returns: Json
      }
      check_certificate_eligibility: {
        Args: { p_module_id: string; p_user_id: string }
        Returns: Json
      }
      check_final_certificate_eligibility: {
        Args: { p_user_id: string }
        Returns: Json
      }
      check_lesson_activity: {
        Args: { _activity_id: string; _chosen: number }
        Returns: {
          correct: boolean
          correct_index: number
          explanation: string
        }[]
      }
      complete_lesson: { Args: { p_lesson_id: string }; Returns: Json }
      complete_lesson_step: {
        Args: { p_lesson_id: string; p_step: string }
        Returns: Json
      }
      complete_module_review: { Args: { p_module_id: string }; Returns: Json }
      duplicate_module: {
        Args: { _module_id: string; _new_title: string; _user_id: string }
        Returns: string
      }
      generate_unique_certificate_code: {
        Args: { p_kind: string; p_module_slug?: string }
        Returns: string
      }
      get_app_setting: { Args: { _key: string }; Returns: string }
      get_invite_by_token: {
        Args: { _token: string }
        Returns: {
          email: string
          expires_at: string
          full_name: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
        }[]
      }
      get_lesson_activities: {
        Args: { _lesson_id: string }
        Returns: {
          context: string
          id: string
          lesson_id: string
          options: Json
          order_index: number
          prompt: string
        }[]
      }
      get_module_questions: {
        Args: { _module_id: string }
        Returns: {
          category: string
          context: string
          difficulty: string
          id: string
          module_id: string
          options: Json
          prompt: string
        }[]
      }
      get_my_final_certificate_eligibility: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_modules_certificate_eligibility: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      grant_all_certificates_to_user: {
        Args: { p_email?: string }
        Returns: Json
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_platform_role: {
        Args: {
          _roles: Database["public"]["Enums"]["platform_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_content_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_publisher: { Args: Record<PropertyKey, never>; Returns: boolean }
      issue_final_certificate: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      issue_module_certificate: { Args: { p_module_id: string }; Returns: Json }
      manages: { Args: { _target: string }; Returns: boolean }
      record_audit: {
        Args: {
          _action: string
          _diff?: Json
          _entity: string
          _entity_id: string
        }
        Returns: undefined
      }
      revoke_certificate: {
        Args: { p_certificate_id: string; p_reason: string }
        Returns: Json
      }
      set_app_setting: {
        Args: { _key: string; _value: string }
        Returns: undefined
      }
      start_lesson: { Args: { p_lesson_id: string }; Returns: undefined }
      submit_quiz_attempt: {
        Args: { _answers: Json; _module_id: string }
        Returns: {
          answers: NonNullable<Json>
          attempt_number: number
          correct_count: number
          created_at: string
          id: string
          module_id: string
          passed: boolean
          score: number
          total_count: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "quiz_attempts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tester_reset: { Args: Record<PropertyKey, never>; Returns: undefined }
      tester_set_demo_certificates: {
        Args: { p_include_final: boolean; p_module_ids: string[] }
        Returns: Json
      }
      validate_certificate_code: { Args: { p_code: string }; Returns: Json }
    }
    Enums: {
      app_role:
        | "employee"
        | "manager"
        | "finance"
        | "admin"
        | "contractor"
        | "student"
        | "editor"
        | "moderator"
        | "super_admin"
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "rejected"
      emergency_level: "critical" | "emergency" | "attention" | "basic"
      expense_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "reimbursed"
      lesson_kind: "text" | "video" | "pdf"
      platform_role:
        | "student"
        | "editor"
        | "moderator"
        | "super_admin"
        | "tester"
      receipt_job_status: "queued" | "processing" | "done" | "failed"
      report_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "reimbursed"
      report_type: "trip" | "project" | "general"
      user_status: "active" | "inactive" | "suspended" | "banned"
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
      app_role: [
        "employee",
        "manager",
        "finance",
        "admin",
        "contractor",
        "student",
        "editor",
        "moderator",
        "super_admin",
      ],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "rejected",
      ],
      emergency_level: ["critical", "emergency", "attention", "basic"],
      expense_status: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "reimbursed",
      ],
      lesson_kind: ["text", "video", "pdf"],
      platform_role: ["student", "editor", "moderator", "super_admin", "tester"],
      receipt_job_status: ["queued", "processing", "done", "failed"],
      report_status: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "reimbursed",
      ],
      report_type: ["trip", "project", "general"],
      user_status: ["active", "inactive", "suspended", "banned"],
    },
  },
} as const
