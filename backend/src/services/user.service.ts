import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CreateUserInput, UpdateUserInput } from "../schemas/user.schema";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
};

export async function listUsers() {
  return prisma.user.findMany({
    select: userSelect,
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

export async function listActiveStaff() {
  return prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });
}

export async function createUserByAdmin(actorId: string, input: CreateUserInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError("El correo electrónico ya está registrado", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    },
    select: userSelect,
  });

  await logAudit({
    userId: actorId,
    action: "CREAR_USUARIO",
    entity: "User",
    entityId: user.id,
    details: { email: user.email, role: user.role },
  });

  return user;
}

const PROTECTED_DEMO_EMAILS = new Set([
  "admin@safari-pos.cl",
  "cajero@safari-pos.cl",
  "mesero@safari-pos.cl",
  "cocinero@safari-pos.cl",
]);

export async function updateUserByAdmin(actorId: string, userId: string, input: UpdateUserInput) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    throw new AppError("Usuario no encontrado", 404);
  }

  if (PROTECTED_DEMO_EMAILS.has(existing.email)) {
    throw new AppError("Las cuentas demo protegidas no pueden modificarse ni desactivarse", 403);
  }

  if (actorId === userId && input.isActive === false) {
    throw new AppError("No puedes desactivar tu propia cuenta", 409);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: input,
    select: userSelect,
  });

  await logAudit({
    userId: actorId,
    action: "ACTUALIZAR_USUARIO",
    entity: "User",
    entityId: updated.id,
    details: { role: updated.role, isActive: updated.isActive },
  });

  return updated;
}
