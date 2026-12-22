import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { logAudit } from "../lib/audit";
import { CloseShiftInput, CreateMovementInput, OpenShiftInput } from "../schemas/shift.schema";

export async function getCurrentShift() {
  return prisma.cashShift.findFirst({
    where: { status: "OPEN" },
    include: {
      openedBy: {
        select: { id: true, name: true, role: true },
      },
      movements: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function openShift(userId: string, input: OpenShiftInput) {
  const alreadyOpen = await prisma.cashShift.findFirst({
    where: { status: "OPEN" },
  });

  if (alreadyOpen) {
    throw new AppError("Ya existe una jornada de caja abierta", 409);
  }

  const shift = await prisma.cashShift.create({
    data: {
      openedById: userId,
      openingAmount: input.openingAmount,
    },
    include: {
      openedBy: {
        select: { id: true, name: true, role: true },
      },
      movements: true,
    },
  });

  await logAudit({
    userId,
    action: "ABRIR_CAJA",
    entity: "CashShift",
    entityId: shift.id,
    details: { openingAmount: shift.openingAmount },
  });

  return shift;
}

export async function addCashMovement(userId: string, shiftId: string, input: CreateMovementInput) {
  const shift = await prisma.cashShift.findUnique({ where: { id: shiftId } });

  if (!shift) {
    throw new AppError("Jornada de caja no encontrada", 404);
  }

  if (shift.status !== "OPEN") {
    throw new AppError("Solo se pueden registrar movimientos en una caja abierta", 409);
  }

  const movement = await prisma.cashMovement.create({
    data: {
      cashShiftId: shiftId,
      type: input.type,
      amount: input.amount,
      reason: input.reason,
    },
  });

  await logAudit({
    userId,
    action: input.type === "INCOME" ? "INGRESO_MANUAL_CAJA" : "EGRESO_MANUAL_CAJA",
    entity: "CashMovement",
    entityId: movement.id,
    details: { shiftId, amount: movement.amount, reason: movement.reason },
  });

  return movement;
}

export async function closeShift(userId: string, shiftId: string, input: CloseShiftInput) {
  const shift = await prisma.cashShift.findUnique({
    where: { id: shiftId },
    include: {
      orders: {
        where: { status: "PAID" },
      },
      movements: true,
    },
  });

  if (!shift) {
    throw new AppError("Jornada de caja no encontrada", 404);
  }

  if (shift.status === "CLOSED") {
    throw new AppError("Esta jornada de caja ya está cerrada", 409);
  }

  const totalSales = shift.orders.reduce((sum, order) => sum + order.total, 0);
  const cashSales = shift.orders
    .filter((order) => order.paymentMethod === "CASH")
    .reduce((sum, order) => sum + order.total, 0);

  const manualIncome = shift.movements
    .filter((m) => m.type === "INCOME")
    .reduce((sum, m) => sum + m.amount, 0);
  const manualExpense = shift.movements
    .filter((m) => m.type === "EXPENSE")
    .reduce((sum, m) => sum + m.amount, 0);

  const closedShift = await prisma.cashShift.update({
    where: { id: shiftId },
    data: {
      status: "CLOSED",
      closingAmount: input.closingAmount,
      closedAt: new Date(),
    },
  });

  const expectedCash = shift.openingAmount + cashSales + manualIncome - manualExpense;
  const difference = input.closingAmount - expectedCash;

  await logAudit({
    userId,
    action: "CERRAR_CAJA",
    entity: "CashShift",
    entityId: shiftId,
    details: {
      openingAmount: shift.openingAmount,
      closingAmount: input.closingAmount,
      expectedCash,
      difference,
      totalSales,
    },
  });

  return {
    shift: closedShift,
    summary: {
      paidOrdersCount: shift.orders.length,
      totalSales,
      cashSales,
      manualIncome,
      manualExpense,
      expectedCash,
      difference,
    },
  };
}
