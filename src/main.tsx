import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { iniciarVisitas } from "./lib/visitas";

if (import.meta.env.PROD) iniciarVisitas();

createRoot(document.getElementById("root")!).render(<App />);
