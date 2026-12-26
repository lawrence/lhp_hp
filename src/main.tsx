import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.tsx"
import { consoleHello } from "./lib/consoleHello"
import { startFavicon } from "./lib/favicon"

consoleHello()
void startFavicon()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
