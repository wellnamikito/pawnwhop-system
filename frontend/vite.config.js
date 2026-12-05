import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    server: {
        port: 5173,
        proxy: {
            "/api": {
                // The backend is mounted below /api. Declare the target prefix and
                // remove it from the incoming request explicitly so proxy behaviour
                // does not depend on the Vite/http-proxy default path handling.
                target: "http://127.0.0.1:8080/api",
                changeOrigin: true,
                rewrite: function (path) { return path.replace(/^\/api/, ""); },
            },
        },
    },
});
