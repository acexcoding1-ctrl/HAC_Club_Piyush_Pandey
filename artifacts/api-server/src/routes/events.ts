import { Router } from "express";
import { db, eventsTable, usersTable, bookingsTable } from "@workspace/db";
import { eq, and, gte, lte, like, or, desc, sql, count } from "drizzle-orm";
import { authenticate, requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/organizer/my-events", authenticate, requireRole("organizer", "admin"), async (req, res) => {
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
    .where(eq(eventsTable.organizerId, req.user!.id))
    .orderBy(desc(eventsTable.createdAt));
  res.json(events);
});

router.get("/organizer/stats", authenticate, requireRole("organizer", "admin"), async (req, res) => {
  const organizerId = req.user!.id;

  const events = await db.select().from(eventsTable).where(eq(eventsTable.organizerId, organizerId));
  const eventIds = events.map(e => e.id);

  const now = new Date();
  const upcomingEvents = events.filter(e => new Date(e.date) > now).length;

  let totalTicketsSold = 0;
  let totalRevenue = 0;

  if (eventIds.length > 0) {
    const bookings = await db.select().from(bookingsTable).where(
      and(
        sql`${bookingsTable.eventId} = ANY(${sql.raw(`ARRAY['${eventIds.join("','")}']::text[]`)})`,
        eq(bookingsTable.status, "active")
      )
    );
    totalTicketsSold = bookings.reduce((sum, b) => sum + b.ticketCount, 0);
    totalRevenue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  }

  const recentBookings = await db.select({
    id: bookingsTable.id,
    userId: bookingsTable.userId,
    eventId: bookingsTable.eventId,
    ticketCount: bookingsTable.ticketCount,
    totalAmount: bookingsTable.totalAmount,
    paymentStatus: bookingsTable.paymentStatus,
    qrCode: bookingsTable.qrCode,
    bookingDate: bookingsTable.bookingDate,
    status: bookingsTable.status,
    event: {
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
    },
  })
    .from(bookingsTable)
    .innerJoin(eventsTable, eq(bookingsTable.eventId, eventsTable.id))
    .innerJoin(usersTable, eq(eventsTable.organizerId, usersTable.id))
    .where(eq(eventsTable.organizerId, organizerId))
    .orderBy(desc(bookingsTable.bookingDate))
    .limit(5);

  res.json({
    totalEvents: events.length,
    totalTicketsSold,
    totalRevenue,
    upcomingEvents,
    recentBookings,
  });
});

router.get("/trending", async (_req, res) => {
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
    .where(and(eq(eventsTable.status, "approved"), gte(eventsTable.date, new Date())))
    .orderBy(sql`${eventsTable.totalSeats} - ${eventsTable.seatsAvailable} DESC`)
    .limit(6);
  res.json(events);
});

router.get("/categories", async (_req, res) => {
  const results = await db.select({
    category: eventsTable.category,
    count: count(),
  })
    .from(eventsTable)
    .where(eq(eventsTable.status, "approved"))
    .groupBy(eventsTable.category)
    .orderBy(desc(count()));
  res.json(results);
});

router.get("/", async (req, res) => {
  const { category, date, location, minPrice, maxPrice, search, status } = req.query;

  let query = db.select({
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
    .$dynamic();

  const conditions = [];

  if (status) {
    conditions.push(eq(eventsTable.status, status as "pending" | "approved" | "rejected"));
  } else {
    conditions.push(eq(eventsTable.status, "approved"));
  }

  if (category) conditions.push(eq(eventsTable.category, category as string));
  if (location) conditions.push(like(eventsTable.location, `%${location}%`));
  if (minPrice) conditions.push(gte(eventsTable.ticketPrice, Number(minPrice)));
  if (maxPrice) conditions.push(lte(eventsTable.ticketPrice, Number(maxPrice)));
  if (date) {
    const d = new Date(date as string);
    const nextDay = new Date(d);
    nextDay.setDate(nextDay.getDate() + 1);
    conditions.push(and(gte(eventsTable.date, d), lte(eventsTable.date, nextDay))!);
  }
  if (search) {
    conditions.push(or(like(eventsTable.title, `%${search}%`), like(eventsTable.description, `%${search}%`))!);
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const events = await query.orderBy(desc(eventsTable.date));
  res.json(events);
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
  const [event] = await db.select({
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
    organizer: {
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      avatarUrl: usersTable.avatarUrl,
    },
  })
    .from(eventsTable)
    .innerJoin(usersTable, eq(eventsTable.organizerId, usersTable.id))
    .where(eq(eventsTable.id, id))
    .limit(1);

  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  const [{ bookingsCount }] = await db.select({ bookingsCount: count() })
    .from(bookingsTable)
    .where(and(eq(bookingsTable.eventId, id), eq(bookingsTable.status, "active")));

  res.json({ ...event, bookingsCount });
});

router.post("/", authenticate, requireRole("organizer", "admin"), async (req, res) => {
  const { title, description, category, date, location, latitude, longitude, ticketPrice, totalSeats, imageUrl } = req.body;

  if (!title || !description || !category || !date || !location || ticketPrice == null || !totalSeats) {
    res.status(400).json({ message: "Missing required fields" });
    return;
  }

  const [event] = await db.insert(eventsTable).values({
    title,
    description,
    category,
    date: new Date(date),
    location,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    ticketPrice: Number(ticketPrice),
    totalSeats: Number(totalSeats),
    seatsAvailable: Number(totalSeats),
    organizerId: req.user!.id,
    imageUrl: imageUrl ?? null,
    status: "pending",
  }).returning();

  const [organizer] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);

  res.status(201).json({ ...event, organizerName: organizer.name });
});

router.put("/:id", authenticate, requireRole("organizer", "admin"), async (req, res) => {
  const { id } = req.params;
  const { title, description, category, date, location, latitude, longitude, ticketPrice, totalSeats, imageUrl } = req.body;

  const [existing] = await db.select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (existing.organizerId !== req.user!.id && req.user!.role !== "admin") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  const [updated] = await db.update(eventsTable).set({
    title: title ?? existing.title,
    description: description ?? existing.description,
    category: category ?? existing.category,
    date: date ? new Date(date) : existing.date,
    location: location ?? existing.location,
    latitude: latitude ?? existing.latitude,
    longitude: longitude ?? existing.longitude,
    ticketPrice: ticketPrice != null ? Number(ticketPrice) : existing.ticketPrice,
    totalSeats: totalSeats != null ? Number(totalSeats) : existing.totalSeats,
    imageUrl: imageUrl !== undefined ? imageUrl : existing.imageUrl,
    updatedAt: new Date(),
  }).where(eq(eventsTable.id, id)).returning();

  const [organizer] = await db.select().from(usersTable).where(eq(usersTable.id, updated.organizerId)).limit(1);
  res.json({ ...updated, organizerName: organizer.name });
});

router.delete("/:id", authenticate, requireRole("organizer", "admin"), async (req, res) => {
  const { id } = req.params;
  const [existing] = await db.select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (existing.organizerId !== req.user!.id && req.user!.role !== "admin") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  await db.delete(eventsTable).where(eq(eventsTable.id, id));
  res.json({ message: "Event deleted", success: true });
});

export default router;
