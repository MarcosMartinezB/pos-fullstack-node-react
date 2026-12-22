import { Router } from "express";
import { getAuditLogs } from "../controllers/audit.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const auditRoutes = Router();

auditRoutes.get("/", authenticate, authorize("ADMIN"), getAuditLogs);

export { auditRoutes };
