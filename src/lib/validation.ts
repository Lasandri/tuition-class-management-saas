import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(255);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100)
  .regex(/[a-zA-Z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: emailSchema,
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: passwordSchema,
  role: z.enum(["teacher", "student"]).default("teacher"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(100),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const studentSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  dateOfBirth: z.string().trim().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other", "unspecified"]).optional(),
  school: z.string().trim().max(150).optional().or(z.literal("")),
  grade: z.string().trim().max(30).optional().or(z.literal("")),
  guardianName: z.string().trim().max(150).optional().or(z.literal("")),
  guardianPhone: z.string().trim().max(30).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(255).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "archived"]).optional(),
});

export const classSchema = z.object({
  name: z.string().trim().min(2).max(150),
  subject: z.string().trim().max(100).optional().or(z.literal("")),
  grade: z.string().trim().max(30).optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  location: z.string().trim().max(200).optional().or(z.literal("")),
  mode: z.enum(["online", "offline", "hybrid"]).optional(),
  dayOfWeek: z.number().int().min(0).max(6).nullable().optional(),
  startTime: z.string().trim().optional().or(z.literal("")),
  endTime: z.string().trim().optional().or(z.literal("")),
  maxStudents: z.number().int().min(1).max(1000).nullable().optional(),
  monthlyFee: z.number().min(0).max(10_000_000).nullable().optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export const attendanceMarkSchema = z.object({
  classId: z.string().min(1),
  date: z.string().min(1),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(["present", "absent", "late", "excused"]),
        note: z.string().trim().max(500).optional().or(z.literal("")),
      }),
    )
    .min(1)
    .max(500),
});

export const paymentSchema = z.object({
  studentId: z.string().min(1),
  classId: z.string().min(1).optional().or(z.literal("")),
  amount: z.number().positive().max(10_000_000),
  period: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Period must be in YYYY-MM format"),
  paymentDate: z.string().trim().optional().or(z.literal("")),
  method: z.enum(["cash", "bank_transfer", "card", "online", "other"]).optional(),
  status: z.enum(["paid", "partial", "pending"]).optional(),
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(5000),
  audience: z.enum(["all_students", "class", "selected_students"]),
  classId: z.string().min(1).optional().or(z.literal("")),
  studentIds: z.array(z.string()).optional(),
});
