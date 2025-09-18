import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table with role-based access
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: varchar("role", { enum: ["donor", "hospital", "admin"] }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").default(sql`now()`),
  updatedAt: timestamp("updated_at").default(sql`now()`),
});

// Donors table
export const donors = pgTable("donors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  bloodType: varchar("blood_type", { 
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] 
  }).notNull(),
  age: integer("age").notNull(),
  location: json("location").$type<{ lat: number; lng: number; address: string }>().notNull(),
  lastDonationDate: timestamp("last_donation_date"),
  totalDonations: integer("total_donations").default(0),
  isEligible: boolean("is_eligible").default(true),
  notificationPreferences: json("notification_preferences").$type<{
    email: boolean;
    sms: boolean;
    push: boolean;
  }>().default({ email: true, sms: true, push: true }),
});

// Hospitals table
export const hospitals = pgTable("hospitals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  name: text("name").notNull(),
  licenseNumber: text("license_number").notNull().unique(),
  contactPerson: text("contact_person").notNull(),
  address: text("address").notNull(),
  location: json("location").$type<{ lat: number; lng: number }>().notNull(),
  isVerified: boolean("is_verified").default(false),
});

// Blood requests/alerts
export const bloodRequests = pgTable("blood_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  hospitalId: varchar("hospital_id").references(() => hospitals.id),
  bloodType: varchar("blood_type", { 
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] 
  }).notNull(),
  unitsRequired: integer("units_required").notNull(),
  unitsReceived: integer("units_received").default(0),
  priority: varchar("priority", { enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] }).notNull(),
  details: text("details"),
  status: varchar("status", { enum: ["ACTIVE", "FULFILLED", "CANCELLED"] }).default("ACTIVE"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
  updatedAt: timestamp("updated_at").default(sql`now()`),
});

// Donor responses to blood requests
export const donorResponses = pgTable("donor_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requestId: varchar("request_id").references(() => bloodRequests.id),
  donorId: varchar("donor_id").references(() => donors.id),
  response: varchar("response", { enum: ["ACCEPTED", "DECLINED"] }).notNull(),
  message: text("message"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Blood inventory
export const bloodInventory = pgTable("blood_inventory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  hospitalId: varchar("hospital_id").references(() => hospitals.id),
  bloodType: varchar("blood_type", { 
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] 
  }).notNull(),
  unitsAvailable: integer("units_available").default(0),
  minimumThreshold: integer("minimum_threshold").default(5),
  lastUpdated: timestamp("last_updated").default(sql`now()`),
});

// Donation history
export const donations = pgTable("donations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  donorId: varchar("donor_id").references(() => donors.id),
  hospitalId: varchar("hospital_id").references(() => hospitals.id),
  requestId: varchar("request_id").references(() => bloodRequests.id),
  bloodType: varchar("blood_type", { 
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] 
  }).notNull(),
  units: integer("units").default(1),
  donationDate: timestamp("donation_date").default(sql`now()`),
  status: varchar("status", { enum: ["COMPLETED", "SCHEDULED", "CANCELLED"] }).default("COMPLETED"),
});

// Inter-hospital requests
export const interHospitalRequests = pgTable("inter_hospital_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requestingHospitalId: varchar("requesting_hospital_id").references(() => hospitals.id),
  providingHospitalId: varchar("providing_hospital_id").references(() => hospitals.id),
  bloodType: varchar("blood_type", { 
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] 
  }).notNull(),
  unitsRequested: integer("units_requested").notNull(),
  priority: varchar("priority", { enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] }).notNull(),
  status: varchar("status", { enum: ["PENDING", "APPROVED", "REJECTED", "FULFILLED"] }).default("PENDING"),
  createdAt: timestamp("created_at").default(sql`now()`),
  respondedAt: timestamp("responded_at"),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDonorSchema = createInsertSchema(donors).omit({
  id: true,
  userId: true,
});

export const insertHospitalSchema = createInsertSchema(hospitals).omit({
  id: true,
  userId: true,
});

export const insertBloodRequestSchema = createInsertSchema(bloodRequests).omit({
  id: true,
  unitsReceived: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDonorResponseSchema = createInsertSchema(donorResponses).omit({
  id: true,
  createdAt: true,
});

export const insertBloodInventorySchema = createInsertSchema(bloodInventory).omit({
  id: true,
  lastUpdated: true,
});

export const insertDonationSchema = createInsertSchema(donations).omit({
  id: true,
  donationDate: true,
});

export const insertInterHospitalRequestSchema = createInsertSchema(interHospitalRequests).omit({
  id: true,
  createdAt: true,
  respondedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertDonor = z.infer<typeof insertDonorSchema>;
export type Donor = typeof donors.$inferSelect;
export type InsertHospital = z.infer<typeof insertHospitalSchema>;
export type Hospital = typeof hospitals.$inferSelect;
export type InsertBloodRequest = z.infer<typeof insertBloodRequestSchema>;
export type BloodRequest = typeof bloodRequests.$inferSelect;
export type InsertDonorResponse = z.infer<typeof insertDonorResponseSchema>;
export type DonorResponse = typeof donorResponses.$inferSelect;
export type InsertBloodInventory = z.infer<typeof insertBloodInventorySchema>;
export type BloodInventory = typeof bloodInventory.$inferSelect;
export type InsertDonation = z.infer<typeof insertDonationSchema>;
export type Donation = typeof donations.$inferSelect;
export type InsertInterHospitalRequest = z.infer<typeof insertInterHospitalRequestSchema>;
export type InterHospitalRequest = typeof interHospitalRequests.$inferSelect;

// Extended types for frontend
export type UserWithProfile = User & {
  donor?: Donor;
  hospital?: Hospital;
};

export type BloodRequestWithHospital = BloodRequest & {
  hospital: Hospital;
  donorResponses: DonorResponse[];
};

export type DonationWithDetails = Donation & {
  hospital: Hospital;
  request?: BloodRequest;
};
