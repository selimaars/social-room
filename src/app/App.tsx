import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import WorkspaceLayout from "./WorkspaceLayout";
import RequireAuth from "../features/auth/RequireAuth";

const AuthPage = lazy(() => import("../pages/AuthPage"));
const ClientDetailsPage = lazy(() => import("../pages/ClientDetailsPage"));
const ClientsPage = lazy(() => import("../pages/ClientsPage"));
const ContentPlanPage = lazy(() => import("../pages/ContentPlanPage"));
const DashboardPage = lazy(() => import("../pages/DashboardPage"));
const IdeasPage = lazy(() => import("../pages/IdeasPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const ProfilePage = lazy(() => import("../pages/ProfilePage"));
const ReportsPage = lazy(() => import("../pages/ReportsPage"));
const TasksPage = lazy(() => import("../pages/TasksPage"));

function RouteLoading() {
  return (
    <main
      aria-live="polite"
      className="flex min-h-[50vh] items-center justify-center text-sm text-room-muted"
    >
      Загружаем раздел…
    </main>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route element={<WorkspaceLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="clients/:clientId" element={<ClientDetailsPage />} />
            <Route path="content-plan" element={<ContentPlanPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="ideas" element={<IdeasPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  );
}
