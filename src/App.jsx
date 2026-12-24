import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ChatLauncher from "./components/ChatLauncher.jsx";
import BscLauncher from "./components/BscWidget.jsx";
import Login from "./pages/Login";
import PunchIn from "./pages/PunchIn";
import Dashboard from "./pages/Dashboard";
import TrainerLogin from "./pages/TrainerLogin";
import TrainerDashboard from "./pages/TrainerDashboard";
import ContentCreatorLogin from "./pages/ContentCreatorLogin";
import ContentCreatorDashboard from "./pages/ContentCreatorDashboard";
import MarketingLogin from "./pages/MarketingLogin";
import MarketingDashboard from "./pages/MarketingDashboard";
import MeetingCoordinatorLogin from "./pages/MeetingCoordinatorLogin";
import MeetingCoordinatorDashboard from "./pages/MeetingCoordinatorDashboard";
import LeadGeneratorLogin from "./pages/LeadGeneratorLogin";
import LeadGeneratorDashboard from "./pages/LeadGeneratorDashboard";

const getDashboardPath = (accountType) => {
  if (accountType === "trainer") return "/trainer-dashboard";
  if (accountType === "content_creator") return "/content-creator-dashboard";
  if (accountType === "marketing_employee") return "/marketing-dashboard";
  if (accountType === "meeting_coordinator")
    return "/meeting-coordinator-dashboard";
  if (accountType === "lead_generator") return "/lead-generator-dashboard";
  return "/dashboard";
};

const getLoginPath = (accountType) => {
  if (accountType === "trainer") return "/trainer-login";
  if (accountType === "content_creator") return "/content-creator-login";
  if (accountType === "marketing_employee") return "/marketing-login";
  if (accountType === "meeting_coordinator")
    return "/meeting-coordinator-login";
  if (accountType === "lead_generator") return "/lead-generator-login";
  return "/login";
};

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
  const basename = import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

  return (
    <BrowserRouter basename={basename}>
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
          path="/marketing-login"
          element={
            <PublicRoute>
              <MarketingLogin />
            </PublicRoute>
          }
        />
        <Route
          path="/meeting-coordinator-login"
          element={
            <PublicRoute>
              <MeetingCoordinatorLogin />
            </PublicRoute>
          }
        />
        <Route
          path="/lead-generator-login"
          element={
            <PublicRoute>
              <LeadGeneratorLogin />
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
          path="/marketing-dashboard"
          element={
            <ProtectedRoute accountType="marketing_employee">
              <MarketingDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/meeting-coordinator-dashboard"
          element={
            <ProtectedRoute accountType="meeting_coordinator">
              <MeetingCoordinatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lead-generator-dashboard"
          element={
            <ProtectedRoute accountType="lead_generator">
              <LeadGeneratorDashboard />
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
      <ChatLauncher />
      <BscLauncher />
    </BrowserRouter>
  );
}

export default App;
