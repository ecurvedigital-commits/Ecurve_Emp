import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import PunchIn from "./pages/PunchIn";
import Dashboard from "./pages/Dashboard";
import TrainerLogin from "./pages/TrainerLogin";
import TrainerDashboard from "./pages/TrainerDashboard";
import ContentCreatorLogin from "./pages/ContentCreatorLogin";
import ContentCreatorDashboard from "./pages/ContentCreatorDashboard";

const getDashboardPath = (accountType) => {
  if (accountType === "trainer") return "/trainer-dashboard";
  if (accountType === "content_creator") return "/content-creator-dashboard";
  return "/dashboard";
};

const getLoginPath = (accountType) =>
  accountType === "trainer"
    ? "/trainer-login"
    : accountType === "content_creator"
      ? "/content-creator-login"
      : "/login";

const ProtectedRoute = ({ children, accountType = "employee" }) => {
  const token = localStorage.getItem("token");
  const currentAccountType = localStorage.getItem("accountType") || "employee";

  if (!token) {
    return <Navigate to={getLoginPath(accountType)} replace />;
  }

  if (currentAccountType !== accountType) {
    return <Navigate to={getDashboardPath(currentAccountType)} replace />;
  }

  return children;
};

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  const accountType = localStorage.getItem("accountType") || "employee";
  return token ? (
    <Navigate to={getDashboardPath(accountType)} replace />
  ) : (
    children
  );
};

function App() {
  return (
    // basename="/erp" add kiya hai
    <BrowserRouter basename="/erp">
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/trainer-login"
          element={
            <PublicRoute>
              <TrainerLogin />
            </PublicRoute>
          }
        />

        <Route
          path="/content-creator-login"
          element={
            <PublicRoute>
              <ContentCreatorLogin />
            </PublicRoute>
          }
        />

        <Route
          path="/content-creator-dashboard"
          element={
            <ProtectedRoute accountType="content_creator">
              <ContentCreatorDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/trainer-dashboard"
          element={
            <ProtectedRoute accountType="trainer">
              <TrainerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/punch-in"
          element={
            <ProtectedRoute>
              <PunchIn />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
