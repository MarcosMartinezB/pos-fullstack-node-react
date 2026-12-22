import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Mínimo 2 caracteres").max(80, "Máximo 80 caracteres"),
  email: z.string().trim().toLowerCase().email("Correo inválido").max(120, "Máximo 120 caracteres"),
  password: z.string().min(6, "Mínimo 6 caracteres").max(72, "Máximo 72 caracteres"),
  role: z.enum(["ADMIN", "CAJERO", "COCINERO", "MESERO"]),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["ADMIN", "CAJERO", "COCINERO", "MESERO"]).optional(),
  isActive: z.boolean().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
