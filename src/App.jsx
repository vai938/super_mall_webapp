import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import SiteHeader from "./components/layout/SiteHeader";
import SiteFooter from "./components/layout/SiteFooter";
import DataNotice from "./components/ui/DataNotice";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { FeedbackProvider } from "./components/ui/Feedback";
import { LoadingRegion, Skeleton } from "./components/ui/States";
import { AuthProvider } from "./services/auth";
import Home from "./pages/home/Home";
import RequireAdmin from "./pages/admin/RequireAdmin";

const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AccessDenied = lazy(() => import("./pages/admin/AccessDenied"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const ShopList = lazy(() => import("./pages/admin/ShopList"));
const ShopForm = lazy(() => import("./pages/admin/ShopForm"));
const ShopDetail = lazy(() => import("./pages/admin/ShopDetail"));
const OfferEditor = lazy(() => import("./pages/admin/OfferEditor"));
const FloorReport = lazy(() => import("./pages/admin/FloorReport"));
const CategoryReport = lazy(() => import("./pages/admin/CategoryReport"));
const OwnerRegistry = lazy(() => import("./pages/admin/OwnerRegistry"));

function PageFallback() {
  return (
    <LoadingRegion label="Loading page" className="shell space-y-4 py-12">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-64 w-full" />
    </LoadingRegion>
  );
}

function PublicLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <DataNotice />
      <main id="main" className="flex-1" tabIndex={-1}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FeedbackProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/admin_login" element={<AdminLogin />} />
              <Route path="/admin_error" element={<AccessDenied />} />
            </Route>

            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <Suspense fallback={<PageFallback />}>
                    <AdminLayout />
                  </Suspense>
                </RequireAdmin>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="create_shop" element={<ShopForm />} />
              <Route path="edit/:id" element={<ShopForm isEdit />} />
              <Route path="list_of_all_shop" element={<ShopList />} />
              <Route path="view/floor" element={<FloorReport />} />
              <Route path="view/category" element={<CategoryReport />} />
              <Route path="view/shop_owner" element={<OwnerRegistry />} />
              <Route path="view/offer/:id" element={<OfferEditor />} />
              <Route path="view/:id" element={<ShopDetail />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </FeedbackProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
