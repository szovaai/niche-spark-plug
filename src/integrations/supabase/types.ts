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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      agent_business_access: {
        Row: {
          access_level: string
          created_at: string
          credit_limit: number
          expires_at: string | null
          project_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_level?: string
          created_at?: string
          credit_limit?: number
          expires_at?: string | null
          project_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_level?: string
          created_at?: string
          credit_limit?: number
          expires_at?: string | null
          project_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_business_access_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          function_name: string
          hit_count: number
          id: string
          input_hash: string
          model_used: string
          response: NonNullable<Json>
          user_tier: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at?: string
          function_name: string
          hit_count?: number
          id?: string
          input_hash: string
          model_used: string
          response: NonNullable<Json>
          user_tier?: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          function_name?: string
          hit_count?: number
          id?: string
          input_hash?: string
          model_used?: string
          response?: NonNullable<Json>
          user_tier?: string
        }
        Relationships: []
      }
      approval_requests: {
        Row: {
          category: string
          created_at: string
          decided_at: string | null
          decision_note: string | null
          id: string
          link_path: string | null
          payload: NonNullable<Json>
          project_id: string | null
          requested_by: string
          status: string
          summary: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          id?: string
          link_path?: string | null
          payload?: NonNullable<Json>
          project_id?: string | null
          requested_by?: string
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          id?: string
          link_path?: string | null
          payload?: NonNullable<Json>
          project_id?: string | null
          requested_by?: string
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_credit_holds: {
        Row: {
          actual_credits: number
          amount: number
          contract_version: string
          created_at: string
          evidence: NonNullable<Json>
          expires_at: string
          id: string
          input_version: string
          job_id: string
          pricing_version: string
          project_id: string
          provider_started_at: string | null
          run_id: string | null
          settled_at: string | null
          status: string
          tool: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_credits?: number
          amount: number
          contract_version: string
          created_at?: string
          evidence?: NonNullable<Json>
          expires_at?: string
          id?: string
          input_version: string
          job_id: string
          pricing_version: string
          project_id: string
          provider_started_at?: string | null
          run_id?: string | null
          settled_at?: string | null
          status?: string
          tool: string
          user_id: string
        }
        Update: {
          actual_credits?: number
          amount?: number
          contract_version?: string
          created_at?: string
          evidence?: NonNullable<Json>
          expires_at?: string
          id?: string
          input_version?: string
          job_id?: string
          pricing_version?: string
          project_id?: string
          provider_started_at?: string | null
          run_id?: string | null
          settled_at?: string | null
          status?: string
          tool?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_credit_holds_tool_pricing_version_fkey"
            columns: ["tool", "pricing_version"]
            isOneToOne: false
            referencedRelation: "execution_tool_prices"
            referencedColumns: ["tool", "version"]
          },
          {
            foreignKeyName: "assignment_credit_holds_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string | null
          id: string
          project_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          project_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      business_blueprints: {
        Row: {
          bonuses: Json | null
          brand_colors: Json | null
          brand_voice: string | null
          business_name: string | null
          created_at: string
          customer_problem: string | null
          desired_outcome: string | null
          downsell: string | null
          funnel_platform: string | null
          id: string
          launch_date: string | null
          niche: string | null
          offer_summary: string | null
          order_bump: string | null
          payment_provider: string | null
          price: number | null
          product_concept: string | null
          product_promise: string | null
          project_id: string
          revenue_goal: number | null
          sales_profile: NonNullable<Json>
          status: string
          target_audience: string | null
          traffic_source: string | null
          updated_at: string
          upsell: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonuses?: Json | null
          brand_colors?: Json | null
          brand_voice?: string | null
          business_name?: string | null
          created_at?: string
          customer_problem?: string | null
          desired_outcome?: string | null
          downsell?: string | null
          funnel_platform?: string | null
          id?: string
          launch_date?: string | null
          niche?: string | null
          offer_summary?: string | null
          order_bump?: string | null
          payment_provider?: string | null
          price?: number | null
          product_concept?: string | null
          product_promise?: string | null
          project_id: string
          revenue_goal?: number | null
          sales_profile?: NonNullable<Json>
          status?: string
          target_audience?: string | null
          traffic_source?: string | null
          updated_at?: string
          upsell?: string | null
          user_id: string
        }
        Update: {
          bonuses?: Json | null
          brand_colors?: Json | null
          brand_voice?: string | null
          business_name?: string | null
          created_at?: string
          customer_problem?: string | null
          desired_outcome?: string | null
          downsell?: string | null
          funnel_platform?: string | null
          id?: string
          launch_date?: string | null
          niche?: string | null
          offer_summary?: string | null
          order_bump?: string | null
          payment_provider?: string | null
          price?: number | null
          product_concept?: string | null
          product_promise?: string | null
          project_id?: string
          revenue_goal?: number | null
          sales_profile?: NonNullable<Json>
          status?: string
          target_audience?: string | null
          traffic_source?: string | null
          updated_at?: string
          upsell?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_blueprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      business_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          project_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          project_id: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      business_members: {
        Row: {
          created_at: string
          id: string
          project_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_projects: {
        Row: {
          created_at: string
          current_mission_id: string | null
          current_stage: string
          id: string
          last_action_at: string | null
          next_action: Json | null
          overall_progress_pct: number
          progress_pct: number
          project_name: string
          readiness_pct: number
          selected_concept_id: string | null
          selected_niche_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_mission_id?: string | null
          current_stage?: string
          id?: string
          last_action_at?: string | null
          next_action?: Json | null
          overall_progress_pct?: number
          progress_pct?: number
          project_name: string
          readiness_pct?: number
          selected_concept_id?: string | null
          selected_niche_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_mission_id?: string | null
          current_stage?: string
          id?: string
          last_action_at?: string | null
          next_action?: Json | null
          overall_progress_pct?: number
          progress_pct?: number
          project_name?: string
          readiness_pct?: number
          selected_concept_id?: string | null
          selected_niche_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      community_wins: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_public: boolean
          niche_name: string | null
          platform: string | null
          product_name: string
          user_id: string
          win_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          is_public?: boolean
          niche_name?: string | null
          platform?: string | null
          product_name: string
          user_id: string
          win_type?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_public?: boolean
          niche_name?: string | null
          platform?: string | null
          product_name?: string
          user_id?: string
          win_type?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          balance_after: number
          created_at: string
          delta: number
          grant_key: string | null
          id: string
          project_id: string | null
          reason: string
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          created_at?: string
          delta: number
          grant_key?: string | null
          id?: string
          project_id?: string | null
          reason: string
          task_id?: string | null
          user_id: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          delta?: number
          grant_key?: string | null
          id?: string
          project_id?: string | null
          reason?: string
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_ledger_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_reservations: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          id: string
          status: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          expires_at?: string
          id?: string
          status?: string
          task_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          status?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_reservations_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "nova_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_inspiration: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean | null
          niche_link: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          niche_link?: string | null
          title: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          niche_link?: string | null
          title?: string
        }
        Relationships: []
      }
      delivery_orders: {
        Row: {
          access_expires_at: string | null
          amount: number
          created_at: string
          currency: string
          customer_email: string
          id: string
          owner_id: string
          package_id: string
          provider: string | null
          provider_order_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          amount?: number
          created_at?: string
          currency?: string
          customer_email: string
          id?: string
          owner_id: string
          package_id: string
          provider?: string | null
          provider_order_id?: string | null
          status?: string
        }
        Update: {
          access_expires_at?: string | null
          amount?: number
          created_at?: string
          currency?: string
          customer_email?: string
          id?: string
          owner_id?: string
          package_id?: string
          provider?: string | null
          provider_order_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "delivery_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_packages: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          owner_id: string
          project_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          owner_id: string
          project_id: string
          title: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          owner_id?: string
          project_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_packages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          body_html: string | null
          body_text: string | null
          campaign_type: string
          created_at: string
          cta: string | null
          email_number: number
          id: string
          preview_text: string | null
          project_id: string | null
          repurposed_content: Json | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string | null
          body_text?: string | null
          campaign_type: string
          created_at?: string
          cta?: string | null
          email_number: number
          id?: string
          preview_text?: string | null
          project_id?: string | null
          repurposed_content?: Json | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body_html?: string | null
          body_text?: string | null
          campaign_type?: string
          created_at?: string
          cta?: string | null
          email_number?: number
          id?: string
          preview_text?: string | null
          project_id?: string | null
          repurposed_content?: Json | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      empire_projects: {
        Row: {
          created_at: string
          current_step: number
          id: string
          name: string
          status: string
          step1_final_niche: string | null
          step1_niche_analysis: Json | null
          step1_niches_input: Json | null
          step2_brand_options: Json | null
          step2_logo_prompts: Json | null
          step2_selected_brand: string | null
          step2_social_bios: Json | null
          step2_warming_checklist: Json | null
          step3_manual_text: string | null
          step3_price_range: string | null
          step3_product_brief: Json | null
          step3_selected_product: string | null
          step3_sheet_schema: Json | null
          step4_delivery_instructions: string | null
          step4_domain_ideas: Json | null
          step4_listing_copy: Json | null
          step4_visual_prompts: Json | null
          step5_content_calendar: Json | null
          step5_content_patterns: Json | null
          step5_scripts: Json | null
          step5_viral_ideas: Json | null
          step6_ad_angles: Json | null
          step6_engagement_checklist: Json | null
          step6_schedule_plan: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_step?: number
          id?: string
          name?: string
          status?: string
          step1_final_niche?: string | null
          step1_niche_analysis?: Json | null
          step1_niches_input?: Json | null
          step2_brand_options?: Json | null
          step2_logo_prompts?: Json | null
          step2_selected_brand?: string | null
          step2_social_bios?: Json | null
          step2_warming_checklist?: Json | null
          step3_manual_text?: string | null
          step3_price_range?: string | null
          step3_product_brief?: Json | null
          step3_selected_product?: string | null
          step3_sheet_schema?: Json | null
          step4_delivery_instructions?: string | null
          step4_domain_ideas?: Json | null
          step4_listing_copy?: Json | null
          step4_visual_prompts?: Json | null
          step5_content_calendar?: Json | null
          step5_content_patterns?: Json | null
          step5_scripts?: Json | null
          step5_viral_ideas?: Json | null
          step6_ad_angles?: Json | null
          step6_engagement_checklist?: Json | null
          step6_schedule_plan?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_step?: number
          id?: string
          name?: string
          status?: string
          step1_final_niche?: string | null
          step1_niche_analysis?: Json | null
          step1_niches_input?: Json | null
          step2_brand_options?: Json | null
          step2_logo_prompts?: Json | null
          step2_selected_brand?: string | null
          step2_social_bios?: Json | null
          step2_warming_checklist?: Json | null
          step3_manual_text?: string | null
          step3_price_range?: string | null
          step3_product_brief?: Json | null
          step3_selected_product?: string | null
          step3_sheet_schema?: Json | null
          step4_delivery_instructions?: string | null
          step4_domain_ideas?: Json | null
          step4_listing_copy?: Json | null
          step4_visual_prompts?: Json | null
          step5_content_calendar?: Json | null
          step5_content_patterns?: Json | null
          step5_scripts?: Json | null
          step5_viral_ideas?: Json | null
          step6_ad_angles?: Json | null
          step6_engagement_checklist?: Json | null
          step6_schedule_plan?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      execution_events: {
        Row: {
          action: string
          created_at: string
          details: NonNullable<Json>
          id: number
          job_id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          job_id: string
          project_id: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          job_id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "execution_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "execution_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execution_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execution_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      execution_jobs: {
        Row: {
          actual_credits: number
          approval_required: boolean
          approved_at: string | null
          approved_input_version: string | null
          assigned_role: string
          completed_at: string | null
          created_at: string
          department: string
          dependencies: string[]
          error_info: Json | null
          estimated_credits: number
          expected_outputs: NonNullable<Json>
          id: string
          idempotency_key: string
          input_json: NonNullable<Json>
          input_version: string
          max_retries: number
          output_json: Json | null
          playbook_id: string
          playbook_version: string
          priority: number
          project_id: string
          quality_status: string
          reserved_credits: number
          retry_count: number
          run_id: string | null
          started_at: string | null
          status: string
          step_id: string
          title: string
          tool: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_credits?: number
          approval_required?: boolean
          approved_at?: string | null
          approved_input_version?: string | null
          assigned_role?: string
          completed_at?: string | null
          created_at?: string
          department?: string
          dependencies?: string[]
          error_info?: Json | null
          estimated_credits?: number
          expected_outputs?: NonNullable<Json>
          id?: string
          idempotency_key: string
          input_json: NonNullable<Json>
          input_version: string
          max_retries?: number
          output_json?: Json | null
          playbook_id?: string
          playbook_version?: string
          priority?: number
          project_id: string
          quality_status?: string
          reserved_credits?: number
          retry_count?: number
          run_id?: string | null
          started_at?: string | null
          status?: string
          step_id?: string
          title?: string
          tool?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          actual_credits?: number
          approval_required?: boolean
          approved_at?: string | null
          approved_input_version?: string | null
          assigned_role?: string
          completed_at?: string | null
          created_at?: string
          department?: string
          dependencies?: string[]
          error_info?: Json | null
          estimated_credits?: number
          expected_outputs?: NonNullable<Json>
          id?: string
          idempotency_key?: string
          input_json?: NonNullable<Json>
          input_version?: string
          max_retries?: number
          output_json?: Json | null
          playbook_id?: string
          playbook_version?: string
          priority?: number
          project_id?: string
          quality_status?: string
          reserved_credits?: number
          retry_count?: number
          run_id?: string | null
          started_at?: string | null
          status?: string
          step_id?: string
          title?: string
          tool?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "execution_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execution_jobs_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "playbook_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execution_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      execution_provider_costs: {
        Row: {
          created_at: string
          currency: string | null
          estimated_cost: number | null
          evidence: NonNullable<Json>
          id: string
          job_id: string
          model: string
          pricing_version: string | null
          provider: string
          usage: Json | null
          verification_status: string
          verified_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          estimated_cost?: number | null
          evidence?: NonNullable<Json>
          id?: string
          job_id: string
          model: string
          pricing_version?: string | null
          provider: string
          usage?: Json | null
          verification_status?: string
          verified_cost?: number | null
        }
        Update: {
          created_at?: string
          currency?: string | null
          estimated_cost?: number | null
          evidence?: NonNullable<Json>
          id?: string
          job_id?: string
          model?: string
          pricing_version?: string | null
          provider?: string
          usage?: Json | null
          verification_status?: string
          verified_cost?: number | null
        }
        Relationships: []
      }
      execution_spending_limits: {
        Row: {
          assignment_credits: number
          concurrent_assignments: number
          daily_credits: number
          frozen: boolean
          id: string
          monthly_credits: number
          revision_credits: number
          scope: string
          scope_id: string | null
          updated_at: string
          user_id: string
          workflow_credits: number
        }
        ComputedFields: never
        Insert: {
          assignment_credits?: number
          concurrent_assignments?: number
          daily_credits?: number
          frozen?: boolean
          id?: string
          monthly_credits?: number
          revision_credits?: number
          scope: string
          scope_id?: string | null
          updated_at?: string
          user_id: string
          workflow_credits?: number
        }
        Update: {
          assignment_credits?: number
          concurrent_assignments?: number
          daily_credits?: number
          frozen?: boolean
          id?: string
          monthly_credits?: number
          revision_credits?: number
          scope?: string
          scope_id?: string | null
          updated_at?: string
          user_id?: string
          workflow_credits?: number
        }
        Relationships: [
          {
            foreignKeyName: "execution_spending_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      execution_tool_prices: {
        Row: {
          maximum_attempts: number
          maximum_credits: number
          permissions: NonNullable<Json>
          tool: string
          version: string
        }
        ComputedFields: never
        Insert: {
          maximum_attempts?: number
          maximum_credits: number
          permissions?: NonNullable<Json>
          tool: string
          version: string
        }
        Update: {
          maximum_attempts?: number
          maximum_credits?: number
          permissions?: NonNullable<Json>
          tool?: string
          version?: string
        }
        Relationships: []
      }
      financial_transactions: {
        Row: {
          amount: number
          created_at: string
          evidence: NonNullable<Json>
          explanation: string
          id: string
          idempotency_key: string
          job_id: string | null
          ledger_id: string | null
          previous_transaction_id: string | null
          pricing_version: string | null
          project_id: string | null
          reservation_id: string | null
          run_id: string | null
          status: string
          tool: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          evidence?: NonNullable<Json>
          explanation: string
          id?: string
          idempotency_key: string
          job_id?: string | null
          ledger_id?: string | null
          previous_transaction_id?: string | null
          pricing_version?: string | null
          project_id?: string | null
          reservation_id?: string | null
          run_id?: string | null
          status?: string
          tool?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          evidence?: NonNullable<Json>
          explanation?: string
          id?: string
          idempotency_key?: string
          job_id?: string | null
          ledger_id?: string | null
          previous_transaction_id?: string | null
          pricing_version?: string | null
          project_id?: string | null
          reservation_id?: string | null
          run_id?: string | null
          status?: string
          tool?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_ledger_id_fkey"
            columns: ["ledger_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_previous_transaction_id_fkey"
            columns: ["previous_transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "assignment_credit_holds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      founder_profiles: {
        Row: {
          audience: string | null
          bio: string | null
          brand_tone: string | null
          budget_band: string | null
          camera_comfort: string | null
          created_at: string
          experience: string | null
          full_name: string | null
          goals: string | null
          has_audience: string | null
          interests: string[] | null
          onboarding_completed_at: string | null
          onboarding_step: number
          preferred_name: string | null
          public_urls: NonNullable<Json>
          research_consent: boolean
          skills: string[] | null
          updated_at: string
          user_id: string
          weekly_hours: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string | null
          bio?: string | null
          brand_tone?: string | null
          budget_band?: string | null
          camera_comfort?: string | null
          created_at?: string
          experience?: string | null
          full_name?: string | null
          goals?: string | null
          has_audience?: string | null
          interests?: string[] | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          preferred_name?: string | null
          public_urls?: NonNullable<Json>
          research_consent?: boolean
          skills?: string[] | null
          updated_at?: string
          user_id: string
          weekly_hours?: string | null
        }
        Update: {
          audience?: string | null
          bio?: string | null
          brand_tone?: string | null
          budget_band?: string | null
          camera_comfort?: string | null
          created_at?: string
          experience?: string | null
          full_name?: string | null
          goals?: string | null
          has_audience?: string | null
          interests?: string[] | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          preferred_name?: string | null
          public_urls?: NonNullable<Json>
          research_consent?: boolean
          skills?: string[] | null
          updated_at?: string
          user_id?: string
          weekly_hours?: string | null
        }
        Relationships: []
      }
      launch_genomes: {
        Row: {
          bonus_count: number | null
          conversion_style: string | null
          created_at: string
          email_style: string | null
          funnel_layout: string | null
          genome_data: NonNullable<Json>
          headline_style: string | null
          id: string
          is_public: boolean | null
          name: string
          niche: string
          offer_type: string
          performance_score: number | null
          price_point: number | null
          project_id: string | null
          tags: string[] | null
          updated_at: string
          user_id: string
          uses_count: number | null
        }
        ComputedFields: never
        Insert: {
          bonus_count?: number | null
          conversion_style?: string | null
          created_at?: string
          email_style?: string | null
          funnel_layout?: string | null
          genome_data?: NonNullable<Json>
          headline_style?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          niche: string
          offer_type?: string
          performance_score?: number | null
          price_point?: number | null
          project_id?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id: string
          uses_count?: number | null
        }
        Update: {
          bonus_count?: number | null
          conversion_style?: string | null
          created_at?: string
          email_style?: string | null
          funnel_layout?: string | null
          genome_data?: NonNullable<Json>
          headline_style?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          niche?: string
          offer_type?: string
          performance_score?: number | null
          price_point?: number | null
          project_id?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id?: string
          uses_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "launch_genomes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_intelligence: {
        Row: {
          affiliate_interest: string | null
          blueprint_tags: string[] | null
          bonus_count: number | null
          click_through_rate: number | null
          copy_tone: string | null
          created_at: string
          email_open_rate: number | null
          email_sequence_type: string | null
          headline_style: string | null
          hooks_used: Json | null
          id: string
          mechanism_name: string | null
          niche: string | null
          notes: string | null
          offer_structure: Json | null
          performance_rating: string | null
          platform: string | null
          price_point: number | null
          product_type: string | null
          project_id: string | null
          sales_count: number | null
          sales_style: string | null
          social_engagement: string | null
          target_audience: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          affiliate_interest?: string | null
          blueprint_tags?: string[] | null
          bonus_count?: number | null
          click_through_rate?: number | null
          copy_tone?: string | null
          created_at?: string
          email_open_rate?: number | null
          email_sequence_type?: string | null
          headline_style?: string | null
          hooks_used?: Json | null
          id?: string
          mechanism_name?: string | null
          niche?: string | null
          notes?: string | null
          offer_structure?: Json | null
          performance_rating?: string | null
          platform?: string | null
          price_point?: number | null
          product_type?: string | null
          project_id?: string | null
          sales_count?: number | null
          sales_style?: string | null
          social_engagement?: string | null
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          affiliate_interest?: string | null
          blueprint_tags?: string[] | null
          bonus_count?: number | null
          click_through_rate?: number | null
          copy_tone?: string | null
          created_at?: string
          email_open_rate?: number | null
          email_sequence_type?: string | null
          headline_style?: string | null
          hooks_used?: Json | null
          id?: string
          mechanism_name?: string | null
          niche?: string | null
          notes?: string | null
          offer_structure?: Json | null
          performance_rating?: string | null
          platform?: string | null
          price_point?: number | null
          product_type?: string | null
          project_id?: string | null
          sales_count?: number | null
          sales_style?: string | null
          social_engagement?: string | null
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_intelligence_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_metrics: {
        Row: {
          affiliate_clicks: number
          created_at: string
          date: string
          email_clicks: number
          email_opens: number
          id: string
          notes: string | null
          optins: number
          project_id: string
          refunds: number
          revenue: number
          sales: number
          updated_at: string
          upsell_revenue: number
          upsell_sales: number
          user_id: string
          visitors: number
        }
        ComputedFields: never
        Insert: {
          affiliate_clicks?: number
          created_at?: string
          date?: string
          email_clicks?: number
          email_opens?: number
          id?: string
          notes?: string | null
          optins?: number
          project_id: string
          refunds?: number
          revenue?: number
          sales?: number
          updated_at?: string
          upsell_revenue?: number
          upsell_sales?: number
          user_id: string
          visitors?: number
        }
        Update: {
          affiliate_clicks?: number
          created_at?: string
          date?: string
          email_clicks?: number
          email_opens?: number
          id?: string
          notes?: string | null
          optins?: number
          project_id?: string
          refunds?: number
          revenue?: number
          sales?: number
          updated_at?: string
          upsell_revenue?: number
          upsell_sales?: number
          user_id?: string
          visitors?: number
        }
        Relationships: [
          {
            foreignKeyName: "launch_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_milestones: {
        Row: {
          achieved_at: string
          id: string
          kind: string
          meta: Json | null
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string
          id?: string
          kind: string
          meta?: Json | null
          project_id: string
          user_id: string
        }
        Update: {
          achieved_at?: string
          id?: string
          kind?: string
          meta?: Json | null
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_packs: {
        Row: {
          category: string
          created_at: string | null
          id: string
          image_recommendations: string[]
          is_active: boolean | null
          listing_bullets: string[]
          listing_title: string
          niche_name: string
          plr_suggestion: NonNullable<Json>
          promo_idea: string
          slug: string
          title: string
          why_hot: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          id?: string
          image_recommendations: string[]
          is_active?: boolean | null
          listing_bullets: string[]
          listing_title: string
          niche_name: string
          plr_suggestion: NonNullable<Json>
          promo_idea: string
          slug: string
          title: string
          why_hot: string
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          image_recommendations?: string[]
          is_active?: boolean | null
          listing_bullets?: string[]
          listing_title?: string
          niche_name?: string
          plr_suggestion?: NonNullable<Json>
          promo_idea?: string
          slug?: string
          title?: string
          why_hot?: string
        }
        Relationships: []
      }
      launch_progress: {
        Row: {
          completed_steps: string[] | null
          created_at: string | null
          first_sale_date: string | null
          id: string
          launched_at: string | null
          live_url: string | null
          selected_platform: string | null
          started_at: string | null
          toolkit_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_steps?: string[] | null
          created_at?: string | null
          first_sale_date?: string | null
          id?: string
          launched_at?: string | null
          live_url?: string | null
          selected_platform?: string | null
          started_at?: string | null
          toolkit_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_steps?: string[] | null
          created_at?: string | null
          first_sale_date?: string | null
          id?: string
          launched_at?: string | null
          live_url?: string | null
          selected_platform?: string | null
          started_at?: string | null
          toolkit_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_progress_toolkit_id_fkey"
            columns: ["toolkit_id"]
            isOneToOne: false
            referencedRelation: "toolkits"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_projects: {
        Row: {
          buyer_avatar: Json | null
          created_at: string
          current_step: number
          id: string
          lifecycle_status: string | null
          name: string
          niche: string | null
          product_type: string | null
          status: string
          step1_product: Json | null
          step2_assets: Json | null
          step2_product_content: Json | null
          step3_funnel: Json | null
          step4_marketing: Json | null
          step5_checklist: Json | null
          target_audience: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_avatar?: Json | null
          created_at?: string
          current_step?: number
          id?: string
          lifecycle_status?: string | null
          name?: string
          niche?: string | null
          product_type?: string | null
          status?: string
          step1_product?: Json | null
          step2_assets?: Json | null
          step2_product_content?: Json | null
          step3_funnel?: Json | null
          step4_marketing?: Json | null
          step5_checklist?: Json | null
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          buyer_avatar?: Json | null
          created_at?: string
          current_step?: number
          id?: string
          lifecycle_status?: string | null
          name?: string
          niche?: string | null
          product_type?: string | null
          status?: string
          step1_product?: Json | null
          step2_assets?: Json | null
          step2_product_content?: Json | null
          step3_funnel?: Json | null
          step4_marketing?: Json | null
          step5_checklist?: Json | null
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      launch_templates: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          preview_image: string | null
          rating: number | null
          template_data: NonNullable<Json>
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          name: string
          preview_image?: string | null
          rating?: number | null
          template_data?: NonNullable<Json>
          uses_count?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          preview_image?: string | null
          rating?: number | null
          template_data?: NonNullable<Json>
          uses_count?: number
        }
        Relationships: []
      }
      micro_products: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          generated_content: Json | null
          id: string
          niche_topic: string
          problem_statement: string
          product_subtitle: string | null
          product_title: string | null
          product_type: string
          status: string
          target_audience: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          generated_content?: Json | null
          id?: string
          niche_topic: string
          problem_statement: string
          product_subtitle?: string | null
          product_title?: string | null
          product_type: string
          status?: string
          target_audience: string
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          generated_content?: Json | null
          id?: string
          niche_topic?: string
          problem_statement?: string
          product_subtitle?: string | null
          product_title?: string | null
          product_type?: string
          status?: string
          target_audience?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mission_progress: {
        Row: {
          blockers: Json | null
          completed_at: string | null
          created_at: string
          id: string
          mission_id: string
          progress_pct: number
          project_id: string
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blockers?: Json | null
          completed_at?: string | null
          created_at?: string
          id?: string
          mission_id: string
          progress_pct?: number
          project_id: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          blockers?: Json | null
          completed_at?: string | null
          created_at?: string
          id?: string
          mission_id?: string
          progress_pct?: number
          project_id?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_progress_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_tasks: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          label: string
          mission_id: string
          output_ref: string | null
          project_id: string
          status: string
          task_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          label: string
          mission_id: string
          output_ref?: string | null
          project_id: string
          status?: string
          task_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          label?: string
          mission_id?: string
          output_ref?: string | null
          project_id?: string
          status?: string
          task_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      niche_blueprint_usage: {
        Row: {
          blueprint_hash: string
          created_at: string
          id: string
          niche_id: string
          niche_name: string
          price_tier: string
          product_name: string | null
          product_type: string
          style_vibe: string
          target_audience: string
          transformation_focus: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blueprint_hash: string
          created_at?: string
          id?: string
          niche_id: string
          niche_name: string
          price_tier: string
          product_name?: string | null
          product_type: string
          style_vibe: string
          target_audience: string
          transformation_focus: string
          user_id: string
        }
        Update: {
          blueprint_hash?: string
          created_at?: string
          id?: string
          niche_id?: string
          niche_name?: string
          price_tier?: string
          product_name?: string | null
          product_type?: string
          style_vibe?: string
          target_audience?: string
          transformation_focus?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link_path: string | null
          project_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link_path?: string | null
          project_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link_path?: string | null
          project_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      nova_conversations: {
        Row: {
          created_at: string
          id: string
          kind: string
          project_id: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          project_id?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          project_id?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nova_conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      nova_memories: {
        Row: {
          content: string
          created_at: string
          id: string
          importance: number
          memory_type: string
          metadata: NonNullable<Json>
          project_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          importance?: number
          memory_type: string
          metadata?: NonNullable<Json>
          project_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          importance?: number
          memory_type?: string
          metadata?: NonNullable<Json>
          project_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nova_memories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      nova_messages: {
        Row: {
          agent_type: string
          content_text: string | null
          conversation_id: string
          created_at: string
          id: string
          message_id: string
          metadata: NonNullable<Json>
          parts: NonNullable<Json>
          role: string
          sequence_no: number
          summarized_at: string | null
          summary_memory_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_type?: string
          content_text?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          message_id: string
          metadata?: NonNullable<Json>
          parts?: NonNullable<Json>
          role: string
          sequence_no: number
          summarized_at?: string | null
          summary_memory_id?: string | null
          user_id: string
        }
        Update: {
          agent_type?: string
          content_text?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          message_id?: string
          metadata?: NonNullable<Json>
          parts?: NonNullable<Json>
          role?: string
          sequence_no?: number
          summarized_at?: string | null
          summary_memory_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nova_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "nova_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      nova_tasks: {
        Row: {
          assigned_agent: string | null
          completed_at: string | null
          created_at: string
          credit_cost: number
          credits_finalized_at: string | null
          credits_reserved_at: string | null
          error_message: string | null
          id: string
          input_json: Json | null
          output_json: Json | null
          project_id: string | null
          status: string
          task_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_agent?: string | null
          completed_at?: string | null
          created_at?: string
          credit_cost?: number
          credits_finalized_at?: string | null
          credits_reserved_at?: string | null
          error_message?: string | null
          id?: string
          input_json?: Json | null
          output_json?: Json | null
          project_id?: string | null
          status?: string
          task_name: string
          user_id: string
        }
        Update: {
          assigned_agent?: string | null
          completed_at?: string | null
          created_at?: string
          credit_cost?: number
          credits_finalized_at?: string | null
          credits_reserved_at?: string | null
          error_message?: string | null
          id?: string
          input_json?: Json | null
          output_json?: Json | null
          project_id?: string | null
          status?: string
          task_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nova_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          ad_potential: number | null
          competition: number | null
          created_at: string
          demand: number | null
          emotion: number | null
          hooks: Json | null
          id: string
          keyword: string
          mode: string
          niche: string | null
          pain: number | null
          payload: Json | null
          platform: string | null
          score: number
          suggested_price: number | null
          title: string
          upsell: number | null
        }
        ComputedFields: never
        Insert: {
          ad_potential?: number | null
          competition?: number | null
          created_at?: string
          demand?: number | null
          emotion?: number | null
          hooks?: Json | null
          id?: string
          keyword: string
          mode?: string
          niche?: string | null
          pain?: number | null
          payload?: Json | null
          platform?: string | null
          score: number
          suggested_price?: number | null
          title: string
          upsell?: number | null
        }
        Update: {
          ad_potential?: number | null
          competition?: number | null
          created_at?: string
          demand?: number | null
          emotion?: number | null
          hooks?: Json | null
          id?: string
          keyword?: string
          mode?: string
          niche?: string | null
          pain?: number | null
          payload?: Json | null
          platform?: string | null
          score?: number
          suggested_price?: number | null
          title?: string
          upsell?: number | null
        }
        Relationships: []
      }
      playbook_run_approvals: {
        Row: {
          created_at: string
          run_id: string
          step_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          run_id: string
          step_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          run_id?: string
          step_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_run_approvals_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "playbook_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_runs: {
        Row: {
          created_at: string
          credit_ceiling: number
          ended_at: string | null
          id: string
          mode: string
          playbook_id: string
          playbook_version: string
          project_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_ceiling?: number
          ended_at?: string | null
          id?: string
          mode?: string
          playbook_id: string
          playbook_version: string
          project_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_ceiling?: number
          ended_at?: string | null
          id?: string
          mode?: string
          playbook_id?: string
          playbook_version?: string
          project_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plr_quickstart_kits: {
        Row: {
          created_at: string
          description: string
          difficulty_level: string | null
          id: string
          included_item_ids: string[] | null
          is_featured: boolean | null
          is_pro_only: boolean | null
          niche_category: string
          suggested_funnel_order: string[] | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          difficulty_level?: string | null
          id?: string
          included_item_ids?: string[] | null
          is_featured?: boolean | null
          is_pro_only?: boolean | null
          niche_category: string
          suggested_funnel_order?: string[] | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty_level?: string | null
          id?: string
          included_item_ids?: string[] | null
          is_featured?: boolean | null
          is_pro_only?: boolean | null
          niche_category?: string
          suggested_funnel_order?: string[] | null
          title?: string
        }
        Relationships: []
      }
      plr_vault_items: {
        Row: {
          content_sample: string | null
          created_at: string
          description: string
          funnel_role: string
          id: string
          is_active: boolean | null
          is_pro_only: boolean | null
          license_type: string
          niche_category: string
          product_type: string
          suggested_price_max: number | null
          suggested_price_min: number | null
          tags: string[] | null
          title: string
        }
        ComputedFields: never
        Insert: {
          content_sample?: string | null
          created_at?: string
          description: string
          funnel_role?: string
          id?: string
          is_active?: boolean | null
          is_pro_only?: boolean | null
          license_type?: string
          niche_category: string
          product_type: string
          suggested_price_max?: number | null
          suggested_price_min?: number | null
          tags?: string[] | null
          title: string
        }
        Update: {
          content_sample?: string | null
          created_at?: string
          description?: string
          funnel_role?: string
          id?: string
          is_active?: boolean | null
          is_pro_only?: boolean | null
          license_type?: string
          niche_category?: string
          product_type?: string
          suggested_price_max?: number | null
          suggested_price_min?: number | null
          tags?: string[] | null
          title?: string
        }
        Relationships: []
      }
      pregenerated_niches: {
        Row: {
          created_at: string
          id: string
          niche_category: string
          niche_name: string
          popularity_score: number
          recommendation_data: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          niche_category: string
          niche_name: string
          popularity_score?: number
          recommendation_data: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          niche_category?: string
          niche_name?: string
          popularity_score?: number
          recommendation_data?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      product_manuscripts: {
        Row: {
          outline: NonNullable<Json>
          project_id: string
          revision: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          outline?: NonNullable<Json>
          project_id: string
          revision?: string
          updated_at?: string
        }
        Update: {
          outline?: NonNullable<Json>
          project_id?: string
          revision?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_manuscripts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_model_preference: string
          ai_quality_mode: string
          api_keys: Json | null
          brand_kit: Json | null
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string
          last_activity_date: string | null
          onboarding_completed: boolean | null
          pack_uses_reset_at: string | null
          pack_uses_today: number | null
          preferred_platform: string | null
          product_interests: string[] | null
          products_launched: number | null
          searches_today: number | null
          streak_days: number | null
          tooltips_seen: string[] | null
          updated_at: string | null
          usage_reset_at: string | null
          views_today: number | null
        }
        ComputedFields: never
        Insert: {
          ai_model_preference?: string
          ai_quality_mode?: string
          api_keys?: Json | null
          brand_kit?: Json | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id: string
          last_activity_date?: string | null
          onboarding_completed?: boolean | null
          pack_uses_reset_at?: string | null
          pack_uses_today?: number | null
          preferred_platform?: string | null
          product_interests?: string[] | null
          products_launched?: number | null
          searches_today?: number | null
          streak_days?: number | null
          tooltips_seen?: string[] | null
          updated_at?: string | null
          usage_reset_at?: string | null
          views_today?: number | null
        }
        Update: {
          ai_model_preference?: string
          ai_quality_mode?: string
          api_keys?: Json | null
          brand_kit?: Json | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          last_activity_date?: string | null
          onboarding_completed?: boolean | null
          pack_uses_reset_at?: string | null
          pack_uses_today?: number | null
          preferred_platform?: string | null
          product_interests?: string[] | null
          products_launched?: number | null
          searches_today?: number | null
          streak_days?: number | null
          tooltips_seen?: string[] | null
          updated_at?: string | null
          usage_reset_at?: string | null
          views_today?: number | null
        }
        Relationships: []
      }
      project_versions: {
        Row: {
          created_at: string
          id: string
          label: string | null
          project_id: string
          step_data: NonNullable<Json>
          user_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          project_id: string
          step_data?: NonNullable<Json>
          user_id: string
          version_number?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          project_id?: string
          step_data?: NonNullable<Json>
          user_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      published_pages: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          page_data: Json | null
          page_html: string | null
          page_title: string
          project_id: string | null
          slug: string
          updated_at: string
          user_id: string
          views: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          page_data?: Json | null
          page_html?: string | null
          page_title?: string
          project_id?: string | null
          slug: string
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          page_data?: Json | null
          page_html?: string | null
          page_title?: string
          project_id?: string | null
          slug?: string
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "published_pages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          clicks: number
          code: string
          created_at: string
          id: string
          signups: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          code: string
          created_at?: string
          id?: string
          signups?: number
          user_id: string
        }
        Update: {
          clicks?: number
          code?: string
          created_at?: string
          id?: string
          signups?: number
          user_id?: string
        }
        Relationships: []
      }
      referral_signups: {
        Row: {
          created_at: string
          id: string
          referral_code: string
          referred_user_id: string | null
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referral_code: string
          referred_user_id?: string | null
          referrer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          referral_code?: string
          referred_user_id?: string | null
          referrer_id?: string
        }
        Relationships: []
      }
      revenue_goals: {
        Row: {
          created_at: string
          current_amount: number
          deadline: string | null
          goal_amount: number
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_amount?: number
          deadline?: string | null
          goal_amount?: number
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_amount?: number
          deadline?: string | null
          goal_amount?: number
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      review_comments: {
        Row: {
          comment_text: string
          created_at: string
          id: string
          reviewer_name: string
          section_key: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          comment_text: string
          created_at?: string
          id?: string
          reviewer_name?: string
          section_key: string
          session_id: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          id?: string
          reviewer_name?: string
          section_key?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_comments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "review_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      review_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          project_id: string
          share_token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          project_id: string
          share_token: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          project_id?: string
          share_token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_niches: {
        Row: {
          alert_enabled: boolean | null
          created_at: string | null
          id: string
          niche_id: string
          niche_name: string
          notes: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_enabled?: boolean | null
          created_at?: string | null
          id?: string
          niche_id: string
          niche_name: string
          notes?: string | null
          user_id: string
        }
        Update: {
          alert_enabled?: boolean | null
          created_at?: string | null
          id?: string
          niche_id?: string
          niche_name?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saved_opportunities: {
        Row: {
          created_at: string
          id: string
          opportunity_id: string | null
          project_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          opportunity_id?: string | null
          project_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          opportunity_id?: string | null
          project_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_opportunities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_opportunities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "launch_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      toolkits: {
        Row: {
          ai_quality_mode_override: string | null
          blend_ratio: string | null
          boost_score: Json | null
          components: Json | null
          content: Json | null
          content_depth: string | null
          created_at: string
          downloads: number
          ecover_url: string | null
          guide_sections: Json | null
          id: string
          logo_url: string | null
          niche: string
          primary_voice: string | null
          sales_letter: string | null
          sales_offer_details: Json | null
          salesletter_html: string | null
          salesletter_polished: string | null
          salesletter_raw: string | null
          salesletter_step: string | null
          salesletter_style: string | null
          secondary_voice: string | null
          status: string
          subtitle: string | null
          target_audience: string | null
          thesis: string | null
          title: string
          updated_at: string
          upsell: Json | null
          user_id: string
          wizard_step: number | null
          writing_style: string | null
        }
        ComputedFields: never
        Insert: {
          ai_quality_mode_override?: string | null
          blend_ratio?: string | null
          boost_score?: Json | null
          components?: Json | null
          content?: Json | null
          content_depth?: string | null
          created_at?: string
          downloads?: number
          ecover_url?: string | null
          guide_sections?: Json | null
          id?: string
          logo_url?: string | null
          niche: string
          primary_voice?: string | null
          sales_letter?: string | null
          sales_offer_details?: Json | null
          salesletter_html?: string | null
          salesletter_polished?: string | null
          salesletter_raw?: string | null
          salesletter_step?: string | null
          salesletter_style?: string | null
          secondary_voice?: string | null
          status?: string
          subtitle?: string | null
          target_audience?: string | null
          thesis?: string | null
          title: string
          updated_at?: string
          upsell?: Json | null
          user_id: string
          wizard_step?: number | null
          writing_style?: string | null
        }
        Update: {
          ai_quality_mode_override?: string | null
          blend_ratio?: string | null
          boost_score?: Json | null
          components?: Json | null
          content?: Json | null
          content_depth?: string | null
          created_at?: string
          downloads?: number
          ecover_url?: string | null
          guide_sections?: Json | null
          id?: string
          logo_url?: string | null
          niche?: string
          primary_voice?: string | null
          sales_letter?: string | null
          sales_offer_details?: Json | null
          salesletter_html?: string | null
          salesletter_polished?: string | null
          salesletter_raw?: string | null
          salesletter_step?: string | null
          salesletter_style?: string | null
          secondary_voice?: string | null
          status?: string
          subtitle?: string | null
          target_audience?: string | null
          thesis?: string | null
          title?: string
          updated_at?: string
          upsell?: Json | null
          user_id?: string
          wizard_step?: number | null
          writing_style?: string | null
        }
        Relationships: []
      }
      ugc_app_tag_assignments: {
        Row: {
          app_id: string | null
          id: string
          tag_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_id?: string | null
          id?: string
          tag_id?: string | null
        }
        Update: {
          app_id?: string | null
          id?: string
          tag_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ugc_app_tag_assignments_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "ugc_apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ugc_app_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "ugc_app_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      ugc_app_tags: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          tag_group: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          tag_group: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          tag_group?: string
        }
        Relationships: []
      }
      ugc_apps: {
        Row: {
          beginner_friendly_score: number | null
          category: string[]
          cons: string[] | null
          consistency_score: number | null
          content_types: string[]
          countries_supported: string[] | null
          created_at: string | null
          currency: string | null
          description: string
          earning_potential_score: number | null
          followers_required: string | null
          how_it_works: string[] | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          is_pro_only: boolean | null
          last_verified_at: string | null
          logo_url: string | null
          name: string
          notes_for_creators: string | null
          official_site_url: string | null
          pay_model: string[]
          platforms: string[]
          primary_audience: string | null
          pros: string[] | null
          referral_notes: string | null
          referral_program: boolean | null
          risk_notes: string | null
          short_tagline: string
          signup_url_android: string | null
          signup_url_ios: string | null
          signup_url_web: string | null
          slug: string
          tips: string[] | null
          typical_pay_max: number | null
          typical_pay_min: number | null
        }
        ComputedFields: never
        Insert: {
          beginner_friendly_score?: number | null
          category: string[]
          cons?: string[] | null
          consistency_score?: number | null
          content_types: string[]
          countries_supported?: string[] | null
          created_at?: string | null
          currency?: string | null
          description: string
          earning_potential_score?: number | null
          followers_required?: string | null
          how_it_works?: string[] | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_pro_only?: boolean | null
          last_verified_at?: string | null
          logo_url?: string | null
          name: string
          notes_for_creators?: string | null
          official_site_url?: string | null
          pay_model: string[]
          platforms: string[]
          primary_audience?: string | null
          pros?: string[] | null
          referral_notes?: string | null
          referral_program?: boolean | null
          risk_notes?: string | null
          short_tagline: string
          signup_url_android?: string | null
          signup_url_ios?: string | null
          signup_url_web?: string | null
          slug: string
          tips?: string[] | null
          typical_pay_max?: number | null
          typical_pay_min?: number | null
        }
        Update: {
          beginner_friendly_score?: number | null
          category?: string[]
          cons?: string[] | null
          consistency_score?: number | null
          content_types?: string[]
          countries_supported?: string[] | null
          created_at?: string | null
          currency?: string | null
          description?: string
          earning_potential_score?: number | null
          followers_required?: string | null
          how_it_works?: string[] | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_pro_only?: boolean | null
          last_verified_at?: string | null
          logo_url?: string | null
          name?: string
          notes_for_creators?: string | null
          official_site_url?: string | null
          pay_model?: string[]
          platforms?: string[]
          primary_audience?: string | null
          pros?: string[] | null
          referral_notes?: string | null
          referral_program?: boolean | null
          risk_notes?: string | null
          short_tagline?: string
          signup_url_android?: string | null
          signup_url_ios?: string | null
          signup_url_web?: string | null
          slug?: string
          tips?: string[] | null
          typical_pay_max?: number | null
          typical_pay_min?: number | null
        }
        Relationships: []
      }
      ugc_user_app_status: {
        Row: {
          app_id: string | null
          created_at: string | null
          estimated_monthly: number | null
          id: string
          notes: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id?: string | null
          created_at?: string | null
          estimated_monthly?: number | null
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          app_id?: string | null
          created_at?: string | null
          estimated_monthly?: number | null
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ugc_user_app_status_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "ugc_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_description: string | null
          achievement_id: string
          achievement_name: string
          earned_at: string
          icon: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_description?: string | null
          achievement_id: string
          achievement_name: string
          earned_at?: string
          icon?: string | null
          id?: string
          user_id: string
        }
        Update: {
          achievement_description?: string | null
          achievement_id?: string
          achievement_name?: string
          earned_at?: string
          icon?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_decisions: {
        Row: {
          created_at: string
          decided_at: string
          decision_key: string
          id: string
          mission_id: string | null
          project_id: string
          user_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string
          decision_key: string
          id?: string
          mission_id?: string | null
          project_id: string
          user_id: string
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          decided_at?: string
          decision_key?: string
          id?: string
          mission_id?: string | null
          project_id?: string
          user_id?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "user_decisions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "business_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_product_builds: {
        Row: {
          blueprint: NonNullable<Json>
          bundles: Json | null
          completion_steps: Json | null
          created_at: string
          ecovers: Json | null
          id: string
          launch_kit: Json | null
          niche_id: string
          niche_name: string
          playbook_progress: Json | null
          price_tier: string
          product_name: string
          product_type: string
          status: string
          style_vibe: string
          target_audience: string
          transformation_focus: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blueprint: NonNullable<Json>
          bundles?: Json | null
          completion_steps?: Json | null
          created_at?: string
          ecovers?: Json | null
          id?: string
          launch_kit?: Json | null
          niche_id: string
          niche_name: string
          playbook_progress?: Json | null
          price_tier: string
          product_name: string
          product_type: string
          status?: string
          style_vibe: string
          target_audience: string
          transformation_focus: string
          updated_at?: string
          user_id: string
        }
        Update: {
          blueprint?: NonNullable<Json>
          bundles?: Json | null
          completion_steps?: Json | null
          created_at?: string
          ecovers?: Json | null
          id?: string
          launch_kit?: Json | null
          niche_id?: string
          niche_name?: string
          playbook_progress?: Json | null
          price_tier?: string
          product_name?: string
          product_type?: string
          status?: string
          style_vibe?: string
          target_audience?: string
          transformation_focus?: string
          updated_at?: string
          user_id?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
      v_credit_balance: {
        Row: {
          balance: number | null
          reserved: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      accept_business_invitation: {
        Args: { _invitation_id: string }
        Returns: string
      }
      administrative_credit_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      assignment_contract_version: {
        Args: {
          _job: Omit<
            Database["public"]["Tables"]["execution_jobs"]["Row"],
            Database["public"]["Tables"]["execution_jobs"]["ComputedFields"]
          >
          _price: Omit<
            Database["public"]["Tables"]["execution_tool_prices"]["Row"],
            Database["public"]["Tables"]["execution_tool_prices"]["ComputedFields"]
          >
        }
        Returns: string
      }
      assignment_cost_preview: { Args: { _job_id: string }; Returns: Json }
      build_readiness_report: { Args: { _source: Json }; Returns: Json }
      can_view_business: { Args: { _project_id: string }; Returns: boolean }
      check_and_reset_daily_limits: {
        Args: { p_user_id: string }
        Returns: Json
      }
      check_blueprint_uniqueness: {
        Args: {
          p_niche_id: string
          p_style_vibe: string
          p_target_audience: string
          p_transformation_focus: string
        }
        Returns: number
      }
      clean_expired_cache: { Args: Record<PropertyKey, never>; Returns: number }
      decide_readiness_assignment: {
        Args: { _action: string; _input_version: string; _job_id: string }
        Returns: Json
      }
      execution_transition_allowed: {
        Args: { _from: string; _to: string }
        Returns: boolean
      }
      finalize_task_credits: {
        Args: { _output?: Json; _task_id: string }
        Returns: Json
      }
      finalize_task_credits_for_user: {
        Args: { _output?: Json; _task_id: string; _user_id: string }
        Returns: Json
      }
      financial_history_page: {
        Args: {
          _before_id?: string
          _before_time?: string
          _from?: string
          _kind?: string
          _page_size?: number
          _project_id?: string
          _to?: string
        }
        Returns: Json
      }
      financial_summary: {
        Args: { _from?: string; _project_id?: string; _to?: string }
        Returns: Json
      }
      get_niche_blueprint_count: {
        Args: { p_niche_id: string }
        Returns: number
      }
      get_saved_niche_count: { Args: { _user_id: string }; Returns: number }
      grant_seed_credits: {
        Args: { _amount: number; _user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_genome_uses: { Args: { genome_id: string }; Returns: undefined }
      increment_page_views: { Args: { page_slug: string }; Returns: undefined }
      increment_search_count: { Args: { p_user_id: string }; Returns: Json }
      increment_view_count: { Args: { p_user_id: string }; Returns: Json }
      owner_reserved_credits: { Args: { _user: string }; Returns: number }
      readiness_source: {
        Args: { _project_id: string; _user_id: string }
        Returns: Json
      }
      release_task_credits: {
        Args: { _error?: string; _task_id: string }
        Returns: Json
      }
      release_task_credits_for_user: {
        Args: { _error?: string; _task_id: string; _user_id: string }
        Returns: Json
      }
      request_readiness_assignment: {
        Args: {
          _idempotency_key: string
          _project_id: string
          _run_id?: string
        }
        Returns: string
      }
      reserve_assignment_credits: {
        Args: { _input_version: string; _job_id: string; _user: string }
        Returns: Json
      }
      reserve_task_credits: {
        Args: {
          _assigned_agent: string
          _cost: number
          _input?: Json
          _project_id: string
          _task_name: string
        }
        Returns: Json
      }
      reserve_task_credits_for_user: {
        Args: {
          _assigned_agent: string
          _cost: number
          _input?: Json
          _project_id: string
          _task_name: string
          _user_id: string
        }
        Returns: Json
      }
      save_manuscript: {
        Args: {
          _expected_revision: string
          _outline: Json
          _project_id: string
        }
        Returns: string
      }
      set_execution_spending_control: {
        Args: {
          _confirm?: boolean
          _freeze: boolean
          _limits?: Json
          _scope: string
          _scope_id: string
        }
        Returns: Json
      }
      settle_assignment_credits: {
        Args: {
          _action: string
          _actual?: number
          _evidence?: Json
          _hold_id: string
          _user: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "free" | "pro"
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
      app_role: ["free", "pro"],
    },
  },
} as const
