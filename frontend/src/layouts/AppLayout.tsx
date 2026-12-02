import { Fragment, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ThemeToggle } from "../components/ThemeToggle";
import { DemoTool } from "../demo/DemoTool";
import { DEMO_MODE } from "../demo/demoMode";
import { BREADCRUMB } from "../navConfig";
import { AcCycleScope } from "./AcCycleScope";

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Demo tool changes bump this, so the page underneath loads its data again.
  const [revision, setRevision] = useState(0);
  const [cycleSlot, setCycleSlot] = useState<HTMLSpanElement | null>(null);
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
        <span className="flex flex-wrap items-center gap-3">
          {BREADCRUMB[user.role].map((crumb, i) => (
            <Fragment key={crumb}>
              {i > 0 && <span aria-hidden="true">/</span>}
              <span>{crumb}</span>
            </Fragment>
          ))}
          {user.role === "ac" && (
            <>
              <span aria-hidden="true">/</span>
              <span ref={setCycleSlot} />
            </>
          )}
        </span>
        <div className="flex items-center gap-4">
          <ThemeToggle dark={dark} onToggle={toggleTheme} />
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

      {/* AC pages render their own tabs under the title, via PageHeader. */}
      <main className="px-5 pt-8 pb-10 sm:px-10">
        {user.role === "ac" ? (
          <AcCycleScope key={user.userId} pickerSlot={cycleSlot}>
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
