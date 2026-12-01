# MultiGestión – Laboratorio Semana 14

Aplicación web **full stack** modular desarrollada para el curso de **Ingeniería de Software**, enfocada en la gestión operativa de cuatro rubros comerciales en moneda peruana (**Soles – S/**), junto con pruebas automatizadas de **caja blanca**, **caja negra**, cobertura de código y un flujo completo de **DevOps (CI/CD)** preparado para **Google Cloud Run**.

---

## 1. Arquitectura del Proyecto

La solución aplica separación de responsabilidades en tres capas claramente desacopladas:

```text
├── src/
│   ├── domain/              # Reglas de negocio puras, validadores y cálculos (compartido front/back/tests)
│   │   ├── types.ts
│   │   ├── formatters.ts
│   │   ├── farmacia.ts
│   │   ├── ropa.ts
│   │   ├── ferreteria.ts
│   │   └── hamburguesas.ts
│   ├── services/            # Cliente HTTP tipado hacia la API REST
│   │   └── api.ts
│   ├── components/          # Vistas modulares React + Tailwind CSS
│   │   ├── Layout.tsx
│   │   ├── DashboardView.tsx
│   │   ├── FarmaciaView.tsx
│   │   ├── RopaView.tsx
│   │   ├── FerreteriaView.tsx
│   │   ├── HamburguesasView.tsx
│   │   └── CalidadDevOpsView.tsx
│   └── App.tsx
├── server/
│   ├── seedData.ts          # Datos iniciales de ejemplo por módulo
│   └── store.ts             # Persistencia atómica en JSON + lector real de reportes QA
├── server.ts                # Servidor Express (API REST + Vite dev middleware / dist producción)
├── tests/
│   ├── unit/                # Pruebas unitarias de caja blanca (Vitest)
│   └── e2e/                 # Pruebas funcionales de caja negra (Playwright)
├── .github/workflows/
│   └── ci-cd.yml            # Pipeline completo CI / Entrega Continua / Despliegue Continuo
├── Dockerfile               # Contenedor multietapa Node 22 Alpine para producción
└── cloudrun.yaml            # Manifiesto declarativo para Google Cloud Run
```

### Módulos Funcionales

1. **Módulo 1 · Gestión de Farmacias**: CRUD de medicamentos (código, nombre, categoría, laboratorio, precio, stock, fecha de vencimiento), búsqueda/filtros, alertas automáticas de stock bajo (`<= 10` unidades) y productos vencidos, más registro de ventas con descuento automático de stock.
2. **Módulo 2 · Ropa de Verano**: CRUD de prendas con talla (`XS`–`XL`), color, categoría, precio y stock; búsqueda y filtrado combinado; registro de ventas y control de inventario.
3. **Módulo 3 · Inventario Valorizado de Ferretería**: CRUD de artículos, cálculo automático de valorización por artículo (`stock × costoUnitario`) y valor total del inventario en S/, registro de entradas y salidas con validación de stock y kardex de movimientos.
4. **Módulo 4 · Pedidos de Venta de Hamburguesas**: Carta de hamburguesas, bebidas y complementos, carrito de compras con cálculo automático de subtotal, IGV incluido y total en S/, flujo de estados (`pendiente → en_preparacion → listo → entregado`) e historial de ventas.
5. **Sección Calidad y DevOps**: Catálogo de casos de prueba, resultados esperados, lectura real de reportes generados en disco (`reports/` y `coverage/`) sin datos ficticios, y diagrama del pipeline CI/CD.

---

## 2. Instalación y Ejecución Local

### Requisitos previos
- **Node.js 22+** y **npm 10+**

### Instalación
```bash
npm ci
cp .env.example .env
```

### Variables de entorno (`.env.example`)
| Variable | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `PORT` | Puerto HTTP del servidor Express | `3000` |
| `NODE_ENV` | Modo de ejecución (`development` \| `production`) | `development` |
| `DATA_FILE` | Ruta del archivo JSON de persistencia atómica | `./data/multigestion-db.json` |
| `APP_URL` | URL pública de la aplicación | `http://localhost:3000` |
| `GEMINI_API_KEY` | Secreto opcional inyectado en entorno servidor | *(vacío)* |

> **Manejo seguro de credenciales**: Ninguna credencial o secreto se almacena en el código fuente ni se expone con prefijos `VITE_`. En GitHub Actions se emplea **Workload Identity Federation** (`GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`, `GCP_PROJECT_ID`) almacenado en GitHub Secrets.

### Ejecución en desarrollo
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:3000`.

### Compilación y ejecución en producción
```bash
npm run build
npm start
```

---

## 3. Pruebas Automatizadas y Cobertura

### Análisis estático de código
```bash
npm run lint
```

### Pruebas de Caja Blanca (Vitest + V8 Coverage)
Se implementan al menos 6 pruebas unitarias por módulo en `tests/unit/*.test.ts` verificando ramas condicionales, validaciones de límites, redondeo monetario y máquinas de estado:
```bash
npm run test:unit
npm run test:coverage
```
Los reportes se generan en:
- `reports/vitest-report.json`
- `coverage/coverage-summary.json` y `coverage/index.html`

### Pruebas de Caja Negra (Playwright E2E)
Se implementan al menos 5 pruebas funcionales por módulo en `tests/e2e/*.spec.ts` cubriendo entradas válidas, entradas inválidas, campos obligatorios, límites de stock y persistencia tras recarga:
```bash
npm run test:e2e
```
Los reportes se generan en `reports/playwright-report.json` y `playwright-report/`.

---

## 4. Pipeline DevOps: Integración, Entrega y Despliegue Continuo

Definido en `.github/workflows/ci-cd.yml`:

1. **Integración Continua (CI)** — Se dispara en `push` (`main`, `develop`) y `pull_request` hacia `main`:
   - Instalación limpia de dependencias (`npm ci`).
   - Análisis estático (`npm run lint`).
   - Pruebas unitarias de caja blanca y reporte de cobertura (`npm run test:coverage`).
   - Build de producción (`npm run build`).
   - Pruebas funcionales de caja negra con Playwright (`npm run test:e2e`).
2. **Entrega Continua (CD)** — Publicación de artefactos (`dist/`, `coverage/`, `reports/`, `playwright-report/`) y flujo de despliegue **manual** hacia **Producción** mediante `workflow_dispatch` con aprobación en el entorno `production`.
3. **Despliegue Continuo (Continuous Deployment)** — Al aprobarse el job `ci` tras un `push` a `main`, se construye la imagen Docker y se despliega automáticamente en **Google Cloud Run (`multigestion-staging`)**.

### Despliegue manual con Docker / Cloud Run
```bash
docker build -t multigestion-lab14 .
docker run -p 3000:3000 -e NODE_ENV=production multigestion-lab14
```
O mediante el manifiesto declarativo:
```bash
gcloud run services replace cloudrun.yaml --region us-central1
```
