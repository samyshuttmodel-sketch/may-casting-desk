import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Type contract for the course_enrollments table created by the Supabase migration.
// Public submissions are insert-only; staff review is protected by database RLS.
export type EnrollmentInsert = {
  full_name: string;
  birth_date: string;
  email: string;
  phone: string;
  course_track: "kids_teens" | "adults";
  guardian_name: string | null;
  guardian_phone: string | null;
  guardian_relation: string | null;
  guardian_consent: boolean;
  data_consent: boolean;
  availability: string | null;
  status: string;
};
export type Enrollment = EnrollmentInsert & { id: string; created_at: string };
type CourseDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      course_enrollments: {
        Row: Enrollment;
        Insert: EnrollmentInsert;
        Update: Partial<EnrollmentInsert>;
        Relationships: [];
      };
    };
  };
};
// Reuse the generated client's transport, session and RLS, not an admin client.
export const courseEnrollmentClient = supabase as unknown as SupabaseClient<CourseDatabase>;
