import { Database, FlaskConical } from "lucide-react";
import { getDataMode } from "../../services/mallStore";
import { useAuth } from "../../services/auth";

/** Explains where the data on screen comes from when it isn't the live database. */
export default function DataNotice({ className = "" }) {
  const { admin, signOut } = useAuth();
  const mode = getDataMode();
  if (mode === "live") return null;

  const isSandbox = mode === "sandbox" || admin?.kind === "demo";

  return (
    <div className={`border-b border-signal/60 bg-signal-soft ${className}`}>
      <div className="shell flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[0.8125rem] leading-snug text-ink">
        {isSandbox ? (
          <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <p className="flex-1">
          {isSandbox ? (
            <>
              <strong className="font-semibold">Demo session.</strong> You&apos;re working on a private copy of the
              sample data. Changes stay in this browser.
            </>
          ) : (
            <>
              <strong className="font-semibold">Demo data.</strong> This copy isn&apos;t connected to Firebase, so it
              shows fictional sample shops stored in your browser.
            </>
          )}
        </p>
        {admin?.kind === "demo" && (
          <button type="button" onClick={signOut} className="link text-[0.8125rem]">
            End demo session
          </button>
        )}
      </div>
    </div>
  );
}
