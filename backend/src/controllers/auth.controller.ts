import { Request, Response } from "express";
import { loginSchema , registerSchema } from "../schemas/auth.schema";
import { loginUser , registerUser } from "../services/auth.service";
import { getCurrentUser } from "../services/auth.service";

export async function register(req: Request, res: Response){
    const data = registerSchema.parse(req.body);
    const user = await registerUser(data);
    res.status(201).json({ user });
}

export async function login(req: Request, res: Response){
    const data = loginSchema.parse(req.body);
    const result = await loginUser(data);
    res.status(200).json(result);
}

export async function me(req:Request , res:Response){
    const user = await getCurrentUser(req.user!.id);
    res.status(200).json({ user });
}