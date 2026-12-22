import { Router } from "express";
import { getTables, patchTable, patchTableStatus, postTable } from "../controllers/table.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const tableRoutes = Router();

tableRoutes.get("/", authenticate, getTables);
tableRoutes.post("/", authenticate, authorize("ADMIN"), postTable);
tableRoutes.patch("/:id", authenticate, authorize("ADMIN"), patchTable);
tableRoutes.patch("/:id/status", authenticate, authorize("ADMIN", "CAJERO", "MESERO"), patchTableStatus);

export { tableRoutes };
