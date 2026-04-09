import { pgTable, text, timestamp, integer, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { eventsTable } from "./events";

export const paymentStatusEnum = pgEnum("payment_status", ["pending", "paid", "failed", "refunded"]);
export const bookingStatusEnum = pgEnum("booking_status", ["active", "cancelled"]);

export const bookingsTable = pgTable("bookings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => usersTable.id),
  eventId: text("event_id").notNull().references(() => eventsTable.id),
  ticketCount: integer("ticket_count").notNull(),
  totalAmount: real("total_amount").notNull(),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("pending"),
  qrCode: text("qr_code"),
  bookingDate: timestamp("booking_date").notNull().defaultNow(),
  status: bookingStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  bookingDate: true,
  paymentStatus: true,
  status: true,
  qrCode: true,
});

export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
