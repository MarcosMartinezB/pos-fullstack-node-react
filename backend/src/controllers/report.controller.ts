import { Request, Response } from "express";
import { getSalesSummary } from "../services/report.service";

export async function getSummary(_req: Request, res: Response) {
  const report = await getSalesSummary();
  res.status(200).json(report);
}
