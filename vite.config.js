import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// En local se conserva Gateway localhost; en EC2 se inyectan IP privadas.
const gateway = process.env.GATEWAY_UPSTREAM || 'http://localhost:8080'
const catalogo = process.env.CATALOGO_UPSTREAM || gateway
const proxy = {
  // Ruta publica de los bloques propios del Home. Mantener la API del backend
  // permite aplicar este cambio en EC2 actualizando solamente el frontend.
  '/api/v1/catalogo/bloques-home': {
    target: gateway,
    xfwd: true,
    rewrite: path => path.replace(/^\/api\/v1\/catalogo\/bloques-home(?=\/|\?|$)/, '/api/v1/catalogo/publicidades'),
  },
  '/media': { target: catalogo, xfwd: true },
  '/api': { target: gateway, xfwd: true },
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy,
  },
  preview: {
    proxy,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/setupTests.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/data/**", "src/components/**", "src/pages/**"],
      exclude: ["src/main.jsx", "src/App.jsx"]
    }
  },
})
