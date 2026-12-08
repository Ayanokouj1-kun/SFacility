export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      personnel: {
        Row: {
          id: string;
          employee_id: string;
          name: string;
          specialization: string;
          skills: string[];
          availability: "Available" | "Busy" | "Unavailable";
          email: string;
          phone: string | null;
          base_location: string;
          capacity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          employee_id: string;
          name: string;
          specialization: string;
          skills?: string[];
          availability?: "Available" | "Busy" | "Unavailable";
          email: string;
          phone?: string | null;
          base_location?: string;
          capacity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["personnel"]["Insert"]>;
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          auth_user_id: string | null;
          username: string;
          name: string;
          email: string;
          role: "sys_admin" | "admin" | "maintenance" | "student" | "staff" | "reporter";
          active: boolean;
          personnel_id: string | null;
          created_at: string;
          updated_at: string;
          avatar_url: string | null;
        };
        Insert: {
          id: string;
          auth_user_id?: string | null;
          username: string;
          name: string;
          email: string;
          role?: "sys_admin" | "admin" | "maintenance" | "student" | "staff" | "reporter";
          active?: boolean;
          personnel_id?: string | null;
          created_at?: string;
          updated_at?: string;
          avatar_url?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>;
        Relationships: [];
      };
      school_locations: {
        Row: {
          id: string;
          building: string;
          floor: string;
          room: string;
          label: string;
          facility_type: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          building: string;
          floor: string;
          room: string;
          label: string;
          facility_type?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["school_locations"]["Insert"]>;
        Relationships: [];
      };
      issue_reports: {
        Row: {
          id: string;
          title: string;
          category: string;
          description: string;
          building: string;
          location: string;
          priority: "Low" | "Medium" | "High" | "Urgent";
          status: "Pending" | "Assigned" | "In Progress" | "Resolved";
          reported_by_id: string | null;
          reported_by: string;
          reporter_role: string;
          submitted_at: string;
          assigned_personnel_id: string | null;
          image_url: string | null;
          resolution: string | null;
          resolved_at: string | null;
          assignment_score: number | null;
          assignment_method: "auto" | "recommended" | "manual" | null;
          assignment_reasons: string[] | null;
          assigned_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          title: string;
          category: string;
          description: string;
          building: string;
          location: string;
          priority?: "Low" | "Medium" | "High" | "Urgent";
          status?: "Pending" | "Assigned" | "In Progress" | "Resolved";
          reported_by_id?: string | null;
          reported_by: string;
          reporter_role?: string;
          submitted_at?: string;
          assigned_personnel_id?: string | null;
          image_url?: string | null;
          resolution?: string | null;
          resolved_at?: string | null;
          assignment_score?: number | null;
          assignment_method?: "auto" | "recommended" | "manual" | null;
          assignment_reasons?: string[] | null;
          assigned_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["issue_reports"]["Insert"]>;
        Relationships: [];
      };
      issue_timeline: {
        Row: {
          id: string;
          report_id: string;
          status: "Pending" | "Assigned" | "In Progress" | "Resolved";
          note: string;
          actor: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          status: "Pending" | "Assigned" | "In Progress" | "Resolved";
          note: string;
          actor: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["issue_timeline"]["Insert"]>;
        Relationships: [];
      };
      issue_progress_notes: {
        Row: {
          id: string;
          report_id: string;
          author: string;
          text: string;
          photo_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          author: string;
          text: string;
          photo_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["issue_progress_notes"]["Insert"]>;
        Relationships: [];
      };
      issue_feedbacks: {
        Row: {
          id: string;
          report_id: string;
          rating: number;
          comment: string | null;
          submitted_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          rating: number;
          comment?: string | null;
          submitted_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["issue_feedbacks"]["Insert"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          recipient_user_id: string | null;
          title: string;
          description: string;
          report_id: string | null;
          kind: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_user_id?: string | null;
          title: string;
          description: string;
          report_id?: string | null;
          kind?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      system_settings: {
        Row: {
          id: number;
          school_name: string;
          campus: string;
          urgent_alerts: boolean;
          enabled_categories: string[];
          weight_expertise: number;
          weight_availability: number;
          weight_workload: number;
          weight_location: number;
          weight_track_record: number;
          updated_at: string;
          custom_categories: string[];
        };
        Insert: {
          id?: number;
          school_name?: string;
          campus?: string;
          urgent_alerts?: boolean;
          enabled_categories?: string[];
          weight_expertise?: number;
          weight_availability?: number;
          weight_workload?: number;
          weight_location?: number;
          weight_track_record?: number;
          updated_at?: string;
          custom_categories?: string[];
        };
        Update: Partial<Database["public"]["Tables"]["system_settings"]["Insert"]>;
        Relationships: [];
      };
      issue_categories: {
        Row: {
          id: string;
          name: string;
          enabled: boolean;
          is_custom: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          enabled?: boolean;
          is_custom?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["issue_categories"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;
