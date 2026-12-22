import { z } from "zod";

export const createOrderSchema = z.object({
  tableId: z.string().uuid("tableId debe ser un UUID válido").optional(),
  notes: z.string().trim().max(250, "Máximo 250 caracteres").optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid("productId debe ser un UUID válido"),
        quantity: z.number().int().positive("La cantidad debe ser al menos 1").max(99, "Máximo 99 unidades por ítem"),
        notes: z.string().trim().max(120, "Máximo 120 caracteres").optional(),
      })
    )
    .min(1, "El pedido debe incluir al menos un producto")
    .max(50, "Máximo 50 ítems por pedido"),
});

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(["PENDING", "IN_KITCHEN", "READY", "DELIVERED", "CANCELLED"]),
    cancelReason: z.string().trim().max(200, "Máximo 200 caracteres").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "CANCELLED" && (!data.cancelReason || data.cancelReason.length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cancelReason"],
        message: "Debes indicar un motivo de anulación (mínimo 3 caracteres)",
      });
    }
  });

export const payOrderSchema = z
  .object({
    paymentMethod: z.enum(["CASH", "DEBIT", "CREDIT", "TRANSFER", "INTERNAL_CONSUMPTION"]),
    consumedById: z.string().uuid("Selecciona un trabajador válido").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === "INTERNAL_CONSUMPTION" && !data.consumedById) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["consumedById"],
        message: "Para Consumo Interno debes seleccionar qué trabajador realizó el consumo",
      });
    }
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type PayOrderInput = z.infer<typeof payOrderSchema>;
