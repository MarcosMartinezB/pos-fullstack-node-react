import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { AppError } from "../lib/appError";

interface JwtPayload {
    sub: string;
    role: Role;
}

declare global {
    namespace Express{
        interface Request {
            user? : {
                id: string;
                role: Role; 
            };
        }
    }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError("Token de autenticacion requerido", 401);
    }
    const token = authHeader.slice(7);
    const secret = process.env.JWT_SECRET;

    if(!secret){
        throw new AppError("JWT_SECRET no está configurado en el servidor" ,500);
    }

    try {
        const payload = jwt.verify(token, secret) as JwtPayload;
        req.user = {
            id: payload.sub,
            role: payload.role,
        };
        next();
    } catch {
        throw new AppError("Token inválido o expirado" , 401);
    }
}

export function authorize (...allowedRoles: Role[]) {
    return (req:Request , _res:Response , next:NextFunction) => {
        if(!req.user){
            throw new AppError("No autenticado" , 401);
        }
        if (!allowedRoles.includes(req.user.role)) {
            throw new AppError ("No tienes permisos para esta acción" , 403);
        }

        next();
    }
}
