import { Router } from "express";
import { prisma } from "../db.js";
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../security.js";
import {
  createBusinessSchema,
  loginSchema,
  registrationSchema,
  createBranchSchema,
} from "../validation.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const result = registrationSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Please check the registration fields.",
      fields: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const { businessName, name, email, password } = result.data;
  const passwordHash = await hashPassword(password);

  const user = await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: { name: businessName },
    });

    const createdUser = await tx.user.create({
      data: { name, email, passwordHash },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    await tx.businessMembership.create({
      data: {
        userId: createdUser.id,
        businessId: business.id,
        role: "OWNER",
      },
    });

    return { ...createdUser, role: "OWNER", businessId: business.id };
  });

  return res.status(201).json({ user });
});

authRouter.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Enter a valid email and password.",
    });
  }

  const { email, password } = result.data;
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      active: true,
      passwordHash: true,
    },
  });

  if (
    !user ||
    !user.active ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    return res.status(401).json({
      error: "Invalid email or password.",
    });
  }

  const { token, tokenHash } = createSessionToken();
  const sessionDurationMs = 8 * 60 * 60 * 1000;

  await prisma.session.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt: new Date(Date.now() + sessionDurationMs),
    },
  });

  res.cookie("ibms_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionDurationMs,
  });

  return res.json({
    user: { id: user.id, name: user.name, email: user.email },
  });
});

export async function requireSession(req, res, next) {
  const sessionCookie = (req.headers.cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("ibms_session="));

  const token = sessionCookie?.slice("ibms_session=".length);

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(401).json({ error: "Please sign in." });
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: { id: true, name: true, email: true, active: true },
      },
    },
  });

  if (!session || session.expiresAt <= new Date() || !session.user.active) {
    return res.status(401).json({ error: "Please sign in." });
  }

  req.user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };

  return next();
}

authRouter.get("/me", requireSession, async (req, res) => {
  const memberships = await prisma.businessMembership.findMany({
    where: { userId: req.user.id, active: true },
    select: {
      role: true,
      business: { select: { id: true, name: true } },
    },
  });

  return res.json({ user: req.user, memberships });
});

authRouter.post("/businesses", requireSession, async (req, res) => {
  const result = createBusinessSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Enter a business name between 1 and 120 characters.",
    });
  }

  const membership = await prisma.$transaction(async (tx) => {
    const existingOwnership = await tx.businessMembership.findFirst({
      where: { userId: req.user.id, role: "OWNER", active: true },
      select: { userId: true },
    });

    if (!existingOwnership) {
      return null;
    }

    const business = await tx.business.create({
      data: { name: result.data.name },
    });

    return tx.businessMembership.create({
      data: {
        userId: req.user.id,
        businessId: business.id,
        role: "OWNER",
      },
      select: {
        role: true,
        business: { select: { id: true, name: true } },
      },
    });
  });

  if (!membership) {
    return res.status(403).json({
      error: "Only active business owners can add another business.",
    });
  }

  return res.status(201).json({ membership });
});

authRouter.post(
  "/businesses/:businessId/branches",
  requireSession,
  async (req, res) => {
    const result = createBranchSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: "Enter a branch name between 1 and 120 characters.",
      });
    }

    const { businessId } = req.params;

    const branch = await prisma.$transaction(async (tx) => {
      const membership = await tx.businessMembership.findFirst({
        where: {
          userId: req.user.id,
          businessId,
          active: true,
          role: { in: ["OWNER", "ADMIN"] },
        },
        select: { userId: true },
      });

      if (!membership) {
        return null;
      }

      return tx.branch.create({
        data: { name: result.data.name, businessId },
        select: { id: true, name: true, businessId: true },
      });
    });

    if (!branch) {
      return res.status(403).json({
        error:
          "You do not have permission to create branches for this business.",
      });
    }

    return res.status(201).json({ branch });
  },
);
