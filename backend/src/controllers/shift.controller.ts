import { Request, Response } from "express";
import { parseUuidParam } from "../lib/validation";
import { closeShiftSchema, createMovementSchema, openShiftSchema } from "../schemas/shift.schema";
import { addCashMovement, closeShift, getCurrentShift, openShift } from "../services/shift.service";

export async function getOpenShift(_req: Request, res: Response) {
  const shift = await getCurrentShift();
  res.status(200).json({ shift });
}

export async function postOpenShift(req: Request, res: Response) {
  const data = openShiftSchema.parse(req.body);
  const shift = await openShift(req.user!.id, data);
  res.status(201).json({ shift });
}

export async function postCashMovement(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = createMovementSchema.parse(req.body);
  const movement = await addCashMovement(req.user!.id, id, data);
  res.status(201).json({ movement });
}

export async function postCloseShift(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = closeShiftSchema.parse(req.body);
  const result = await closeShift(req.user!.id, id, data);
  res.status(200).json(result);
}
