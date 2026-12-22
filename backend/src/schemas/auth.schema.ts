import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80, "Máximo 80 caracteres"),
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido").max(120, "Máximo 120 caracteres"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres").max(72, "Máximo 72 caracteres"),
  role: z.enum(["ADMIN", "MESERO", "COCINERO", "CAJERO"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido").max(120, "Máximo 120 caracteres"),
  password: z.string().min(1, "La contraseña es requerida").max(72, "Máximo 72 caracteres"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;