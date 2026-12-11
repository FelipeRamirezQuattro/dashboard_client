import React, { ReactElement } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import {
  SidebarItemLabel,
  SidebarNav,
  cn,
  sidebarItemVariants,
} from "@odessa-separator/ui";
import { useThemeMode } from "../../hooks/useThemeMode";

export const IconBox = ({ icon, small = false }: { icon: ReactElement; small?: boolean }) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-flex shrink-0 items-center justify-center bg-accent text-on-accent",
      small ? "size-6" : "size-8",
    )}
  >
    {React.cloneElement(icon as ReactElement<{ size?: number }>, { size: small ? 14 : 18 })}
  </span>
);

/** Theme switch + Logout, shown at the bottom of the desktop sidebar and the phone drawer. */
const SidebarAccountNav: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { mode, toggleMode } = useThemeMode();
  const nextModeLabel = mode === "dark" ? "Light theme" : "Dark theme";

  return (
    <SidebarNav aria-label="Account" className="border-t border-on-nav/10 p-2">
      <li>
        <button
          type="button"
          aria-label={`Switch to ${nextModeLabel.toLowerCase()}`}
          title={nextModeLabel}
          onClick={toggleMode}
          className={cn(sidebarItemVariants(), "w-full text-left")}
        >
          <IconBox icon={mode === "dark" ? <Sun /> : <Moon />} />
          <SidebarItemLabel className="text-sm font-bold">{nextModeLabel}</SidebarItemLabel>
        </button>
      </li>
      <li>
        <button
          type="button"
          aria-label="Logout"
          title="Logout"
          onClick={onLogout}
          className={cn(sidebarItemVariants(), "w-full text-left")}
        >
          <IconBox icon={<LogOut />} />
          <SidebarItemLabel className="text-sm font-bold">Logout</SidebarItemLabel>
        </button>
      </li>
    </SidebarNav>
  );
};

export default SidebarAccountNav;
