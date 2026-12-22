import { z } from "zod";

export const createTableSchema = z.object({
  number: z.number().int("El número de mesa debe ser un entero").positive("El número debe ser mayor a 0").max(500, "Máximo mesa #500"),
  code: z.string().trim().toUpperCase().min(1, "Código requerido").max(10, "Máximo 10 caracteres").optional(),
  capacity: z.number().int().positive("La capacidad debe ser mayor a 0").max(50, "Máximo 50 personas").optional(),
});

export const updateTableSchema = z.object({
  code: z.string().trim().toUpperCase().min(1).max(10).optional(),
  capacity: z.number().int().positive().max(50).optional(),
  isActive: z.boolean().optional(),
});

export const updateTableStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED"]),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
export type UpdateTableStatusInput = z.infer<typeof updateTableStatusSchema>;
