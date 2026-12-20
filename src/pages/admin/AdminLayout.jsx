import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Tags,
  Users,
  X,
} from "lucide-react";
import Logo from "../../components/ui/Logo";
import DataNotice from "../../components/ui/DataNotice";
import ErrorBoundary from "../../components/ui/ErrorBoundary";
import { useFeedback } from "../../components/ui/Feedback";
import { useAuth } from "../../services/auth";
import { getDataMode, resetDemoData } from "../../services/mallStore";
import { PageSkeleton } from "./AdminUI";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/list_of_all_shop", label: "All shops", icon: ListChecks },
  { to: "/admin/create_shop", label: "Add a shop", icon: Plus },
  { to: "/admin/view/floor", label: "Levels", icon: Layers },
  { to: "/admin/view/category", label: "Categories", icon: Tags },
  { to: "/admin/view/shop_owner", label: "Shop owners", icon: Users },
];

function NavItems({ onNavigate }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex min-h-[44px] items-center gap-3 rounded-md pl-4 pr-3 text-[0.9375rem] font-semibold transition-colors ${
                isActive ? "bg-navy-soft/60 text-navy" : "text-ink-2 hover:bg-ink/[0.04] hover:text-ink"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-2 left-0 w-[3px] rounded-r-sm ${isActive ? "bg-brass" : "bg-transparent"}`}
                />
                <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-navy" : "text-ink-3"}`} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function SessionCard({ admin }) {
  return (
    <div className="border-y border-line px-5 py-3.5">
      <p className="text-[0.8125rem] text-ink-3">Signed in as</p>
      <p className="truncate font-semibold text-ink" title={admin?.email || undefined}>
        {admin?.name || "Administrator"}
      </p>
      {admin?.kind === "demo" ? (
        <p className="mt-1 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-brass-deep">
          <span aria-hidden="true" className="h-2 w-2 rounded-[1px] bg-brass" />
          Demo session
        </p>
      ) : (
        admin?.email &&
        admin.email !== admin.name && <p className="truncate text-[0.8125rem] text-ink-3">{admin.email}</p>
      )}
    </div>
  );
}

function SessionActions({ canRestore, onRestore, restoring, onSignOut, signingOut }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Link
        to="/"
        className="flex min-h-[44px] items-center gap-3 rounded-md px-4 text-[0.9375rem] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.04] hover:text-ink"
      >
        <ArrowLeft className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
        Public directory
      </Link>
      {canRestore && (
        <button
          type="button"
          onClick={onRestore}
          disabled={restoring}
          className="flex min-h-[44px] items-center gap-3 rounded-md px-4 text-left text-[0.9375rem] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.04] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
          {restoring ? "Restoring sample data…" : "Restore sample data"}
        </button>
      )}
      <button
        type="button"
        onClick={onSignOut}
        disabled={signingOut}
        className="flex min-h-[44px] items-center gap-3 rounded-md px-4 text-left text-[0.9375rem] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.04] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOut className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}

export default function AdminLayout() {
  const { admin, signOut } = useAuth();
  const { confirm, toast } = useFeedback();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const canRestore = getDataMode() !== "live";

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleRestore = async () => {
    const ok = await confirm({
      title: "Restore the sample data?",
      message:
        "Every shop and offer in this browser's copy will be replaced with the original sample data. Changes you've made here will be lost. The real database isn't affected.",
      confirmLabel: "Restore sample data",
      tone: "danger",
    });
    if (!ok) return;
    setRestoring(true);
    try {
      await resetDemoData();
      toast("Sample data restored.");
    } catch (error) {
      toast(error?.message || "The sample data couldn't be restored. Reload the page and try again.", { tone: "error" });
    } finally {
      setRestoring(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/", { replace: true });
    } catch (error) {
      setSigningOut(false);
      toast(error?.message || "Sign-out didn't complete. Check your connection and try again.", { tone: "error" });
    }
  };

  const actionProps = { canRestore, onRestore: handleRestore, restoring, onSignOut: handleSignOut, signingOut };

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only left-3 top-3 z-50 rounded bg-navy px-3 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="px-5 py-5">
          <Link to="/admin" className="inline-flex rounded-md" aria-label="Vista Square admin console overview">
            <Logo subtitle="Admin console" />
          </Link>
        </div>
        <SessionCard admin={admin} />
        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
          <NavItems />
        </nav>
        <div className="border-t border-line px-3 py-3">
          <SessionActions {...actionProps} />
        </div>
      </aside>

      {/* Mobile and tablet top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface lg:hidden">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/admin" className="rounded-md" aria-label="Vista Square admin console overview">
            <Logo subtitle="Admin console" />
          </Link>
          <button
            type="button"
            className="icon-btn h-10 w-10"
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        <div
          id="admin-menu"
          hidden={!menuOpen}
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-surface pb-3"
        >
          <SessionCard admin={admin} />
          <nav aria-label="Admin" className="px-2 py-3 sm:px-4">
            <NavItems onNavigate={() => setMenuOpen(false)} />
          </nav>
          <div className="border-t border-line px-2 pt-3 sm:px-4">
            <SessionActions {...actionProps} />
          </div>
        </div>
      </header>

      <div className="flex min-w-0 flex-col">
        <DataNotice />
        <main id="main" tabIndex={-1} className="flex-1">
          <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
            <ErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={<PageSkeleton label="Loading page" />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
