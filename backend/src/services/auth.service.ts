import bcrypt from "bcryptjs";
import jwt ,{ SignOptions } from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/appError";
import { LoginInput , RegisterInput } from "../schemas/auth.schema";

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError("JWT_SECRET no está configurado en el servidor", 500);
    }
    return secret;
}

export async function registerUser(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
        where:{ email: input.email},

    });
    if (existingUser) {
        throw new AppError("El correo electrónico ya esta registrado", 409);

    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user =await prisma.user.create({
        data:{
            name: input.name,
            email: input.email,
            passwordHash,
            role: input.role ?? "MESERO",

        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
    });

    return user;
}

export async function loginUser(input: LoginInput){
    const user = await prisma.user.findUnique({
        where:{email : input.email },
    });

    if(!user || !user.isActive){
        throw new AppError("Credenciales inválidas", 401);

    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || "8h") as
SignOptions["expiresIn"];
    const token = jwt.sign(
        { sub : user.id, role: user.role },
        getJwtSecret(),
        { expiresIn }
    );

    return{
        token,
        user:{
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    };
}

export async function getCurrentUser(userId:string){
    const user = await prisma.user.findUnique({
        where : { id: userId},
        select : {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
    });

    if (!user || !user.isActive){
        throw new AppError("Usuario no encontrado" , 404);
    }

    return user;
}