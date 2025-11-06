import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignOutButton } from "../SignOutButton";
import { NotificationBell } from "./NotificationBell";
import { TenantsManagement } from "./landlord/TenantsManagement";
import { PropertiesManagement } from "./landlord/PropertiesManagement";
import { LeasesManagement } from "./landlord/LeasesManagement";
import { PaymentsManagement } from "./landlord/PaymentsManagement";
import { UtilityBillsManagement } from "./landlord/UtilityBillsManagement";
import { AnalyticsDashboard } from "./landlord/AnalyticsDashboard";
import { ReportsManagement } from "./landlord/ReportsManagement";

export function LandlordDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const user = useQuery(api.auth.loggedInUser);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "tenants", label: "Tenants", icon: "👥" },
    { id: "properties", label: "Properties", icon: "🏠" },
    { id: "leases", label: "Leases", icon: "📋" },
    { id: "payments", label: "Payments", icon: "💰" },
    { id: "utilities", label: "Utility Bills", icon: "⚡" },
    { id: "reports", label: "Reports", icon: "📈" },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <AnalyticsDashboard />;
      case "tenants":
        return <TenantsManagement />;
      case "properties":
        return <PropertiesManagement />;
      case "leases":
        return <LeasesManagement />;
      case "payments":
        return <PaymentsManagement />;
      case "utilities":
        return <UtilityBillsManagement />;
      case "reports":
        return <ReportsManagement />;
      default:
        return <AnalyticsDashboard />;
    }
  };

  const handleMenuItemClick = (itemId: string) => {
    setActiveTab(itemId);
    setIsMobileMenuOpen(false); // Close mobile menu when item is selected
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Hamburger */}
            <div className="flex items-center">
              {/* Hamburger Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
              
              {/* Logo */}
              <div className="ml-2 lg:ml-0">
                <h1 className="text-xl font-bold text-gray-900">RentEase</h1>
                <p className="text-xs text-gray-500 hidden sm:block">Landlord Portal</p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex space-x-8">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === item.id
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Right side - User info and actions */}
            <div className="flex items-center space-x-4">
              <NotificationBell />
              
              {/* User info */}
              <div className="hidden sm:flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{user?.name || "User"}</p>
                  <p className="text-xs text-gray-500">Landlord</p>
                </div>
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.name?.charAt(0) || "U"}
                  </span>
                </div>
              </div>
              
              <SignOutButton />
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white border-t">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleMenuItemClick(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    activeTab === item.id
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <span className="mr-3">{item.icon}</span>
                  {item.label}
                </button>
              ))}
              
              {/* Mobile User Info */}
              <div className="px-3 py-2 border-t mt-2 pt-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">
                      {user?.name?.charAt(0) || "U"}
                    </span>
                  </div>
                  <div>
                    <p className="text-base font-medium text-gray-900">{user?.name || "User"}</p>
                    <p className="text-sm text-gray-500">Landlord</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black bg-opacity-25"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="relative z-10">
        {renderContent()}
      </main>
    </div>
  );
}
