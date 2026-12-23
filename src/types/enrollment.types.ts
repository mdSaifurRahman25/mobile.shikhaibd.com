export type EnrollmentStatus =
  | "Pending"
  | "Paid"
  | "Approved"
  | "Completed"
  | "Cancelled";

export interface MobileEnrollmentItem {
  _id: string;
  amount: number;
  status: EnrollmentStatus;
  courseId:
    | string
    | {
        _id: string;
        title: string;
        slug: string;
        price: number;
      };
  createdAt: string;
}
