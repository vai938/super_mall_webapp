import { Link } from "react-router-dom";
import Logo from "../ui/Logo";
import { SECTIONS } from "./sections";

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="shell grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo subtitle="Shop directory and offers" />
          <p className="mt-4 text-sm text-ink-3">
            Find shops by level and unit number, check current offers and compare products before you visit.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-bold">Visit</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.hash}>
                <Link to={{ pathname: "/", hash: `#${s.hash}` }} className="text-ink-2 hover:text-ink">
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-bold">Mall office</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/admin_login" className="text-ink-2 hover:text-ink">
                Admin sign in
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/vai938/super_mall_webapp"
                className="text-ink-2 hover:text-ink"
                rel="noreferrer"
                target="_blank"
              >
                Source code
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
