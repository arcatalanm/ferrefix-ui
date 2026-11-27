![Ferrefix](public/banner-web.webp)

# Ferrefix

Frontend para la venta de productos de ferretería y el arriendo de maquinaria. Incluye catálogo, carrito, pagos con Webpay, historial de compras y administración de inventario y publicidades.

## Tecnologías

React, Vite, React Router, Axios, Bootstrap, Bootstrap Icons y Vitest.

## Ejecución local

Se necesita Node.js 24 y el backend disponible en `http://localhost:8080`.

```bash
npm run dev
```

Abrir `http://localhost:5173`. La configuración opcional está en `.env.example`. El archivo `.env` personal está excluido de Git.

Vite reenvía `/api` al gateway y `/media` al mismo servidor. `GATEWAY_UPSTREAM` permite cambiar el destino. Si las imágenes se sirven directamente desde Catálogo, se puede configurar `CATALOGO_UPSTREAM`.

La ruta `/api/v1/catalogo/bloques-home` se traduce a `/api/v1/catalogo/publicidades` para mantener la integración del inicio. Un servidor que publique la compilación también debe configurar esas rutas.

## Comprobaciones

```bash
npm test
```

## Estructura

```text
src/
├── __tests__/    Pruebas de componentes y lógica del frontend
├── assets/       Recursos gráficos
├── components/   Componentes reutilizables
├── data/         Estado y acceso a datos
├── pages/        Pantallas de la aplicación
├── services/     Cliente HTTP y autenticación
└── utils/        Funciones auxiliares
```

`public` contiene recursos estáticos. `dist` y `node_modules` se generan localmente y están excluidos del repositorio.
