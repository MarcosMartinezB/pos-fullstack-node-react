import { Request, Response } from "express";
import { parseUuidParam } from "../lib/validation";
import { createTableSchema, updateTableSchema, updateTableStatusSchema } from "../schemas/table.schema";
import { createTable, listTables, updateTable, updateTableStatus } from "../services/table.service";

export async function getTables(req: Request, res: Response) {
  const includeInactive = req.query.includeInactive === "true" && req.user?.role === "ADMIN";
  const tables = await listTables(includeInactive);
  res.status(200).json({ tables });
}

export async function postTable(req: Request, res: Response) {
  const data = createTableSchema.parse(req.body);
  const table = await createTable(req.user!.id, data);
  res.status(201).json({ table });
}

export async function patchTable(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateTableSchema.parse(req.body);
  const table = await updateTable(req.user!.id, id, data);
  res.status(200).json({ table });
}

export async function patchTableStatus(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateTableStatusSchema.parse(req.body);
  const table = await updateTableStatus(id, data);
  res.status(200).json({ table });
}
