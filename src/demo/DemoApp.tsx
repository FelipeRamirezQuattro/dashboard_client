import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import DemoLayout from "./DemoLayout";
import WellSearch from "./WellSearch";
import WellPassport from "./WellPassport";
import ProductPage from "./ProductPage";

/** Standalone tree: no AuthProvider and no query client, so nothing calls the API. */
const DemoApp: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/demo" element={<DemoLayout />}>
        <Route index element={<WellSearch />} />
        <Route path="wells/:id" element={<WellPassport />} />
        <Route path="products/:id" element={<ProductPage />} />
        <Route path="*" element={<WellSearch />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default DemoApp;
