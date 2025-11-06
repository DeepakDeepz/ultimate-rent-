import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignOutButton } from "../SignOutButton";
import { NotificationBell } from "./NotificationBell";

export function TenantDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const user = useQuery(api.auth.loggedInUser);
  const userProfile = useQuery(api.users.getCurrentProfile);
  const leases = useQuery(api.leases.getLeases);
  const payments = useQuery(api.payments.getPayments, {});
  const utilityBills = useQuery(api.utilityBills.getUtilityBills, {});

  const menuItems = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "lease", label: "Lease Details", icon: "📋" },
    { id: "payments", label: "Payments", icon: "💰" },
    { id: "utilities", label: "Utility Bills", icon: "⚡" },
  ];

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-IN');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID": return "bg-green-100 text-green-800";
      case "PENDING": return "bg-yellow-100 text-yellow-800";
      case "OVERDUE": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const handleMenuItemClick = (itemId: string) => {
    setActiveTab(itemId);
    setIsMobileMenuOpen(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">Dashboard Overview</h1>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
              <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <span className="text-2xl">🏠</span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Leases</p>
                    <p className="text-2xl font-bold text-gray-900">{leases?.length || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <span className="text-2xl">💰</span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Paid Payments</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {payments?.filter(p => p.status === "PAID").length || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <span className="text-2xl">⚡</span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Utility Bills</p>
                    <p className="text-2xl font-bold text-gray-900">{utilityBills?.length || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <span className="text-2xl">⏰</span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Pending Bills</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {(payments?.filter(p => p.status === "PENDING").length || 0) + 
                       (utilityBills?.filter(b => b.status === "PENDING").length || 0)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 sm:p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
              </div>
              <div className="p-4 sm:p-6">
                <p className="text-gray-500 text-center py-8">No recent activity to display</p>
              </div>
            </div>
          </div>
        );

      case "lease":
        return (
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">Lease Details</h1>
            
            {leases && leases.length > 0 ? (
              <div className="space-y-6">
                {leases.map((lease) => (
                  <div key={lease._id} className="bg-white rounded-lg shadow p-4 sm:p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Property Information</h3>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-600">Property:</span>
                            <span className="ml-2 text-sm text-gray-900">{lease.property?.name}</span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-600">Unit:</span>
                            <span className="ml-2 text-sm text-gray-900">{lease.unitNumber}</span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-600">Address:</span>
                            <span className="ml-2 text-sm text-gray-900">{lease.property?.address}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Lease Terms</h3>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-600">Monthly Rent:</span>
                            <span className="ml-2 text-sm text-gray-900">{formatCurrency(lease.monthlyRent)}</span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-600">Security Deposit:</span>
                            <span className="ml-2 text-sm text-gray-900">{formatCurrency(lease.securityDeposit)}</span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-600">Lease Period:</span>
                            <span className="ml-2 text-sm text-gray-900">
                              {formatDate(lease.leaseStartDate)} to {formatDate(lease.leaseEndDate)}
                            </span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-600">Rent Due Day:</span>
                            <span className="ml-2 text-sm text-gray-900">{lease.rentDueDay} of each month</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {lease.terms && (
                      <div className="mt-6 pt-6 border-t">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Additional Terms</h3>
                        <p className="text-sm text-gray-700">{lease.terms}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500">No active lease found</p>
              </div>
            )}
          </div>
        );

      case "payments":
        return (
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">Payment History</h1>
            
            {payments && payments.length > 0 ? (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Payment Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {payments.map((payment) => (
                        <tr key={payment._id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Rent - {payment.forMonth}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(payment.paymentDate)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(payment.status)}`}>
                              {payment.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500">No payment records found</p>
              </div>
            )}
          </div>
        );

      case "utilities":
        return (
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">Utility Bills</h1>
            
            {utilityBills && utilityBills.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {utilityBills.map((bill) => (
                  <div key={bill._id} className="bg-white rounded-lg shadow p-4 sm:p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">
                          {bill.billType === "UTILITIES" ? "Utilities" : "Other Bills"}
                        </h3>
                        <p className="text-sm text-gray-600">{bill.billingPeriod}</p>
                        {bill.description && (
                          <p className="text-sm text-blue-600 font-medium">{bill.description}</p>
                        )}
                      </div>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(bill.status)}`}>
                        {bill.status}
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Amount:</span>
                        <span className="font-medium">{formatCurrency(bill.amount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Due Date:</span>
                        <span className="font-medium">{formatDate(bill.dueDate)}</span>
                      </div>
                    </div>

                    {bill.description && (
                      <p className="text-sm text-gray-600 mt-4">{bill.description}</p>
                    )}

                    {bill.imageUrl && (
                      <div className="mt-4">
                        <img
                          src={bill.imageUrl}
                          alt="Utility Bill"
                          className="w-full h-32 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => bill.imageUrl && window.open(bill.imageUrl, '_blank')}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500">No utility bills found</p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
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
                <p className="text-xs text-gray-500 hidden sm:block">Tenant Portal</p>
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
                  <p className="text-xs text-gray-500">Tenant</p>
                </div>
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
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
                  <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">
                      {user?.name?.charAt(0) || "U"}
                    </span>
                  </div>
                  <div>
                    <p className="text-base font-medium text-gray-900">{user?.name || "User"}</p>
                    <p className="text-sm text-gray-500">Tenant</p>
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
