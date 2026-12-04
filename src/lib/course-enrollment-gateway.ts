import { courseEnrollmentClient, type Enrollment, type EnrollmentInsert } from "@/lib/course-enrollments";

/**
 * Provider boundary for course enrollment persistence.
 *
 * The public form and admin UI call this module instead of talking to a
 * storage vendor directly. Supabase remains the active provider. A Toqi
 * adapter must only be added after Toqi publishes an authenticated API or
 * webhook contract; browser code must never receive its credentials.
 */
export interface CourseEnrollmentGateway {
  create(input: EnrollmentInsert): Promise<void>;
  list(): Promise<Enrollment[]>;
  updateStatus(id: string, status: string): Promise<void>;
}

const supabaseGateway: CourseEnrollmentGateway = {
  async create(input) {
    const { error } = await courseEnrollmentClient.from("course_enrollments").insert(input);
    if (error) throw error;
  },

  async list() {
    const { data, error } = await courseEnrollmentClient
      .from("course_enrollments")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Enrollment[];
  },

  async updateStatus(id, status) {
    const { error } = await courseEnrollmentClient
      .from("course_enrollments")
      .update({ status })
      .eq("id", id);
    if (error) throw error;
  },
};

/** Single switch point for a future server-side provider implementation. */
export const courseEnrollmentGateway: CourseEnrollmentGateway = supabaseGateway;
