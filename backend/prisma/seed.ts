import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, ProductType, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed de Parque Safari POS...");

  const passwordHash = await bcrypt.hash("Safari2026!", 10);

  const users: Array<{ name: string; email: string; role: Role }> = [
    { name: "Administrador General", email: "admin@safari-pos.cl", role: "ADMIN" },
    { name: "Carlos Muñoz", email: "cajero@safari-pos.cl", role: "CAJERO" },
    { name: "Valeria Rojas", email: "cajero2@safari-pos.cl", role: "CAJERO" },
    { name: "Matías Pérez", email: "mesero@safari-pos.cl", role: "MESERO" },
    { name: "Gonzalo Morales", email: "cocinero@safari-pos.cl", role: "COCINERO" },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, isActive: true },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        isActive: true,
      },
    });
  }
  console.log(`✔ ${users.length} usuarios demo configurados (clave: Safari2026!)`);

  const categoryNames = [
    "Almuerzos",
    "Bebestibles y Barra",
    "Heladería y Snacks",
    "Tickets y Actividades",
    "Souvenirs",
  ];

  const categoryMap = new Map<string, string>();
  for (const name of categoryNames) {
    const cat = await prisma.category.upsert({
      where: { name },
      update: { isActive: true },
      create: { name, isActive: true },
    });
    categoryMap.set(name, cat.id);
  }
  console.log(`✔ ${categoryNames.length} categorías listas`);

  const products: Array<{
    name: string;
    barcode?: string;
    description: string;
    price: number;
    category: string;
    productType: ProductType;
    requiresKitchen: boolean;
  }> = [
    // Elaboración propia (Cocina KDS)
    { name: "Hamburguesa Safari Angus", barcode: "7801000001014", description: "Carne Angus 200g, queso cheddar, cebolla caramelizada y papas", price: 8500, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Pizza Familiar Selvática", barcode: "7801000001021", description: "Masa a la piedra, pomodoro, mozzarella, jamón y champiñones", price: 12990, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Sándwich Mechada Italiana", barcode: "7801000001038", description: "Carne mechada casera, palta fresca, tomate y mayonesa", price: 7990, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Completo Italiano Safari", barcode: "7801000001045", description: "Vienesa artesanal en pan frica con palta, tomate y mayonesa", price: 3500, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Churrasco Italiano", barcode: "7801000001052", description: "Láminas de vacuno a la plancha, palta, tomate y mayonesa", price: 6990, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Papas Rústicas Safari", barcode: "7801000001069", description: "Papas rústicas al romero con salsa queso cheddar", price: 4500, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Menú Infantil Cachorro", barcode: "7801000001076", description: "Nuggets de pollo crocantes con papas fritas", price: 5990, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    { name: "Empanada de Pino Artesanal", barcode: "7801000001083", description: "Empanada tradicional horneada", price: 2800, category: "Almuerzos", productType: "ELABORACION_PROPIA", requiresKitchen: true },
    // Bebestibles y Barra (Terminados)
    { name: "Bebida en Lata 350cc", barcode: "7801610001011", description: "Coca-Cola, Fanta, Sprite o Zero", price: 2000, category: "Bebestibles y Barra", productType: "TERMINADO", requiresKitchen: false },
    { name: "Agua Mineral 500cc", barcode: "7801610001028", description: "Con gas o sin gas", price: 1500, category: "Bebestibles y Barra", productType: "TERMINADO", requiresKitchen: false },
    { name: "Jugo Natural 400cc", barcode: "7801610001035", description: "Frutilla, naranja o piña natural", price: 2800, category: "Bebestibles y Barra", productType: "TERMINADO", requiresKitchen: false },
    { name: "Café Espresso / Americano", barcode: "7801610001042", description: "Grano seleccionado 100% arábica", price: 2200, category: "Bebestibles y Barra", productType: "TERMINADO", requiresKitchen: false },
    // Heladería y Snacks
    { name: "Helado Artesanal Doble", barcode: "7802000002010", description: "Sabores variados en cono o vaso", price: 3500, category: "Heladería y Snacks", productType: "TERMINADO", requiresKitchen: false },
    { name: "Paleta Helada Safari", barcode: "7802000002027", description: "Mango, frambuesa o chocolate", price: 2500, category: "Heladería y Snacks", productType: "TERMINADO", requiresKitchen: false },
    { name: "Snacks Papas Fritas", barcode: "7802000002034", description: "Bolsa individual crujiente 85g", price: 1800, category: "Heladería y Snacks", productType: "TERMINADO", requiresKitchen: false },
    // Souvenirs
    { name: "Peluche León Safari", barcode: "7803000003017", description: "Peluche de colección 30 cm", price: 14990, category: "Souvenirs", productType: "TERMINADO", requiresKitchen: false },
    { name: "Llavero Jirafa Safari", barcode: "7803000003024", description: "Llavero metálico y goma", price: 3990, category: "Souvenirs", productType: "TERMINADO", requiresKitchen: false },
    { name: "Gorro Explorador Safari", barcode: "7803000003031", description: "Sombrero con ventilación y cordón", price: 9990, category: "Souvenirs", productType: "TERMINADO", requiresKitchen: false },
    // Tickets de Actividad
    { name: "Ticket Tirolesa Safari", barcode: "7804000004014", description: "Descenso guiado en tirolesa panorámica", price: 7000, category: "Tickets y Actividades", productType: "TICKET_ACTIVIDAD", requiresKitchen: false },
    { name: "Ticket Safari Grandes Felinos", barcode: "7804000004021", description: "Ingreso en vehículo protegido a zona de felinos", price: 6000, category: "Tickets y Actividades", productType: "TICKET_ACTIVIDAD", requiresKitchen: false },
    { name: "Ticket Safari Herbívoros", barcode: "7804000004038", description: "Interacción y alimentación de jirafas y cebras", price: 5000, category: "Tickets y Actividades", productType: "TICKET_ACTIVIDAD", requiresKitchen: false },
    { name: "Tour Safari Completo", barcode: "7804000004045", description: "Acceso guiado integral a todas las atracciones", price: 12000, category: "Tickets y Actividades", productType: "TICKET_ACTIVIDAD", requiresKitchen: false },
  ];

  const existingProducts = await prisma.product.findMany({ select: { id: true, name: true, barcode: true } });
  const existingByName = new Map(existingProducts.map((p) => [p.name, p]));

  let createdProducts = 0;
  for (const prod of products) {
    const existing = existingByName.get(prod.name);
    if (!existing) {
      await prisma.product.create({
        data: {
          name: prod.name,
          barcode: prod.barcode,
          description: prod.description,
          price: prod.price,
          productType: prod.productType,
          requiresKitchen: prod.requiresKitchen,
          categoryId: categoryMap.get(prod.category)!,
        },
      });
      createdProducts++;
    } else if (!existing.barcode && prod.barcode) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { barcode: prod.barcode },
      });
    }
  }
  console.log(`✔ Catálogo sincronizado (${createdProducts} productos nuevos agregados)`);

  const series = ["A", "B", "C"];
  let num = 1;
  for (const s of series) {
    for (let i = 1; i <= 5; i++) {
      const code = `${s}${i}`;
      await prisma.diningTable.upsert({
        where: { number: num },
        update: { code },
        create: { number: num, code, capacity: i === 5 ? 6 : 4, isActive: true },
      });
      num++;
    }
  }
  console.log("✔ 15 mesas de salón configuradas (A1–C5)");
}

main()
  .catch((err) => {
    console.error("Error en seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
