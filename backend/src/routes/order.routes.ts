import { Router } from "express";
import { getOrders, patchOrderStatus, postOrder, postPayOrder } from "../controllers/order.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const orderRoutes = Router();

orderRoutes.get("/",authenticate, getOrders);
orderRoutes.post("/",authenticate, authorize("ADMIN","CAJERO","MESERO"), postOrder);
orderRoutes.patch("/:id/status",authenticate, authorize("ADMIN","CAJERO","COCINERO","MESERO"),
patchOrderStatus);
orderRoutes.post("/:id/pay",authenticate, authorize("ADMIN","CAJERO"),postPayOrder);

export { orderRoutes };
