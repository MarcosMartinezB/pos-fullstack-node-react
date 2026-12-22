import { Request, Response } from "express";
import { listAuditLogs } from "../services/audit.service";

export async function getAuditLogs(req: Request, res: Response) {
  const rawLimit = Number(req.query.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 100;
  const logs = await listAuditLogs(limit);
  res.status(200).json({ logs });
}
