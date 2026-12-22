import { Router } from "express";
import { getOpenShift, postCashMovement, postCloseShift, postOpenShift } from "../controllers/shift.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const shiftRoutes = Router();

shiftRoutes.get("/current", authenticate, getOpenShift);
shiftRoutes.post("/open", authenticate, authorize("ADMIN", "CAJERO"), postOpenShift);
shiftRoutes.post("/:id/movements", authenticate, authorize("ADMIN", "CAJERO"), postCashMovement);
shiftRoutes.post("/:id/close", authenticate, authorize("ADMIN", "CAJERO"), postCloseShift);

export { shiftRoutes };
