import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import WorkReportModal from "./components/WorkReportModal.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
    <WorkReportModal />
  </StrictMode>,
);
