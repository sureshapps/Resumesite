import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Admin } from "@/admin/admin";
import { serverApi } from "@/admin/api";
import "@/index.css";

// Only the preview build carries the stand-in for the server.
const demo = import.meta.env.MODE === "admin-preview";
const api = demo ? (await import("@/admin/demo-api")).demoApi : serverApi;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Admin api={api} demo={demo} />
  </StrictMode>,
);
