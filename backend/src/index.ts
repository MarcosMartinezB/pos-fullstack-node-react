import "dotenv/config";
import express ,{Request, Response} from "express";
import cors from "cors";
import { prisma } from "./lib/prisma";
import { authRoutes } from "./routes/auth.routes";
import { errorHandler } from "./middlewares/errorHandler";
import { categoryRoutes } from "./routes/category.routes";
import { productRoutes } from "./routes/product.routes";
import { tableRoutes } from "./routes/table.routes";
import { shiftRoutes } from "./routes/shift.routes";
import { orderRoutes } from "./routes/order.routes";
import { userRoutes } from "./routes/user.routes";
import { reportRoutes } from "./routes/report.routes";
import { auditRoutes } from "./routes/audit.routes";
import { apiLimiter } from "./middlewares/rateLimit";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173"];

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use("/api", apiLimiter);

app.get("/api/health", async (_req: Request , res: Response) => {
    try{
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({
        status:"ok",
        service:"parque-safari-api",
        database: "connected",
        timestamp: new Date().toISOString(),
        });
    } catch (error) {
        res.status(503).json({
            status:"error",
            service:"parque-safari-api",
            database: "disconnected",
            timestamp: new Date().toISOString(),
        });
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/shifts",shiftRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/audit", auditRoutes);
app.use(errorHandler);

app.listen(PORT, ()=> {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);

});