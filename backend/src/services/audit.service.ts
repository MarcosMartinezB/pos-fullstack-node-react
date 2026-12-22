import { prisma } from "../lib/prisma";

export async function listAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({
    take: Math.min(limit, 200),
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}
