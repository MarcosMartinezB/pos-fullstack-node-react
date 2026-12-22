import { Request, Response } from "express";
import { parseUuidParam } from "../lib/validation";
import { createCategorySchema, updateCategorySchema } from "../schemas/category.schema";
import { createCategory, listCategories, updateCategory } from "../services/category.service";

export async function getCategories(req: Request, res: Response) {
  const includeInactive = req.query.includeInactive === "true" && req.user?.role === "ADMIN";
  const categories = await listCategories(includeInactive);
  res.status(200).json({ categories });
}

export async function postCategory(req: Request, res: Response) {
  const data = createCategorySchema.parse(req.body);
  const category = await createCategory(req.user!.id, data);
  res.status(201).json({ category });
}

export async function patchCategory(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateCategorySchema.parse(req.body);
  const category = await updateCategory(req.user!.id, id, data);
  res.status(200).json({ category });
}
