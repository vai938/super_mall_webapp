import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "../ui/Logo";
import { useAuth } from "../../services/auth";
import { SECTIONS } from "./sections";

export default function SiteHeader() {
  const { status, admin } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  const currentHash = location.pathname === "/" ? location.hash.replace("#", "") || "directory" : null;
  const signedIn = status === "signedIn";

  const linkClass = (active) =>
    `relative inline-flex h-16 items-center px-3 text-[0.9375rem] font-semibold transition-colors ${
      active ? "text-ink" : "text-ink-2 hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md supports-[backdrop-filter]:bg-surface/80">
      <a
        href="#main"
        className="sr-only left-3 top-3 z-50 rounded bg-navy px-3 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute"
      >
        Skip to content
      </a>
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link to="/" className="rounded-md" aria-label="Vista Square directory home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center md:flex">
          {SECTIONS.map((s) => {
            const active = currentHash === s.hash;
            return (
              <Link
                key={s.hash}
                to={{ pathname: "/", hash: `#${s.hash}` }}
                aria-current={active ? "page" : undefined}
                className={linkClass(active)}
              >
                {s.label}
                {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[2px] bg-brass" />}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <NavLink to="/admin" className="btn btn-sm btn-secondary">
              Admin console
            </NavLink>
          ) : (
            <NavLink to="/admin_login" className="btn btn-sm btn-ghost">
              Admin sign in
            </NavLink>
          )}
        </div>

        <button
          type="button"
          className="icon-btn md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      <div id="mobile-nav" hidden={!open} className="border-t border-line bg-surface md:hidden">
        <nav aria-label="Main" className="shell flex flex-col py-2">
          {SECTIONS.map((s) => (
            <Link
              key={s.hash}
              to={{ pathname: "/", hash: `#${s.hash}` }}
              aria-current={currentHash === s.hash ? "page" : undefined}
              className={`flex min-h-[48px] items-center border-l-[3px] pl-3 text-base font-semibold ${
                currentHash === s.hash ? "border-brass text-ink" : "border-transparent text-ink-2"
              }`}
            >
              {s.label}
            </Link>
          ))}
          <div className="mt-2 border-t border-line pt-3 pb-1">
            <Link to={signedIn ? "/admin" : "/admin_login"} className="btn btn-secondary w-full">
              {signedIn ? `Admin console${admin?.kind === "demo" ? " (demo)" : ""}` : "Admin sign in"}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
