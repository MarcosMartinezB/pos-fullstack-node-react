import { Router } from "express";
import { getCategories, patchCategory, postCategory } from "../controllers/category.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const categoryRoutes = Router();

categoryRoutes.get("/", authenticate, getCategories);
categoryRoutes.post("/", authenticate, authorize("ADMIN"), postCategory);
categoryRoutes.patch("/:id", authenticate, authorize("ADMIN"), patchCategory);

export { categoryRoutes };
