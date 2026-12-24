import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "./style.css";
import App from "./App.jsx";
import { StoreProvider } from "./lib/store.jsx";
createRoot(document.getElementById("root")).render(<StoreProvider><App /></StoreProvider>);
