import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../lib/appError";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Datos de entrada inválidos",
      details: err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        error: "Ya existe un registro con ese valor único",
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        error: "Registro no encontrado",
      });
      return;
    }
    if (err.code === "P2003") {
      res.status(409).json({
        error: "No se puede completar la operación porque existen registros relacionados",
      });
      return;
    }
  }

  console.error("Error inesperado:", err);
  res.status(500).json({
    error: "Error interno del servidor",
  });
}
