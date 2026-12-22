import { Router } from "express";
import { getProducts, patchProduct, postProduct } from "../controllers/product.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const productRoutes = Router();

productRoutes.get("/", authenticate, getProducts);
productRoutes.post("/", authenticate, authorize("ADMIN"),postProduct);
productRoutes.patch("/:id", authenticate, authorize("ADMIN"),patchProduct);

export {productRoutes};