import { OrderStatus, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CreateOrderInput, PayOrderInput, UpdateOrderStatusInput } from "../schemas/order.schema";

interface OrderFilters {
  status?: OrderStatus;
  kitchen?: boolean;
}

const orderInclude = {
  user: { select: { id: true, name: true, role: true } },
  consumedBy: { select: { id: true, name: true, role: true } },
  table: { select: { id: true, number: true, code: true, status: true } },
  items: {
    include: {
      product: { select: { id: true, name: true, barcode: true, productType: true, requiresKitchen: true } },
    },
  },
};

export async function listOrders(filters: OrderFilters) {
  return prisma.order.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.kitchen ? { status: { in: ["PENDING", "IN_KITCHEN"] } } : {}),
    },
    include: orderInclude,
    orderBy: { createdAt: filters.kitchen ? "asc" : "desc" },
  });
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  const openShift = await prisma.cashShift.findFirst({
    where: { status: "OPEN" },
  });

  if (!openShift) {
    throw new AppError("Debe haber una jornada de caja abierta para crear pedidos", 409);
  }

  if (input.tableId) {
    const table = await prisma.diningTable.findUnique({
      where: { id: input.tableId },
    });
    if (!table || !table.isActive) {
      throw new AppError("La mesa indicada no existe o está inactiva", 404);
    }
  }

  const productIds = input.items.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isAvailable: true },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  let total = 0;
  let needsKitchen = false;

  const orderItemsData = input.items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new AppError("Uno o más productos no existen o no están disponibles", 404);
    }
    total += product.price * item.quantity;
    if (product.requiresKitchen || product.productType === "ELABORACION_PROPIA") {
      needsKitchen = true;
    }
    return {
      productId: product.id,
      quantity: item.quantity,
      unitPrice: product.price,
      notes: item.notes,
    };
  });

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        userId,
        tableId: input.tableId,
        cashShiftId: openShift.id,
        status: needsKitchen ? "IN_KITCHEN" : "READY",
        total,
        notes: input.notes,
        items: {
          create: orderItemsData,
        },
      },
      include: orderInclude,
    });

    if (input.tableId) {
      await tx.diningTable.update({
        where: { id: input.tableId },
        data: { status: "OCCUPIED" },
      });
    }

    return created;
  });

  await logAudit({
    userId,
    action: "CREAR_PEDIDO",
    entity: "Order",
    entityId: order.id,
    details: { orderNumber: order.orderNumber, total: order.total, status: order.status },
  });

  return order;
}

export async function updateOrderStatus(
  actorId: string,
  actorRole: Role,
  orderId: string,
  input: UpdateOrderStatusInput
) {
  if (input.status === "CANCELLED" && actorRole !== "ADMIN" && actorRole !== "CAJERO") {
    throw new AppError("Solo Administrador o Cajero puede anular pedidos", 403);
  }

  const existing = await prisma.order.findUnique({ where: { id: orderId } });

  if (!existing) {
    throw new AppError("Pedido no encontrado", 404);
  }

  if (existing.status === "PAID" || existing.status === "CANCELLED") {
    throw new AppError("No se puede modificar un pedido ya pagado o cancelado", 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.order.update({
      where: { id: orderId },
      data: {
        status: input.status,
        ...(input.status === "CANCELLED" && input.cancelReason
          ? { cancelReason: input.cancelReason }
          : {}),
      },
      include: orderInclude,
    });

    if (input.status === "CANCELLED" && existing.tableId) {
      await tx.diningTable.update({
        where: { id: existing.tableId },
        data: { status: "AVAILABLE" },
      });
    }

    return result;
  });

  if (input.status === "CANCELLED") {
    await logAudit({
      userId: actorId,
      action: "ANULAR_PEDIDO",
      entity: "Order",
      entityId: orderId,
      details: { orderNumber: existing.orderNumber, reason: input.cancelReason || "Sin motivo" },
    });
  }

  return updated;
}

export async function payOrder(actorId: string, orderId: string, input: PayOrderInput) {
  const existing = await prisma.order.findUnique({ where: { id: orderId } });

  if (!existing) {
    throw new AppError("Pedido no encontrado", 404);
  }

  if (existing.status === "PAID") {
    throw new AppError("Este pedido ya fue pagado", 409);
  }

  if (existing.status === "CANCELLED") {
    throw new AppError("No se puede cobrar un pedido cancelado", 409);
  }

  let consumedByName: string | undefined;
  if (input.paymentMethod === "INTERNAL_CONSUMPTION") {
    const consumer = await prisma.user.findUnique({
      where: { id: input.consumedById },
    });
    if (!consumer || !consumer.isActive) {
      throw new AppError("El trabajador seleccionado para consumo interno no existe o está inactivo", 404);
    }
    consumedByName = consumer.name;
  }

  const paid = await prisma.$transaction(async (tx) => {
    const result = await tx.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        paymentMethod: input.paymentMethod,
        consumedById: input.paymentMethod === "INTERNAL_CONSUMPTION" ? input.consumedById : null,
      },
      include: orderInclude,
    });

    if (existing.tableId) {
      await tx.diningTable.update({
        where: { id: existing.tableId },
        data: { status: "AVAILABLE" },
      });
    }

    return result;
  });

  await logAudit({
    userId: actorId,
    action: input.paymentMethod === "INTERNAL_CONSUMPTION" ? "CONSUMO_INTERNO" : "COBRAR_PEDIDO",
    entity: "Order",
    entityId: orderId,
    details: {
      orderNumber: paid.orderNumber,
      total: paid.total,
      paymentMethod: paid.paymentMethod,
      ...(consumedByName ? { consumedBy: consumedByName } : {}),
    },
  });

  return paid;
}
