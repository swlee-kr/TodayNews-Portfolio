// 공통 스타일을 먼저 불러와 컴포넌트별 CSS(*.module.css)가 그 뒤에 덮어쓰게 한다
import "./styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "./router";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
