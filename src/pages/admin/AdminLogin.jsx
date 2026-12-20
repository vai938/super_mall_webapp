import { useId, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, FlaskConical, Layers, Store, Tag, Tags } from "lucide-react";
import { useAuth } from "../../services/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CONSOLE_TASKS = [
  { icon: Store, title: "Shops", text: "Add shops, keep unit numbers, owners and contact details up to date." },
  { icon: Tag, title: "Offers", text: "Publish offers with prices and dates. They appear in the public directory while they run." },
  { icon: Layers, title: "Levels", text: "See which shops are on each of the five levels, with their current offers." },
  { icon: Tags, title: "Categories", text: "Check how shops are spread across categories and export any list as CSV." },
];

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address, like name@example.com.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

function SignInForm({ onDemo }) {
  const { signIn, denied } = useAuth();
  const ids = { email: useId(), password: useId(), emailError: useId(), passwordError: useId() };
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [values, setValues] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  const update = (field) => (event) => {
    const value = event.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((e) => ({ ...e, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    const errors = validate(values);
    setFieldErrors(errors);
    setError(null);
    if (errors.email) return emailRef.current?.focus();
    if (errors.password) return passwordRef.current?.focus();

    setPending(true);
    try {
      await signIn(values.email.trim(), values.password);
      // The signed-in state re-renders the page, which redirects into the console.
    } catch (err) {
      setError(err);
      setPending(false);
    }
  };

  const bannerMessage = error?.message || (denied ? "That account isn't set up as a Vista Square administrator." : null);

  return (
    <>
      {bannerMessage && (
        <div role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-ink">
          <p className="font-semibold text-danger">Sign-in didn&apos;t work</p>
          <p className="mt-0.5">{bannerMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor={ids.email} className="field-label">
            Email
          </label>
          <input
            ref={emailRef}
            id={ids.email}
            type="email"
            name="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={values.email}
            onChange={update("email")}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? ids.emailError : undefined}
            className="input"
          />
          {fieldErrors.email && (
            <p id={ids.emailError} className="field-error">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={ids.password} className="field-label">
            Password
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id={ids.password}
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              value={values.password}
              onChange={update("password")}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? ids.passwordError : undefined}
              className="input pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label="Show password"
              className="icon-btn absolute right-0.5 top-1/2 h-10 w-10 -translate-y-1/2"
            >
              {showPassword ? (
                <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p id={ids.passwordError} className="field-error">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-8 border-t border-line pt-6">
        <h2 className="text-base font-bold">No administrator account?</h2>
        <p className="mt-1 text-sm text-ink-2">
          The demo uses a private copy of fictional sample data in this browser and never changes the real database.
        </p>
        <button type="button" onClick={onDemo} className="btn btn-secondary mt-4 w-full">
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          Explore the admin console (demo data)
        </button>
      </div>
    </>
  );
}

function DemoOnly({ onDemo }) {
  return (
    <>
      <div className="rounded-md border border-line bg-canvas px-4 py-3 text-sm text-ink-2">
        <p className="font-semibold text-ink">Sign-in isn&apos;t available here</p>
        <p className="mt-0.5">
          This copy of Vista Square isn&apos;t connected to Firebase, so there are no administrator accounts to sign in
          to.
        </p>
      </div>
      <p className="mt-6 text-[0.9375rem] text-ink-2">
        You can still try every part of the console. The demo uses a private copy of fictional sample data in this
        browser and never changes the real database.
      </p>
      <button type="button" onClick={onDemo} className="btn btn-primary mt-5 w-full">
        <FlaskConical className="h-4 w-4" aria-hidden="true" />
        Explore the admin console (demo data)
      </button>
    </>
  );
}

export default function AdminLogin() {
  const { status, startDemo, canUseFirebaseAuth } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [demoStarted, setDemoStarted] = useState(false);

  if (status === "signedIn" && !demoStarted) {
    return <Navigate to={location.state?.from || "/admin"} replace />;
  }

  const handleDemo = () => {
    setDemoStarted(true);
    startDemo();
    navigate("/admin", { replace: true });
  };

  return (
    <div className="shell py-10 sm:py-14 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-20">
        <section aria-labelledby="sign-in-title" className="panel self-start p-6 shadow-panel sm:p-8">
          <h1 id="sign-in-title" className="font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
            Admin sign in
          </h1>
          <p className="mb-7 mt-1.5 text-ink-3">
            {canUseFirebaseAuth
              ? "For Vista Square staff who manage the shop directory."
              : "Manage the Vista Square shop directory."}
          </p>
          {status === "loading" ? (
            <p role="status" className="text-sm text-ink-3">
              Checking whether you&apos;re already signed in…
            </p>
          ) : canUseFirebaseAuth ? (
            <SignInForm onDemo={handleDemo} />
          ) : (
            <DemoOnly onDemo={handleDemo} />
          )}
        </section>

        <section aria-labelledby="console-note-title" className="lg:pt-4">
          <h2 id="console-note-title" className="text-2xl font-bold tracking-[-0.01em]">
            What the console is for
          </h2>
          <p className="mt-2 max-w-prose text-ink-2">
            The admin console is where the mall office keeps the public directory accurate. Everything visitors see,
            from unit numbers to offer prices, is edited here.
          </p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {CONSOLE_TASKS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 py-4">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brass/60 bg-brass-soft text-brass-deep">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold">{title}</h3>
                  <p className="text-[0.9375rem] text-ink-2">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-prose text-sm text-ink-3">
            Only accounts registered as administrators can make changes. The database checks this on every save, not
            just this page.
          </p>
        </section>
      </div>
    </div>
  );
}
