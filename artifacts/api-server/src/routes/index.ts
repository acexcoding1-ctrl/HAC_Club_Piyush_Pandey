import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import eventsRouter from "./events.js";
import bookingsRouter from "./bookings.js";
import adminRouter from "./admin.js";
import usersRouter from "./users.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/events", eventsRouter);
router.use("/bookings", bookingsRouter);
router.use("/admin", adminRouter);
router.use("/users", usersRouter);

export default router;
