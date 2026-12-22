import { Request, Response } from "express";
import { parseUuidParam } from "../lib/validation";
import { createUserSchema, updateUserSchema } from "../schemas/user.schema";
import { createUserByAdmin, listActiveStaff, listUsers, updateUserByAdmin } from "../services/user.service";

export async function getUsers(_req: Request, res: Response) {
  const users = await listUsers();
  res.status(200).json({ users });
}

export async function getActiveStaff(_req: Request, res: Response) {
  const staff = await listActiveStaff();
  res.status(200).json({ staff });
}

export async function postUser(req: Request, res: Response) {
  const data = createUserSchema.parse(req.body);
  const user = await createUserByAdmin(req.user!.id, data);
  res.status(201).json({ user });
}

export async function patchUser(req: Request, res: Response) {
  const id = parseUuidParam(req.params.id);
  const data = updateUserSchema.parse(req.body);
  const user = await updateUserByAdmin(req.user!.id, id, data);
  res.status(200).json({ user });
}
