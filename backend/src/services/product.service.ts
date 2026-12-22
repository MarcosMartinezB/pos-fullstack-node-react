import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CreateProductInput, UpdateProductInput } from "../schemas/product.schema";

interface ProductFilters {
  categoryId?: string;
  onlyAvailable?: boolean;
}

export async function listProducts(filters: ProductFilters) {
  return prisma.product.findMany({
    where: {
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.onlyAvailable ? { isAvailable: true } : {}),
    },
    include: {
      category: {
        select: { id: true, name: true },
      },
    },
    orderBy: { name: "asc" },
  });
}

export async function createProduct(actorId: string, input: CreateProductInput) {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
  });

  if (!category) {
    throw new AppError("La categoría indicada no existe", 404);
  }

  const normalizedBarcode = input.barcode && input.barcode.length > 0 ? input.barcode : null;

  if (normalizedBarcode) {
    const existingBarcode = await prisma.product.findUnique({
      where: { barcode: normalizedBarcode },
    });
    if (existingBarcode) {
      throw new AppError("Ya existe un producto con ese código de barras", 409);
    }
  }

  const productType = input.productType ?? (input.requiresKitchen === false ? "TERMINADO" : "ELABORACION_PROPIA");
  const requiresKitchen = input.requiresKitchen ?? productType === "ELABORACION_PROPIA";

  const product = await prisma.product.create({
    data: {
      name: input.name,
      barcode: normalizedBarcode,
      description: input.description,
      price: input.price,
      productType,
      requiresKitchen,
      categoryId: input.categoryId,
    },
    include: {
      category: {
        select: { id: true, name: true },
      },
    },
  });

  await logAudit({
    userId: actorId,
    action: "CREAR_PRODUCTO",
    entity: "Product",
    entityId: product.id,
    details: { name: product.name, price: product.price, barcode: product.barcode },
  });

  return product;
}

export async function updateProduct(actorId: string, id: string, input: UpdateProductInput) {
  const existing = await prisma.product.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError("Producto no encontrado", 404);
  }

  if (input.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
    });
    if (!category) {
      throw new AppError("La categoría indicada no existe", 404);
    }
  }

  let barcodeUpdate: string | null | undefined = undefined;
  if (input.barcode !== undefined) {
    barcodeUpdate = input.barcode.length > 0 ? input.barcode : null;
    if (barcodeUpdate && barcodeUpdate !== existing.barcode) {
      const duplicate = await prisma.product.findUnique({ where: { barcode: barcodeUpdate } });
      if (duplicate) {
        throw new AppError("Ya existe un producto con ese código de barras", 409);
      }
    }
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(barcodeUpdate !== undefined ? { barcode: barcodeUpdate } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.productType !== undefined ? { productType: input.productType } : {}),
      ...(input.requiresKitchen !== undefined ? { requiresKitchen: input.requiresKitchen } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
    },
    include: {
      category: {
        select: { id: true, name: true },
      },
    },
  });

  await logAudit({
    userId: actorId,
    action: "ACTUALIZAR_PRODUCTO",
    entity: "Product",
    entityId: updated.id,
    details: { name: updated.name, price: updated.price, isAvailable: updated.isAvailable },
  });

  return updated;
}
