import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.put("/profile", authenticate, async (req, res) => {
  const { name, avatarUrl } = req.body;

  const [updated] = await db.update(usersTable).set({
    name: name ?? undefined,
    avatarUrl: avatarUrl !== undefined ? avatarUrl : undefined,
    updatedAt: new Date(),
  }).where(eq(usersTable.id, req.user!.id)).returning();

  res.json({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: updated.role,
    createdAt: updated.createdAt,
    avatarUrl: updated.avatarUrl,
  });
});

export default router;
