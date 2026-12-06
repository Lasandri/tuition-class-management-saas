import {
  pgTable,
  text,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  date,
  time,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ============ ENUMS ============
export const userRoleEnum = pgEnum("user_role", [
  "super_admin",
  "institute_admin",
  "teacher",
  "student",
  "parent",
  "staff",
]);

export const userStatusEnum = pgEnum("user_status", [
  "active",
  "suspended",
  "pending_verification",
]);

export const genderEnum = pgEnum("gender", ["male", "female", "other", "unspecified"]);

export const studentStatusEnum = pgEnum("student_status", ["active", "inactive", "archived"]);

export const classModeEnum = pgEnum("class_mode", ["online", "offline", "hybrid"]);

export const classStatusEnum = pgEnum("class_status", ["active", "archived"]);

export const attendanceStatusEnum = pgEnum("attendance_status", ["present", "absent", "late", "excused"]);

export const paymentMethodEnum = pgEnum("payment_method", ["cash", "bank_transfer", "card", "online", "other"]);

export const paymentStatusEnum = pgEnum("payment_status", ["paid", "partial", "pending"]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
]);

export const subscriptionPaymentStatusEnum = pgEnum("subscription_payment_status", [
  "pending",
  "verified",
  "rejected",
]);

export const announcementAudienceEnum = pgEnum("announcement_audience", [
  "all_students",
  "class",
  "selected_students",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "announcement",
  "payment_reminder",
  "payment_confirmation",
  "attendance_update",
  "class_reminder",
  "subscription_expiry",
  "security_alert",
  "system",
]);

// ============ TENANTS: INSTITUTES ============
export const institutes = pgTable("institutes", {
  id: varchar("id", { length: 26 }).primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 30 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ============ USERS ============
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    role: userRoleEnum("role").notNull(),
    status: userStatusEnum("status").notNull().default("active"),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 30 }),
    passwordHash: text("password_hash").notNull(),
    instituteId: varchar("institute_id", { length: 26 }).references(() => institutes.id, {
      onDelete: "set null",
    }),
    // Owning tenant for teacher-owned data (a teacher owns their own students/classes).
    // For teacher/institute_admin users this equals their own id; for staff/student/parent it
    // points at the teacher or institute they belong to, used for fast row filtering.
    ownerTeacherId: varchar("owner_teacher_id", { length: 26 }),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email), index("users_role_idx").on(t.role)],
);

// ============ SESSIONS ============
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    userId: varchar("user_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent"),
    ipAddress: varchar("ip_address", { length: 64 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("sessions_token_hash_unique").on(t.tokenHash), index("sessions_user_idx").on(t.userId)],
);

// ============ PASSWORD RESETS ============
export const passwordResets = pgTable(
  "password_resets",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    userId: varchar("user_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("password_resets_token_hash_unique").on(t.tokenHash)],
);

// ============ TEACHERS (profile extension) ============
export const teacherProfiles = pgTable("teacher_profiles", {
  userId: varchar("user_id", { length: 26 })
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio"),
  subjectsTaught: varchar("subjects_taught", { length: 300 }),
  businessName: varchar("business_name", { length: 150 }),
  address: text("address"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ============ STUDENTS ============
// A "student" record is owned by a teacher (tenant). It may optionally be linked to a
// login-enabled user account (students/parents) via userId.
export const students = pgTable(
  "students",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 26 }).references(() => users.id, { onDelete: "set null" }),
    studentCode: varchar("student_code", { length: 20 }).notNull(),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    dateOfBirth: date("date_of_birth"),
    gender: genderEnum("gender").default("unspecified"),
    school: varchar("school", { length: 150 }),
    grade: varchar("grade", { length: 30 }),
    guardianName: varchar("guardian_name", { length: 150 }),
    guardianPhone: varchar("guardian_phone", { length: 30 }),
    phone: varchar("phone", { length: 30 }),
    email: varchar("email", { length: 255 }),
    address: text("address"),
    notes: text("notes"),
    status: studentStatusEnum("status").notNull().default("active"),
    enrollmentDate: date("enrollment_date").notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("students_teacher_code_unique").on(t.teacherId, t.studentCode),
    index("students_teacher_idx").on(t.teacherId),
    index("students_name_idx").on(t.fullName),
  ],
);

// ============ PARENT <-> STUDENT LINKS ============
export const parentStudents = pgTable(
  "parent_students",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    parentUserId: varchar("parent_user_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: varchar("student_id", { length: 26 })
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("parent_student_unique").on(t.parentUserId, t.studentId)],
);

// ============ CLASSES ============
export const classes = pgTable(
  "classes",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 150 }).notNull(),
    subject: varchar("subject", { length: 100 }),
    grade: varchar("grade", { length: 30 }),
    description: text("description"),
    location: varchar("location", { length: 200 }),
    mode: classModeEnum("mode").notNull().default("offline"),
    dayOfWeek: integer("day_of_week"), // 0=Sunday .. 6=Saturday
    startTime: time("start_time"),
    endTime: time("end_time"),
    maxStudents: integer("max_students"),
    monthlyFee: numeric("monthly_fee", { precision: 10, scale: 2 }),
    status: classStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("classes_teacher_idx").on(t.teacherId)],
);

// ============ CLASS <-> STUDENTS ============
export const classStudents = pgTable(
  "class_students",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    classId: varchar("class_id", { length: 26 })
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: varchar("student_id", { length: 26 })
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("class_student_unique").on(t.classId, t.studentId)],
);

