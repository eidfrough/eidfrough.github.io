import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Relative paths let the built site run from any folder, such as /scholarai/.
export default defineConfig({ base: "./", plugins: [react()] });
