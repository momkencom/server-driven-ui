import { createRoot } from "react-dom/client";
import { RadixPrimitivesDemo } from "./radix-primitives.js";
import "../../../packages/tokens/src/tokens.css";
import "../../../packages/primitives/src/primitives.css";
import "./radix-demo.css";

const root = document.querySelector<HTMLDivElement>("#radix-root");
if (!root) throw new Error("Radix demo root was not found.");

createRoot(root).render(<RadixPrimitivesDemo />);
