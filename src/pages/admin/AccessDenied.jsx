import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export default function AccessDenied() {
  return (
    <div className="shell py-14 sm:py-20">
      <section aria-labelledby="denied-title" className="panel max-w-2xl p-6 shadow-panel sm:p-10">
        <span className="flex h-11 w-11 items-center justify-center rounded-plate bg-danger-soft text-danger">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 id="denied-title" className="mt-5 font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
          This account doesn&apos;t have admin access
        </h1>
        <p className="mt-3 max-w-prose text-ink-2">
          You signed in successfully, but this account isn&apos;t registered as a Vista Square administrator, so the
          console stays locked. If you should have access, ask the mall office to add your account, then sign in again.
        </p>
        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Link to="/admin_login" className="btn btn-primary">
            Sign in with a different account
          </Link>
          <Link to="/" className="btn btn-secondary">
            Back to the directory
          </Link>
        </div>
      </section>
    </div>
  );
}