// ============ ATTENDANCE ============
export const attendance = pgTable(
  "attendance",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    classId: varchar("class_id", { length: 26 })
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: varchar("student_id", { length: 26 })
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    status: attendanceStatusEnum("status").notNull(),
    note: text("note"),
    markedBy: varchar("marked_by", { length: 26 }).references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // The core anti-duplicate-record safeguard: one attendance row per student/class/date.
    uniqueIndex("attendance_class_student_date_unique").on(t.classId, t.studentId, t.date),
    index("attendance_teacher_date_idx").on(t.teacherId, t.date),
    index("attendance_student_idx").on(t.studentId),
  ],
);

// ============ PAYMENTS ============
export const payments = pgTable(
  "payments",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: varchar("student_id", { length: 26 })
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    classId: varchar("class_id", { length: 26 }).references(() => classes.id, { onDelete: "set null" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    period: varchar("period", { length: 7 }).notNull(), // "YYYY-MM"
    paymentDate: date("payment_date").notNull().defaultNow(),
    method: paymentMethodEnum("method").notNull().default("cash"),
    status: paymentStatusEnum("status").notNull().default("paid"),
    reference: varchar("reference", { length: 100 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Prevent accidental double-recording of the same student's payment for the same period.
    // Note: a plain unique index on (studentId, classId, period) would NOT reliably prevent
    // duplicates because SQL treats NULL classId values as distinct from each other. Since a
    // payment isn't always tied to one specific class, we key uniqueness on (studentId, period).
    uniqueIndex("payments_student_period_unique").on(t.studentId, t.period),
    index("payments_teacher_idx").on(t.teacherId),
    index("payments_student_idx").on(t.studentId),
  ],
);

// ============ SUBSCRIPTION PLANS (reference data) ============
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id", { length: 26 }).primaryKey(),
  code: varchar("code", { length: 30 }).notNull(),
  name: varchar("name", { length: 60 }).notNull(),
  priceMonthlyLkr: numeric("price_monthly_lkr", { precision: 10, scale: 2 }).notNull(),
  priceYearlyLkr: numeric("price_yearly_lkr", { precision: 10, scale: 2 }).notNull(),
  maxStudents: integer("max_students").notNull(),
  maxClasses: integer("max_classes").notNull(),
  features: text("features").notNull(), // JSON-encoded string list
  isActive: boolean("is_active").notNull().default(true),
}, (t) => [uniqueIndex("subscription_plans_code_unique").on(t.code)]);

// ============ SUBSCRIPTIONS ============
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: varchar("plan_id", { length: 26 })
      .notNull()
      .references(() => subscriptionPlans.id),
    status: subscriptionStatusEnum("status").notNull().default("trialing"),
    billingCycle: varchar("billing_cycle", { length: 10 }).notNull().default("monthly"), // monthly | yearly
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true }).notNull().defaultNow(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }).notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("subscriptions_teacher_unique").on(t.teacherId)],
);

// ============ SUBSCRIPTION PAYMENTS (manual verification model for LK) ============
export const subscriptionPayments = pgTable(
  "subscription_payments",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: varchar("plan_id", { length: 26 })
      .notNull()
      .references(() => subscriptionPlans.id),
    billingCycle: varchar("billing_cycle", { length: 10 }).notNull().default("monthly"),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    method: varchar("method", { length: 30 }).notNull().default("bank_transfer"),
    referenceNote: text("reference_note"),
    slipUrl: text("slip_url"),
    status: subscriptionPaymentStatusEnum("status").notNull().default("pending"),
    verifiedBy: varchar("verified_by", { length: 26 }).references(() => users.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    idempotencyKey: varchar("idempotency_key", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("subscription_payments_teacher_idx").on(t.teacherId),
    uniqueIndex("subscription_payments_idempotency_unique").on(t.idempotencyKey),
  ],
);

// ============ ANNOUNCEMENTS ============
export const announcements = pgTable(
  "announcements",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    teacherId: varchar("teacher_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    classId: varchar("class_id", { length: 26 }).references(() => classes.id, { onDelete: "cascade" }),
    audience: announcementAudienceEnum("audience").notNull().default("all_students"),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("announcements_teacher_idx").on(t.teacherId)],
);

export const announcementRecipients = pgTable(
  "announcement_recipients",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    announcementId: varchar("announcement_id", { length: 26 })
      .notNull()
      .references(() => announcements.id, { onDelete: "cascade" }),
    studentId: varchar("student_id", { length: 26 })
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("announcement_recipient_unique").on(t.announcementId, t.studentId)],
);

// ============ NOTIFICATIONS (in-app) ============
export const notifications = pgTable(
  "notifications",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    userId: varchar("user_id", { length: 26 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.readAt)],
);

// ============ AUDIT LOGS ============
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    actorUserId: varchar("actor_user_id", { length: 26 }).references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 50 }),
    entityId: varchar("entity_id", { length: 26 }),
    metadata: text("metadata"),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_actor_idx").on(t.actorUserId), index("audit_logs_created_idx").on(t.createdAt)],
);

// ============ RATE LIMIT TRACKING ============
export const rateLimitHits = pgTable(
  "rate_limit_hits",
  {
    id: varchar("id", { length: 26 }).primaryKey(),
    bucketKey: varchar("bucket_key", { length: 150 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_limit_bucket_idx").on(t.bucketKey, t.createdAt)],
);


