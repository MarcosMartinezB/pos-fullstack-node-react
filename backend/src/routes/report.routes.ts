import { Router } from "express";
import { getSummary } from "../controllers/report.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const reportRoutes = Router();

reportRoutes.get("/summary", authenticate, authorize("ADMIN", "CAJERO"), getSummary);

export { reportRoutes };
