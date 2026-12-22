import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(60, "Máximo 60 caracteres"),
  barcode: z
    .string()
    .trim()
    .max(40, "Máximo 40 caracteres")
    .regex(/^[A-Za-z0-9-_]*$/, "Solo letras, números y guiones en el código de barras")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(200, "Máximo 200 caracteres").optional(),
  price: z.number().int("El precio debe ser un entero en CLP").positive("El precio debe ser mayor a 0").max(10_000_000, "Precio fuera de rango"),
  productType: z.enum(["ELABORACION_PROPIA", "TERMINADO", "TICKET_ACTIVIDAD"]).optional(),
  requiresKitchen: z.boolean().optional(),
  categoryId: z.string().uuid("categoryId debe ser un UUID válido"),
});

export const updateProductSchema = createProductSchema.partial().extend({
  isAvailable: z.boolean().optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
