import { Navigate, Route, Routes } from "react-router-dom";
import WorkspaceLayout from "./WorkspaceLayout";
import RequireAuth from "../features/auth/RequireAuth";
import AuthPage from "../pages/AuthPage";
import ClientDetailsPage from "../pages/ClientDetailsPage";
import ClientsPage from "../pages/ClientsPage";
import ContentPlanPage from "../pages/ContentPlanPage";
import DashboardPage from "../pages/DashboardPage";
import IdeasPage from "../pages/IdeasPage";
import NotFoundPage from "../pages/NotFoundPage";
import ProfilePage from "../pages/ProfilePage";
import ReportsPage from "../pages/ReportsPage";
import TasksPage from "../pages/TasksPage";

export default function App() {
  return (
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
  );
}
