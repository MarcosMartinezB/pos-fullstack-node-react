import { Request, Response } from "express";
import { OrderStatus } from "@prisma/client";
import { AppError } from "../lib/appError";
import { parseUuidParam } from "../lib/validation";
import { createOrderSchema, payOrderSchema, updateOrderStatusSchema } from "../schemas/order.schema";
import { createOrder, listOrders, payOrder, updateOrderStatus } from "../services/order.service";

export async function getOrders(req: Request, res: Response) {
  const kitchen = req.query.kitchen === "true";

  if (kitchen && req.user!.role !== "ADMIN" && req.user!.role !== "COCINERO") {
    throw new AppError("No tienes permisos para acceder al monitor de cocina", 403);
  }

  const rawStatus = typeof req.query.status === "string" ? req.query.status : undefined;
  const status =
    rawStatus && Object.values(OrderStatus).includes(rawStatus as OrderStatus)
      ? (rawStatus as OrderStatus)
      : undefined;

  const orders = await listOrders({ status, kitchen });
  res.status(200).json({ orders });
}

export async function postOrder(req: Request, res: Response) {
  const data = createOrderSchema.parse(req.body);
  const order = await createOrder(req.user!.id, data);
  res.status(201).json({ order });
}

export async function patchOrderStatus(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateOrderStatusSchema.parse(req.body);
  const order = await updateOrderStatus(req.user!.id, req.user!.role, id, data);
  res.status(200).json({ order });
}

export async function postPayOrder(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = payOrderSchema.parse(req.body);
  const order = await payOrder(req.user!.id, id, data);
  res.status(200).json({ order });
}
