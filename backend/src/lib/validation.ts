import { z } from "zod";
import { AppError } from "./appError";

const uuidSchema = z.string().uuid("El identificador proporcionado no es un UUID válido");

export function parseUuidParam(value: unknown): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) {
    throw new AppError("El identificador proporcionado no es un UUID válido", 400);
  }
  return result.data;
}
