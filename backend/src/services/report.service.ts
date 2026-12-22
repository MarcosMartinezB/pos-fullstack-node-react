import { prisma } from "../lib/prisma";

export async function getSalesSummary() {
  const [orders, shiftsCount, activeTablesCount] = await Promise.all([
    prisma.order.findMany({
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, productType: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.cashShift.count(),
    prisma.diningTable.count({ where: { isActive: true } }),
  ]);

  const paidOrders = orders.filter((o) => o.status === "PAID");
  const cancelledOrders = orders.filter((o) => o.status === "CANCELLED");
  const pendingOrders = orders.filter((o) => o.status !== "PAID" && o.status !== "CANCELLED");

  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const averageTicket = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;

  const byPaymentMethod: Record<string, { count: number; total: number }> = {};
  for (const order of paidOrders) {
    const method = order.paymentMethod || "OTHER";
    if (!byPaymentMethod[method]) {
      byPaymentMethod[method] = { count: 0, total: 0 };
    }
    byPaymentMethod[method].count += 1;
    byPaymentMethod[method].total += order.total;
  }

  const productStats = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const name = item.product.name;
      const prev = productStats.get(item.productId) || { name, quantity: 0, revenue: 0 };
      prev.quantity += item.quantity;
      prev.revenue += item.quantity * item.unitPrice;
      productStats.set(item.productId, prev);
    }
  }

  const topProducts = Array.from(productStats.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  return {
    kpis: {
      totalRevenue,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      averageTicket,
      shiftsCount,
      activeTablesCount,
    },
    byPaymentMethod,
    topProducts,
  };
}
