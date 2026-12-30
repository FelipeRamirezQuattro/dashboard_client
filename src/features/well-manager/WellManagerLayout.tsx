import React from "react";
import { Link, Outlet } from "react-router-dom";
import { Badge } from "@odessa-separator/ui";

/** Frame for every Well Manager page, inside the Dashboard layout. */
const WellManagerLayout: React.FC = () => (
  <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
    <div className="flex items-center gap-3">
      <Link to="/well-manager" className="text-lg font-semibold">Well Manager</Link>
      <Badge variant="warning">Sample data</Badge>
    </div>
    <Outlet />
  </div>
);

export default WellManagerLayout;
