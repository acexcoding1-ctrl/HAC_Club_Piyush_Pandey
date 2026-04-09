import { Router } from "express";
import { db, bookingsTable, eventsTable, usersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";
import QRCode from "qrcode";

const router = Router();

router.post("/", authenticate, async (req, res) => {
  const { eventId, ticketCount } = req.body;

  if (!eventId || !ticketCount) {
    res.status(400).json({ message: "eventId and ticketCount are required" });
    return;
  }

  const count = Number(ticketCount);
  if (count < 1) {
    res.status(400).json({ message: "Ticket count must be at least 1" });
    return;
  }

  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, eventId)).limit(1);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (event.status !== "approved") {
    res.status(400).json({ message: "Event is not available for booking" });
    return;
  }
  if (event.seatsAvailable < count) {
    res.status(400).json({ message: "Not enough seats available" });
    return;
  }

  const totalAmount = event.ticketPrice * count;

  const bookingData = {
    bookingId: crypto.randomUUID(),
    eventId,
    userId: req.user!.id,
    ticketCount: count,
    totalAmount,
    eventTitle: event.title,
    eventDate: event.date,
    eventLocation: event.location,
  };
  const qrCode = await QRCode.toDataURL(JSON.stringify(bookingData));

  const [booking] = await db.insert(bookingsTable).values({
    userId: req.user!.id,
    eventId,
    ticketCount: count,
    totalAmount,
    paymentStatus: "paid",
    qrCode,
    status: "active",
  }).returning();

  await db.update(eventsTable).set({
    seatsAvailable: event.seatsAvailable - count,
    updatedAt: new Date(),
  }).where(eq(eventsTable.id, eventId));

  res.status(201).json(booking);
});

router.get("/user", authenticate, async (req, res) => {
  const bookings = await db.select({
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
    .where(eq(bookingsTable.userId, req.user!.id))
    .orderBy(desc(bookingsTable.bookingDate));

  res.json(bookings);
});

router.get("/event/:eventId", authenticate, async (req, res) => {
  const { eventId } = req.params;

  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, eventId)).limit(1);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (event.organizerId !== req.user!.id && req.user!.role !== "admin") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  const bookings = await db.select({
    id: bookingsTable.id,
    userId: bookingsTable.userId,
    eventId: bookingsTable.eventId,
    ticketCount: bookingsTable.ticketCount,
    totalAmount: bookingsTable.totalAmount,
    paymentStatus: bookingsTable.paymentStatus,
    qrCode: bookingsTable.qrCode,
    bookingDate: bookingsTable.bookingDate,
    status: bookingsTable.status,
    user: {
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      avatarUrl: usersTable.avatarUrl,
    },
  })
    .from(bookingsTable)
    .innerJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .where(eq(bookingsTable.eventId, eventId))
    .orderBy(desc(bookingsTable.bookingDate));

  res.json(bookings);
});

router.get("/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  const [booking] = await db.select({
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
    .where(eq(bookingsTable.id, id))
    .limit(1);

  if (!booking) {
    res.status(404).json({ message: "Booking not found" });
    return;
  }
  if (booking.userId !== req.user!.id && req.user!.role !== "admin") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  res.json(booking);
});

router.delete("/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id)).limit(1);
  if (!booking) {
    res.status(404).json({ message: "Booking not found" });
    return;
  }
  if (booking.userId !== req.user!.id && req.user!.role !== "admin") {
    res.status(403).json({ message: "Forbidden" });
    return;
  }
  if (booking.status === "cancelled") {
    res.status(400).json({ message: "Booking is already cancelled" });
    return;
  }

  await db.update(bookingsTable).set({
    status: "cancelled",
    paymentStatus: "refunded",
    updatedAt: new Date(),
  }).where(eq(bookingsTable.id, id));

  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, booking.eventId)).limit(1);
  if (event) {
    await db.update(eventsTable).set({
      seatsAvailable: event.seatsAvailable + booking.ticketCount,
      updatedAt: new Date(),
    }).where(eq(eventsTable.id, booking.eventId));
  }

  res.json({ message: "Booking cancelled", success: true });
});

export default router;
