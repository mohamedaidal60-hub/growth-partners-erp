import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/growth-partners/ProtectedRoute";

// Growth Partners Pages
import LoginPage from "./pages/growth-partners/LoginPage";
import AdminLayout from "./pages/growth-partners/AdminLayout";
import AdminDashboard from "./pages/growth-partners/AdminDashboard";
import AdminAgents from "./pages/growth-partners/AdminAgents";
import AdminImport from "./pages/growth-partners/AdminImport";
import AdminReport from "./pages/growth-partners/AdminReport";
import AgentDashboard from "./pages/growth-partners/AgentDashboard";
import AgentProfile from "./pages/growth-partners/AgentProfile";
import ChangePassword from "./pages/growth-partners/ChangePassword";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Navigate to="/agent" replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      
      {/* Root redirection based on role */}
      <Route path="/" element={<RootRedirect />} />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="agents" element={<AdminAgents />} />
        <Route path="import" element={<AdminImport />} />
        <Route path="report" element={<AdminReport />} />
        <Route path="password" element={<ChangePassword />} />
      </Route>

      {/* Agent Routes */}
      <Route path="/agent" element={
        <ProtectedRoute allowedRoles={['agent']}>
          <AgentDashboard />
        </ProtectedRoute>
      } />
      <Route path="/agent/profile" element={
        <ProtectedRoute allowedRoles={['agent']}>
          <AgentProfile />
        </ProtectedRoute>
      } />
      <Route path="/agent/password" element={
        <ProtectedRoute>
          <ChangePassword />
        </ProtectedRoute>
      } />

      {/* Global Change Password (for forced change) */}
      <Route path="/change-password" element={
        <ProtectedRoute>
          <ChangePassword />
        </ProtectedRoute>
      } />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

