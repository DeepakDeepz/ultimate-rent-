import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export function AnalyticsDashboard() {
  const paymentAnalytics = useQuery(api.payments.getPaymentAnalytics);
  const leases = useQuery(api.leases.getLeases);
  const tenants = useQuery(api.tenants.getTenants);
  const properties = useQuery(api.properties.getProperties);

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const activeLeases = leases?.filter(lease => lease.status === "ACTIVE") || [];
  const expiredLeases = leases?.filter(lease => lease.status === "EXPIRED") || [];
  const terminatedLeases = leases?.filter(lease => lease.status === "TERMINATED") || [];

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Analytics Dashboard</h1>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2-2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Properties</p>
              <p className="text-2xl font-bold text-gray-900">{properties?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Tenants</p>
              <p className="text-2xl font-bold text-gray-900">{tenants?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Leases</p>
              <p className="text-2xl font-bold text-gray-900">{activeLeases.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Collection Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {paymentAnalytics ? `${paymentAnalytics.collectionRate}%` : "0%"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Financial Overview</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Monthly Rent Due</span>
              <span className="text-lg font-semibold text-green-600">
                {paymentAnalytics ? formatCurrency(paymentAnalytics.totalMonthlyRentDue) : formatCurrency(0)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Overdue</span>
              <span className="text-lg font-semibold text-red-600">
                {paymentAnalytics ? formatCurrency(paymentAnalytics.totalOverdueAmount) : formatCurrency(0)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Payments</span>
              <span className="text-lg font-semibold text-blue-600">
                {paymentAnalytics ? paymentAnalytics.totalPayments : 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Paid Payments</span>
              <span className="text-lg font-semibold text-green-600">
                {paymentAnalytics ? paymentAnalytics.paidPayments : 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Lease Status Distribution</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Active Leases</span>
              <span className="text-lg font-semibold text-green-600">{activeLeases.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Expired Leases</span>
              <span className="text-lg font-semibold text-red-600">{expiredLeases.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Terminated Leases</span>
              <span className="text-lg font-semibold text-gray-600">{terminatedLeases.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Leases</span>
              <span className="text-lg font-semibold text-blue-600">{leases?.length || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Methods Breakdown */}
      {paymentAnalytics?.paymentMethodBreakdown && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment Methods Breakdown</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Object.entries(paymentAnalytics.paymentMethodBreakdown).map(([method, amount]) => (
              <div key={method} className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">{method.replace('_', ' ')}</p>
                <p className="text-lg font-semibold text-gray-900">{formatCurrency(amount)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
