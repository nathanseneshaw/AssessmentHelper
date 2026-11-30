import { Fragment, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { DemoTool } from "../demo/DemoTool";
import { DEMO_MODE } from "../demo/demoMode";
import { BREADCRUMB } from "../navConfig";
import { AcCycleScope } from "./AcCycleScope";

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Demo tool changes bump this, so the page underneath loads its data again.
  const [revision, setRevision] = useState(0);
  const [dark, setDark] = useState(() => {
    try {
      return sessionStorage.getItem("assessment-helper-theme") === "dark";
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    try {
      sessionStorage.setItem(
        "assessment-helper-theme",
        next ? "dark" : "light",
      );
    } catch {
      // The current session still retains the preference if storage is unavailable.
    }
  };

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div
      className={`${dark ? "theme-dark " : ""}min-h-screen bg-cream font-inter text-ink`}
    >
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-line border-b px-5 py-3 text-[15px] text-muted sm:px-10">
        <span className="flex gap-3">
          {BREADCRUMB[user.role].map((crumb, i) => (
            <Fragment key={crumb}>
              {i > 0 && <span aria-hidden="true">/</span>}
              <span>{crumb}</span>
            </Fragment>
          ))}
        </span>
        <div className="flex items-center gap-4">
          <span>{user.name}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md border border-line bg-white px-3 py-1 text-ink text-sm hover:bg-mist"
          >
            Log out
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 px-5 pt-5 sm:px-10">
        <button
          type="button"
          role="switch"
          aria-label="Dark mode"
          aria-checked={dark}
          onClick={toggleTheme}
          className={`relative h-8 w-14 shrink-0 rounded-full shadow-inner transition-colors ${dark ? "bg-utd-green" : "bg-btn-light"}`}
        >
          <span
            aria-hidden="true"
            className={`theme-switch-thumb absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${dark ? "translate-x-6" : "translate-x-0"}`}
          />
        </button>
        <span className="text-sm font-medium text-ink">Dark mode</span>
      </div>

      {/* AC pages render their own tabs under the title, via PageHeader. */}
      <main className="px-5 pt-5 pb-10 sm:px-10">
        {user.role === "ac" ? (
          <AcCycleScope key={user.userId}>
            <Outlet key={`${user.userId}-${revision}`} />
          </AcCycleScope>
        ) : (
          <Outlet key={`${user.userId}-${revision}`} />
        )}
      </main>
      {DEMO_MODE && (
        <DemoTool onDataChanged={() => setRevision((r) => r + 1)} />
      )}
    </div>
  );
}
