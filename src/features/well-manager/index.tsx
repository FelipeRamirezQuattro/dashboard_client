import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import WellManagerLayout from "./WellManagerLayout";
import WellSearch from "./WellSearch";
import WellDetail from "./WellDetail";
import ProductPage from "./ProductPage";

/** Mounted by App.tsx at /well-manager/*, inside the Dashboard layout and its login. */
const WellManagerRoutes: React.FC = () => (
  <Routes>
    <Route element={<WellManagerLayout />}>
      <Route index element={<WellSearch />} />
      <Route path="wells/:id" element={<WellDetail />} />
      <Route path="products/:id" element={<ProductPage />} />
      <Route path="*" element={<Navigate to="/well-manager" replace />} />
    </Route>
  </Routes>
);

export default WellManagerRoutes;
