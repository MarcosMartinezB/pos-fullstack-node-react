import { Request, Response } from "express";
import { parseUuidParam } from "../lib/validation";
import { createProductSchema, updateProductSchema } from "../schemas/product.schema";
import { createProduct, listProducts, updateProduct } from "../services/product.service";

export async function getProducts(req: Request, res: Response) {
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const onlyAvailable = req.query.onlyAvailable === "true";

  const products = await listProducts({ categoryId, onlyAvailable });
  res.status(200).json({ products });
}

export async function postProduct(req: Request, res: Response) {
  const data = createProductSchema.parse(req.body);
  const product = await createProduct(req.user!.id, data);
  res.status(201).json({ product });
}

export async function patchProduct(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateProductSchema.parse(req.body);
  const product = await updateProduct(req.user!.id, id, data);
  res.status(200).json({ product });
}
