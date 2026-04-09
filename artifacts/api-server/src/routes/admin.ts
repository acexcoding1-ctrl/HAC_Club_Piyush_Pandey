import { Router } from "express";
import { db, eventsTable, usersTable, bookingsTable } from "@workspace/db";
import { eq, desc, count, sum, sql } from "drizzle-orm";
import { authenticate, requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/events", authenticate, requireRole("admin"), async (_req, res) => {
  const events = await db.select({
    id: eventsTable.id,
    title: eventsTable.title,
    description: eventsTable.description,
    category: eventsTable.category,
    date: eventsTable.date,
    location: eventsTable.location,
    latitude: eventsTable.latitude,
    longitude: eventsTable.longitude,
    ticketPrice: eventsTable.ticketPrice,
    totalSeats: eventsTable.totalSeats,
    seatsAvailable: eventsTable.seatsAvailable,
    organizerId: eventsTable.organizerId,
    organizerName: usersTable.name,
    imageUrl: eventsTable.imageUrl,
    status: eventsTable.status,
    createdAt: eventsTable.createdAt,
  })
    .from(eventsTable)
    .innerJoin(usersTable, eq(eventsTable.organizerId, usersTable.id))
    .orderBy(desc(eventsTable.createdAt));
  res.json(events);
});

router.put("/events/:id/approve", authenticate, requireRole("admin"), async (req, res) => {
  const { id } = req.params;
  const { status, reason } = req.body;

  if (!status || !["approved", "rejected"].includes(status)) {
    res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
    return;
  }

  const [existing] = await db.select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  const [updated] = await db.update(eventsTable).set({
    status,
    rejectionReason: reason ?? null,
    updatedAt: new Date(),
  }).where(eq(eventsTable.id, id)).returning();

  const [organizer] = await db.select().from(usersTable).where(eq(usersTable.id, updated.organizerId)).limit(1);
  res.json({ ...updated, organizerName: organizer.name });
});

router.get("/users", authenticate, requireRole("admin"), async (_req, res) => {
  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    email: usersTable.email,
    role: usersTable.role,
    createdAt: usersTable.createdAt,
    avatarUrl: usersTable.avatarUrl,
  })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt));
  res.json(users);
});

router.get("/analytics", authenticate, requireRole("admin"), async (_req, res) => {
  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalEvents }] = await db.select({ totalEvents: count() }).from(eventsTable);
  const [{ totalBookings }] = await db.select({ totalBookings: count() }).from(bookingsTable).where(eq(bookingsTable.status, "active"));
  const [{ totalRevenue }] = await db.select({ totalRevenue: sum(bookingsTable.totalAmount) }).from(bookingsTable).where(eq(bookingsTable.status, "active"));

  const eventsByCategory = await db.select({
    category: eventsTable.category,
    count: count(),
  })
    .from(eventsTable)
    .where(eq(eventsTable.status, "approved"))
    .groupBy(eventsTable.category)
    .orderBy(desc(count()));

  const recentActivity = await db.select({
    type: sql<"booking">`'booking'`,
    description: sql<string>`'New booking: ' || ${usersTable.name} || ' booked tickets'`,
    createdAt: bookingsTable.bookingDate,
  })
    .from(bookingsTable)
    .innerJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .orderBy(desc(bookingsTable.bookingDate))
    .limit(10);

  const monthlyBookings = await db.select({
    month: sql<string>`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`,
    count: count(),
    revenue: sum(bookingsTable.totalAmount),
  })
    .from(bookingsTable)
    .where(eq(bookingsTable.status, "active"))
    .groupBy(sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`);

  res.json({
    totalUsers,
    totalEvents,
    totalBookings,
    totalRevenue: Number(totalRevenue ?? 0),
    eventsByCategory,
    recentActivity,
    monthlyBookings: monthlyBookings.map(m => ({
      month: m.month,
      count: m.count,
      revenue: Number(m.revenue ?? 0),
    })),
  });
});

export default router;
