import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CreateTableInput, UpdateTableInput, UpdateTableStatusInput } from "../schemas/table.schema";

export async function listTables(includeInactive = false) {
  return prisma.diningTable.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { number: "asc" },
  });
}

export async function createTable(actorId: string, input: CreateTableInput) {
  const existing = await prisma.diningTable.findUnique({
    where: { number: input.number },
  });

  if (existing) {
    throw new AppError(`La mesa #${input.number} ya existe`, 409);
  }

  if (input.code) {
    const duplicateCode = await prisma.diningTable.findUnique({ where: { code: input.code } });
    if (duplicateCode) {
      throw new AppError(`El código de mesa ${input.code} ya está en uso`, 409);
    }
  }

  const table = await prisma.diningTable.create({
    data: {
      number: input.number,
      code: input.code || `M${input.number}`,
      capacity: input.capacity ?? 4,
    },
  });

  await logAudit({
    userId: actorId,
    action: "CREAR_MESA",
    entity: "DiningTable",
    entityId: table.id,
    details: { number: table.number, code: table.code, capacity: table.capacity },
  });

  return table;
}

export async function updateTable(actorId: string, id: string, input: UpdateTableInput) {
  const existing = await prisma.diningTable.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Mesa no encontrada", 404);
  }

  if (input.code && input.code !== existing.code) {
    const duplicateCode = await prisma.diningTable.findUnique({ where: { code: input.code } });
    if (duplicateCode) {
      throw new AppError(`El código de mesa ${input.code} ya está en uso`, 409);
    }
  }

  const updated = await prisma.diningTable.update({
    where: { id },
    data: input,
  });

  await logAudit({
    userId: actorId,
    action: "ACTUALIZAR_MESA",
    entity: "DiningTable",
    entityId: updated.id,
    details: { code: updated.code, capacity: updated.capacity, isActive: updated.isActive },
  });

  return updated;
}

export async function updateTableStatus(id: string, input: UpdateTableStatusInput) {
  const existing = await prisma.diningTable.findUnique({ where: { id } });

  if (!existing || !existing.isActive) {
    throw new AppError("Mesa no encontrada", 404);
  }

  return prisma.diningTable.update({
    where: { id },
    data: { status: input.status },
  });
}
