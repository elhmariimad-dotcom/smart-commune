import { createInsertSchema } from "drizzle-zod";
import {
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const departmentsTable = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(),
  departmentId: integer("department_id").references(() => departmentsTable.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull().default("PLANNED"),
  priority: text("priority").notNull().default("Moyenne"),
  budget: numeric("budget", { precision: 12, scale: 2 }).notNull(),
  spent: numeric("spent", { precision: 12, scale: 2 }).notNull().default("0"),
  progress: integer("progress").notNull().default(0),
  service: text("service").notNull(),
  dueDate: date("due_date", { mode: "string" }).notNull(),
  latitude: numeric("latitude", { precision: 9, scale: 6 }),
  longitude: numeric("longitude", { precision: 9, scale: 6 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const importRunsTable = pgTable(
  "import_runs",
  {
    id: serial("id").primaryKey(),
    filename: text("filename").notNull(),
    status: text("status").notNull().default("PREVIEWED"),
    totalRows: integer("total_rows").notNull().default(0),
    validRows: integer("valid_rows").notNull().default(0),
    invalidRows: integer("invalid_rows").notNull().default(0),
    duplicateRows: integer("duplicate_rows").notNull().default(0),
    importedRows: integer("imported_rows").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    committedAt: timestamp("committed_at", { withTimezone: true }),
  },
  (table) => [
    index("import_runs_status_idx").on(table.status),
    index("import_runs_created_at_idx").on(table.createdAt),
  ],
);

export const importRowLogsTable = pgTable(
  "import_row_logs",
  {
    id: serial("id").primaryKey(),
    importRunId: integer("import_run_id")
      .notNull()
      .references(() => importRunsTable.id, { onDelete: "cascade" }),
    rowNumber: integer("row_number").notNull(),
    code: text("code"),
    status: text("status").notNull(),
    errors: text("errors").array().notNull().default([]),
    rawData: jsonb("raw_data").notNull(),
    normalizedData: jsonb("normalized_data"),
    projectId: integer("project_id").references(() => projectsTable.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("import_row_logs_run_idx").on(table.importRunId),
    index("import_row_logs_run_status_idx").on(table.importRunId, table.status),
    index("import_row_logs_code_idx").on(table.code),
  ],
);

export const suppliersTable = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const expensesTable = pgTable("expenses", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  date: date("date", { mode: "string" }).notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  projectId: integer("project_id").references(() => projectsTable.id),
  supplierId: integer("supplier_id").references(() => suppliersTable.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  registration: text("registration").notNull().unique(),
  type: text("type").notNull(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  mileage: integer("mileage").notNull().default(0),
  condition: text("condition").notNull(),
  service: text("service").notNull(),
  nextMaintenance: date("next_maintenance", { mode: "string" }).notNull(),
  status: text("status").notNull(),
});

export const documentsTable = pgTable("documents", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  title: text("title").notNull(),
  type: text("type").notNull(),
  author: text("author").notNull(),
  department: text("department").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  status: text("status").notNull(),
  signature: text("signature").notNull(),
  filePath: text("file_path"),
});

export const citizenRequestsTable = pgTable("citizen_requests", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  citizen: text("citizen").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  location: text("location").notNull(),
  priority: text("priority").notNull(),
  department: text("department").notNull(),
  status: text("status").notNull(),
  date: date("date", { mode: "string" }).notNull(),
});

export const activityLogsTable = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => usersTable.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
export const insertImportRunSchema = createInsertSchema(importRunsTable).omit({
  id: true,
  createdAt: true,
  committedAt: true,
});
export type InsertImportRun = z.infer<typeof insertImportRunSchema>;
export type ImportRun = typeof importRunsTable.$inferSelect;
export const insertImportRowLogSchema = createInsertSchema(
  importRowLogsTable,
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertImportRowLog = z.infer<typeof insertImportRowLogSchema>;
export type ImportRowLog = typeof importRowLogsTable.$inferSelect;
