# POS Terminal & Kitchen Display System (KDS) — Fullstack

Sistema web transaccional de **Punto de Venta (POS) táctil**, **Monitor de Cocina (KDS FIFO)**, gestión de salón/mesas, arqueo de caja con consumo interno nominal, comprobantes térmicos de 80 mm, reportes y auditoría inmutable, construido con una **arquitectura API REST desacoplada**.

- **Aplicación en vivo (Vercel):** https://pos-fullstack-node-react.vercel.app
- **API Health Check (Render):** https://pos-fullstack-node-react.onrender.com/api/health
- **Base de datos:** PostgreSQL serverless en Neon (`sa-east-1`)

> *Nota sobre el plan gratuito de Render:* tras 15 minutos sin tráfico la API entra en reposo y tarda ~30 segundos en despertar en la primera petición.

---

## Cuentas Demo por Perfil (RBAC)

La pantalla de login incluye botones de **acceso rápido en 1 clic** para probar los 4 roles operativos:

| Perfil RBAC | Correo | Contraseña | Acceso habilitado |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@safari-pos.cl` | `Safari2026!` | Control total: POS, KDS, Mesas, Caja, Reportes, Mantenedor de Catálogo, Usuarios y Auditoría |
| **Cajero** | `cajero@safari-pos.cl` | `Safari2026!` | POS, Mesas, Apertura/Cierre de Caja, Movimientos manuales, Cobro, Consumo Interno y Reportes |
| **Mesero** | `mesero@safari-pos.cl` | `Safari2026!` | Toma de pedidos en POS táctil y gestión de estado de mesas |
| **Cocina (KDS)** | `cocinero@safari-pos.cl` | `Safari2026!` | Monitor de cocina en orden cronológico FIFO exclusivamente |

---

## Arquitectura

```text
┌─────────────────────────────┐         HTTPS / JSON          ┌────────────────────────────────────────┐
│   Frontend SPA (Vercel)     │  ──── Authorization: Bearer ──▶│      Backend API REST (Render)         │
│  React 19 + TypeScript      │                                │  Node.js 24 + Express 5 + TypeScript   │
│  Vite + Tailwind CSS v4     │  ◀────── JSON Responses ──────│  Routes → Controllers → Services       │
└─────────────────────────────┘                                │  Zod · JWT · bcryptjs · Rate Limit     │
                                                               └───────────────────┬────────────────────┘
                                                                                   │ Prisma ORM (ACID)
                                                                                   ▼
                                                               ┌────────────────────────────────────────┐
                                                               │     PostgreSQL (Neon · São Paulo)      │
                                                               │  9 tablas relacionales + migraciones   │
                                                               └────────────────────────────────────────┘
```

---

## Stack Tecnológico

- **Backend:** Node.js (v24 LTS), TypeScript (`strict: true`), Express 5, Prisma ORM 6, PostgreSQL (Neon), Zod, JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`.
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons.
- **Despliegue:** Backend en Render, Frontend en Vercel (`vercel.json` con rewrites SPA), Base de datos en Neon.

---

## Funcionalidades Principales

- **Terminal POS táctil + Lector de código de barras:** Grilla táctil con filtros por categoría, buscador rápido, badge de cantidad en vivo y soporte directo para pistolas USB/Bluetooth por código EAN-13/SKU (ejemplo de prueba: `7801610001011` + `Enter`).
- **Monitor de Cocina (KDS FIFO):** Muestra exclusivamente productos de elaboración propia en orden cronológico estricto con auto-refresco cada 10 segundos y transición `IN_KITCHEN → READY → DELIVERED`.
- **Caja, Arqueo y Consumo Interno Nominal:** Apertura/cierre con doble confirmación (`CERRAR`), movimientos manuales de efectivo (`INCOME`/`EXPENSE`), cálculo automático de efectivo esperado/diferencia, anulación con motivo obligatorio y registro nominal del trabajador en `INTERNAL_CONSUMPTION`.
- **Comprobantes Térmicos 80 mm:** Modal imprimible (`window.print()`) con folio correlativo, detalle de ítems y responsable en consumos internos.
- **Transacciones ACID (`prisma.$transaction`):** Al crear o cobrar/anular pedidos en mesa, el estado del pedido y la ocupación/liberación de la mesa se ejecutan de forma atómica.
- **Mantenedores CRUD + Reportes + Auditoría:** Administración de categorías, productos (con código de barras), mesas (`A1–C5`), usuarios (baja lógica), KPIs de recaudación y registro inmutable en `audit_logs`.

---

## Decisiones de Seguridad Implementadas

- **Validación estricta en backend con Zod:** Tipos, límites de longitud `.trim().max(...)`, topes numéricos CLP, reglas condicionales `.superRefine()` (trabajador obligatorio en consumo interno y motivo obligatorio en anulaciones) y validación UUID en todos los parámetros `:id`.
- **RBAC en ambos extremos:** Middlewares `authenticate` + `authorize(...roles)` en API REST (incluyendo bloqueo `403` para meseros en `?kitchen=true` y cierre de `/api/auth/register` solo para `ADMIN`) + componente `<RequireRole>` en React.
- **Protección contra abuso:** `express-rate-limit` (120 req/min global y 20 intentos/15 min en `/login` con `trust proxy = 1`), límite de payload JSON (`100kb`), `app.disable("x-powered-by")`, CORS restringido por `CORS_ORIGIN` y contraseñas hasheadas con `bcryptjs`.
- **Precios calculados en servidor:** El frontend nunca envía precios; el backend consulta los precios vigentes en PostgreSQL y guarda un *snapshot* (`unit_price`) en `order_items`.

---

## Instalación Local

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Configurar DATABASE_URL, JWT_SECRET y CORS_ORIGIN en .env
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Verificar VITE_API_URL=http://localhost:3000/api
npm run dev
```
