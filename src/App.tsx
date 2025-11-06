import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { EnhancedSignInForm } from "./components/EnhancedSignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { LandlordDashboard } from "./components/LandlordDashboard";
import { TenantDashboard } from "./components/TenantDashboard";
import { RoleSetup } from "./components/RoleSetup";
import { NotificationBell } from "./components/NotificationBell";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <h2 className="text-xl font-semibold text-primary">RentRoll</h2>
        <div className="flex items-center gap-4">
          <Authenticated>
            <NotificationBell />
          </Authenticated>
          <SignOutButton />
        </div>
      </header>
      <main className="flex-1">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const userProfile = useQuery(api.users.getCurrentProfile);

  if (loggedInUser === undefined || userProfile === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <Unauthenticated>
        <div className="flex items-center justify-center min-h-[400px] p-8">
          <div className="w-full max-w-md mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-primary mb-4">RentRoll</h1>
              <p className="text-xl text-secondary">Multi-User Property Management Platform</p>
              <p className="text-sm text-gray-600 mt-2">For Landlords and Tenants in India 🇮🇳</p>
            </div>
            <EnhancedSignInForm />
          </div>
        </div>
      </Unauthenticated>

      <Authenticated>
        {!userProfile?.profile ? (
          <RoleSetup />
        ) : userProfile.profile.role === "LANDLORD" ? (
          <LandlordDashboard />
        ) : (
          <TenantDashboard />
        )}
      </Authenticated>
    </div>
  );
}
