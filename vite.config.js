import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Somebody who opens a link straight to the letter page gets its files together with the app, not after it.
const letterEarly = { name: "letter-early", apply: "build", enforce: "post", transformIndexHtml: { order: "post", handler(html, { bundle }) {
  const f = Object.keys(bundle).filter((k) => /^assets\/Letter-.*\.(js|css)$/.test(k)); if (f.length !== 2) throw new Error("letter files not found");
  return [{ tag: "script", injectTo: "head-prepend", children: `if(location.hash.indexOf("#/letter")===0)${JSON.stringify(f)}.forEach(function(f){var l=document.createElement("link");l.href="./"+f;if(/js$/.test(f)){l.rel="modulepreload";l.crossOrigin=""}else{l.rel="preload";l.as="style";l.crossOrigin=""}document.head.appendChild(l)})` }];
} } };
// Relative paths let the built site run from any folder, such as /scholarai/.
export default defineConfig({ base: "./", plugins: [react(), letterEarly] });
