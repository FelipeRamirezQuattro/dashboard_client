import React from "react";
import { Link, Outlet } from "react-router-dom";
import { Badge, Logo, Navbar, NavbarBrand } from "@odessa-separator/ui";

const DemoLayout: React.FC = () => (
  <div className="min-h-screen bg-bg text-text">
    <Navbar>
      <NavbarBrand>
        <Link to="/demo" className="flex items-center gap-3">
          <Logo className="h-8 w-auto" decorative />
          <span className="text-lg font-semibold">Well Passport</span>
        </Link>
      </NavbarBrand>
      <Badge variant="warning" className="ml-auto">Sample data</Badge>
    </Navbar>
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Outlet />
    </main>
  </div>
);

export default DemoLayout;
