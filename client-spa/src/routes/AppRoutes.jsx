import { lazy, Suspense } from "react";
import { useAuth } from "../auth/AuthContext";
import LoadingState from "../components/LoadingState";
import Help from "../pages/Help";
import PaymentsIndex from "../pages/payments/PaymentsIndex";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Home from "../pages/Home";
import Login from "../pages/auth/Login";
import RegisterChoice from "../pages/auth/RegisterChoice";
import RegisterClient from "../pages/auth/RegisterClient";
import RegisterDev from "../pages/auth/RegisterDev";
import ClientProfile from "../pages/auth/ClientProfile";
import ClientThanks from "../pages/auth/ClientThanks";
import DevProfile from "../pages/auth/DevProfile";
import DevThanks from "../pages/auth/DevThanks";
import CreateProject from "../pages/projects/CreateProject.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import DefineObjectives from "../pages/projects/DefineObjectives.jsx";
import ReviewSubmit from "../pages/projects/ReviewSubmit.jsx";
import ProjectsIndex from "../pages/projects/ProjectsIndex.jsx";
import MilestonesEdit from "../pages/projects/MilestonesEdit.jsx";
import ProjectEdit from "../pages/projects/ProjectEdit.jsx";
import ProjectShow from "../pages/projects/ProjectShow.jsx";
import ClientProfileView from "../pages/profile/ClientProfileView";
import ClientProfileEdit from "../pages/profile/edit/ClientProfile";
import DevProfileView from "../pages/dev/DevProfileView";
import DevProjectsIndex from "../pages/dev/DevProjectsIndex";

const MasterDashboard = lazy(() => import("../pages/master/MasterDashboard"));

export default function AppRoutes() {
  const { user, loading, sessionError, retrySession } = useAuth();
  if (loading) return <LoadingState label="Checking session…" />;
  if (sessionError) {
    return (
      <main className="container" role="alert">
        <p>{sessionError}</p>
        <button className="btn" onClick={retrySession}>
          Retry
        </button>
      </main>
    );
  }
  if (user?.role === "master") {
    return (
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path="/master" element={<MasterDashboard />} />
          <Route path="*" element={<Navigate to="/master" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Routes>
      <Route
        path="/master/*"
        element={<Navigate to={user ? "/" : "/login"} replace />}
      />
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login key="login" />} />
        <Route
          path="/login/client"
          element={<Login key="client" role="client" />}
        />
        <Route path="/login/dev" element={<Login key="dev" role="dev" />} />
        <Route path="/signup" element={<RegisterChoice />} />
        <Route path="/signup/client" element={<RegisterClient />} />
        <Route path="/signup/dev" element={<RegisterDev />} />
        <Route
          path="/signup/client/profile"
          element={
            <ProtectedRoute roles={["client"]}>
              <ClientProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/signup/client/thanks"
          element={
            <ProtectedRoute roles={["client"]}>
              <ClientThanks />
            </ProtectedRoute>
          }
        />
        <Route path="/signup/dev/profile" element={<DevProfile />} />
        <Route
          path="/signup/dev/thanks"
          element={
            <ProtectedRoute roles={["dev"]}>
              <DevThanks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/new"
          element={
            <ProtectedRoute roles={["client"]}>
              <CreateProject />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/new/objectives"
          element={
            <ProtectedRoute roles={["client"]}>
              <DefineObjectives />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/new/review"
          element={
            <ProtectedRoute roles={["client"]}>
              <ReviewSubmit />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects"
          element={
            <ProtectedRoute roles={["client"]}>
              <ProjectsIndex />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects/:projectId"
          element={
            <ProtectedRoute roles={["client"]}>
              <ProjectShow />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["client"]}>
              <ClientProfileView />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile/edit"
          element={
            <ProtectedRoute roles={["client"]}>
              <ClientProfileEdit />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dev/projects"
          element={
            <ProtectedRoute roles={["dev"]}>
              <DevProjectsIndex />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dev/profile"
          element={
            <ProtectedRoute roles={["dev"]}>
              <DevProfileView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/profile/edit"
          element={
            <ProtectedRoute roles={["dev"]}>
              <DevProfile editing />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/edit"
          element={
            <ProtectedRoute roles={["client"]}>
              <ProjectEdit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/projects/:projectId/milestones/edit"
          element={
            <ProtectedRoute roles={["dev"]}>
              <MilestonesEdit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/projects/:projectId"
          element={
            <ProtectedRoute roles={["dev"]}>
              <ProjectShow />
            </ProtectedRoute>
          }
        />
        <Route
          path="/help"
          element={
            <ProtectedRoute roles={["client"]}>
              <Help />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/help"
          element={
            <ProtectedRoute roles={["dev"]}>
              <Help />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute roles={["client"]}>
              <PaymentsIndex />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/payments"
          element={
            <ProtectedRoute roles={["dev"]}>
              <PaymentsIndex />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
