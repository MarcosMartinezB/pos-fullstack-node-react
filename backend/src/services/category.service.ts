import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CreateCategoryInput, UpdateCategoryInput } from "../schemas/category.schema";

export async function listCategories(includeInactive = false) {
  return prisma.category.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(actorId: string, input: CreateCategoryInput) {
  const existing = await prisma.category.findUnique({
    where: { name: input.name },
  });

  if (existing) {
    throw new AppError("Ya existe una categoría con ese nombre", 409);
  }

  const category = await prisma.category.create({
    data: { name: input.name },
  });

  await logAudit({
    userId: actorId,
    action: "CREAR_CATEGORIA",
    entity: "Category",
    entityId: category.id,
    details: { name: category.name },
  });

  return category;
}

export async function updateCategory(actorId: string, id: string, input: UpdateCategoryInput) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Categoría no encontrada", 404);
  }

  if (input.name && input.name !== existing.name) {
    const duplicate = await prisma.category.findUnique({ where: { name: input.name } });
    if (duplicate) {
      throw new AppError("Ya existe una categoría con ese nombre", 409);
    }
  }

  const updated = await prisma.category.update({
    where: { id },
    data: input,
  });

  await logAudit({
    userId: actorId,
    action: "ACTUALIZAR_CATEGORIA",
    entity: "Category",
    entityId: updated.id,
    details: { name: updated.name, isActive: updated.isActive },
  });

  return updated;
}
