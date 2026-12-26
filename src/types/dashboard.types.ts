export interface OwnerKpiSummary {
  totalCourses: number;
  publishedCourses: number;
  totalStudents: number;
  pendingApprovals: number;
  totalRevenueBDT: number;
  epsRevenueBDT?: number;
  sslRevenueBDT?: number;
  pendingPayoutBDT?: number;
}

export interface OwnerCourseItem {
  _id: string;
  title: string;
  slug: string;
  category: string;
  price: number;
  seatLimit: number;
  isUnlimitedSeats?: boolean;
  enrolledCount: number;
  isPublished: boolean;
}

export interface OwnerEnrollmentItem {
  _id: string;
  status: string;
  amountBDT?: number;
  createdAt: string;
  studentId?: { _id: string; name: string; email: string; phone?: string };
  courseId?: { _id: string; title: string };
}

export interface OwnerDashboardData {
  academy?: {
    academyName?: string;
    academySlug?: string;
    customDomain?: string;
    subscriptionPlan?: string;
  };
  kpis?: OwnerKpiSummary;
  courses?: OwnerCourseItem[];
  enrollments?: OwnerEnrollmentItem[];
}

export interface MobileLeadItem {
  _id: string;
  name?: string;
  email: string;
  subject?: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface MobileAnnouncementItem {
  _id: string;
  title: string;
  message: string;
  courseId?: { _id: string; title: string } | string;
  createdAt: string;
}

export interface MobileExamItem {
  _id: string;
  title: string;
  mode: "module_quiz" | "model_test";
  category?: string;
  durationMinutes: number;
  negativeMarkingPerWrong: number;
  isPublished: boolean;
  questionCount?: number;
  totalMarks?: number;
  attemptCount?: number;
  avgScore?: number;
}
