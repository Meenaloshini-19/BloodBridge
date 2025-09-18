import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./contexts/auth-context";
import { ProtectedRoute } from "./components/auth/protected-route";
import { Navbar } from "./components/layout/navbar";
import NotFound from "@/pages/not-found";

// Page imports
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/auth/login";
import RegisterDonorPage from "@/pages/auth/register-donor";
import RegisterHospitalPage from "@/pages/auth/register-hospital";
import DonorDashboard from "@/pages/donor/dashboard";
import HospitalDashboard from "@/pages/hospital/dashboard";
import AdminDashboard from "@/pages/admin/dashboard";

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Switch>
        {/* Public routes */}
        <Route path="/" component={LandingPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/register-donor" component={RegisterDonorPage} />
        <Route path="/register-hospital" component={RegisterHospitalPage} />
        
        {/* Protected donor routes */}
        <Route path="/donor/dashboard">
          <ProtectedRoute allowedRoles={["donor"]}>
            <DonorDashboard />
          </ProtectedRoute>
        </Route>
        
        {/* Protected hospital routes */}
        <Route path="/hospital/dashboard">
          <ProtectedRoute allowedRoles={["hospital"]}>
            <HospitalDashboard />
          </ProtectedRoute>
        </Route>
        
        {/* Protected admin routes */}
        <Route path="/admin/dashboard">
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        </Route>
        
        {/* Fallback to 404 */}
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
