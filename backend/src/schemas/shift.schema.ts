import { z } from "zod";

export const openShiftSchema = z.object({
  openingAmount: z.number().int("El monto inicial debe ser un entero en CLP").min(0, "El monto no debe ser negativo").max(100_000_000, "Monto fuera de rango"),
});

export const closeShiftSchema = z.object({
  closingAmount: z.number().int("El monto de cierre debe ser entero en CLP").min(0, "El monto no puede ser negativo").max(100_000_000, "Monto fuera de rango"),
  confirmation: z.literal("CERRAR", { message: 'Debes escribir "CERRAR" para confirmar el cierre de caja' }).optional(),
});

export const createMovementSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().int("El monto debe ser un entero en CLP").positive("El monto debe ser mayor a 0").max(100_000_000, "Monto fuera de rango"),
  reason: z.string().trim().min(3, "Indica un motivo (mínimo 3 caracteres)").max(150, "Máximo 150 caracteres"),
});

export type OpenShiftInput = z.infer<typeof openShiftSchema>;
export type CloseShiftInput = z.infer<typeof closeShiftSchema>;
export type CreateMovementInput = z.infer<typeof createMovementSchema>;
