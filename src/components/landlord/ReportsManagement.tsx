import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { toast } from "sonner";

export function ReportsManagement() {
  const [selectedReport, setSelectedReport] = useState("");
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);

  // Get report data
  const tenantReport = useQuery(api.reports.getTenantReport);
  const paymentReport = useQuery(
    api.reports.getPaymentReport,
    dateRange.startDate && dateRange.endDate
      ? {
          startDate: new Date(dateRange.startDate).getTime(),
          endDate: new Date(dateRange.endDate).getTime(),
        }
      : {}
  );
  const propertyReport = useQuery(api.reports.getPropertyReport);
  const leaseReport = useQuery(api.reports.getLeaseReport);
  const utilityBillReport = useQuery(
    api.reports.getUtilityBillReport,
    dateRange.startDate && dateRange.endDate
      ? {
          startDate: new Date(dateRange.startDate).getTime(),
          endDate: new Date(dateRange.endDate).getTime(),
        }
      : {}
  );

  const reportTypes = [
    { value: "tenants", label: "Tenant Report", description: "Complete tenant information with lease and payment history" },
    { value: "payments", label: "Payment Report", description: "Detailed payment records and transaction history" },
    { value: "properties", label: "Property Report", description: "Property details with occupancy and financial data" },
    { value: "leases", label: "Lease Report", description: "Lease agreements with terms and payment status" },
    { value: "utilities", label: "Utility Bills Report", description: "Utility bill records and payment status" },
  ];

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-IN');
  };

  const convertToCSV = (data: any[], headers: string[]) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header] || '';
          // Escape commas and quotes in CSV
          return typeof value === 'string' && (value.includes(',') || value.includes('"'))
            ? `"${value.replace(/"/g, '""')}"`
            : value;
        }).join(',')
      )
    ].join('\n');
    
    return csvContent;
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generatePDF = (content: string, filename: string) => {
    // Simple HTML to PDF conversion
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${filename}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              h1 { color: #333; }
              .header { margin-bottom: 20px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>RentEase - ${filename}</h1>
              <p>Generated on: ${new Date().toLocaleDateString('en-IN')}</p>
            </div>
            ${content}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    if (!selectedReport) {
      toast.error("Please select a report type");
      return;
    }

    setIsGenerating(true);

    try {
      let data: any[] = [];
      let headers: string[] = [];
      let filename = "";

      switch (selectedReport) {
        case "tenants":
          if (!tenantReport) {
            toast.error("Tenant data not loaded");
            return;
          }
          data = tenantReport.map(tenant => ({
            name: tenant.name,
            email: tenant.email || 'N/A',
            phone: tenant.phone || 'N/A',
            address: tenant.address || 'N/A',
            occupation: tenant.occupation || 'N/A',
            activeLeases: tenant.activeLeases,
            totalLeases: tenant.totalLeases,
            totalPaid: formatCurrency(tenant.totalPaid),
            totalOverdue: formatCurrency(tenant.totalOverdue),
            createdAt: formatDate(tenant.createdAt),
          }));
          headers = ['name', 'email', 'phone', 'address', 'occupation', 'activeLeases', 'totalLeases', 'totalPaid', 'totalOverdue', 'createdAt'];
          filename = "Tenant_Report";
          break;

        case "payments":
          if (!paymentReport) {
            toast.error("Payment data not loaded");
            return;
          }
          data = paymentReport.map(payment => ({
            tenantName: payment.tenantName,
            propertyName: payment.propertyName,
            unitNumber: payment.unitNumber,
            amount: formatCurrency(payment.amount),
            paymentMethod: payment.paymentMethod,
            paymentDate: formatDate(payment.paymentDate),
            forMonth: payment.forMonth,
            status: payment.status,
            description: payment.description || 'N/A',
          }));
          headers = ['tenantName', 'propertyName', 'unitNumber', 'amount', 'paymentMethod', 'paymentDate', 'forMonth', 'status', 'description'];
          filename = "Payment_Report";
          break;

        case "properties":
          if (!propertyReport) {
            toast.error("Property data not loaded");
            return;
          }
          data = propertyReport.map(property => ({
            name: property.name,
            address: property.address,
            type: property.type,
            totalUnits: property.totalUnits,
            activeLeases: property.activeLeases,
            occupancyRate: `${property.occupancyRate}%`,
            monthlyRevenue: formatCurrency(property.monthlyRevenue),
            totalCollected: formatCurrency(property.totalCollected),
            totalOverdue: formatCurrency(property.totalOverdue),
            createdAt: formatDate(property.createdAt),
          }));
          headers = ['name', 'address', 'type', 'totalUnits', 'activeLeases', 'occupancyRate', 'monthlyRevenue', 'totalCollected', 'totalOverdue', 'createdAt'];
          filename = "Property_Report";
          break;

        case "leases":
          if (!leaseReport) {
            toast.error("Lease data not loaded");
            return;
          }
          data = leaseReport.map(lease => ({
            tenantName: lease.tenantName,
            propertyName: lease.propertyName,
            unitNumber: lease.unitNumber,
            monthlyRent: formatCurrency(lease.monthlyRent),
            securityDeposit: formatCurrency(lease.securityDeposit),
            leaseStartDate: formatDate(lease.leaseStartDate),
            leaseEndDate: formatDate(lease.leaseEndDate),
            status: lease.status,
            durationMonths: lease.durationMonths,
            totalPaid: formatCurrency(lease.totalPaid),
            totalOverdue: formatCurrency(lease.totalOverdue),
          }));
          headers = ['tenantName', 'propertyName', 'unitNumber', 'monthlyRent', 'securityDeposit', 'leaseStartDate', 'leaseEndDate', 'status', 'durationMonths', 'totalPaid', 'totalOverdue'];
          filename = "Lease_Report";
          break;

        case "utilities":
          if (!utilityBillReport) {
            toast.error("Utility bill data not loaded");
            return;
          }
          data = utilityBillReport.map(bill => ({
            tenantName: bill.tenantName,
            propertyName: bill.propertyName,
            unitNumber: bill.unitNumber,
            billType: bill.billType,
            amount: formatCurrency(bill.amount),
            dueDate: formatDate(bill.dueDate),
            billingPeriod: bill.billingPeriod,
            status: bill.status,
            description: bill.description || 'N/A',
          }));
          headers = ['tenantName', 'propertyName', 'unitNumber', 'billType', 'amount', 'dueDate', 'billingPeriod', 'status', 'description'];
          filename = "Utility_Bills_Report";
          break;

        default:
          toast.error("Invalid report type");
          return;
      }

      if (dateRange.startDate && dateRange.endDate) {
        filename += `_${dateRange.startDate}_to_${dateRange.endDate}`;
      }

      if (format === 'csv') {
        const csvContent = convertToCSV(data, headers);
        downloadCSV(csvContent, `${filename}.csv`);
        toast.success("CSV report downloaded successfully!");
      } else {
        // Generate HTML table for PDF
        const tableHTML = `
          <table>
            <thead>
              <tr>
                ${headers.map(header => `<th>${header.charAt(0).toUpperCase() + header.slice(1).replace(/([A-Z])/g, ' $1')}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.map(row => `
                <tr>
                  ${headers.map(header => `<td>${row[header] || 'N/A'}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
        generatePDF(tableHTML, filename);
        toast.success("PDF report generated successfully!");
      }
    } catch (error) {
      toast.error("Failed to generate report: " + (error as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Reports & Analytics</h1>
        <p className="text-gray-600">Generate and download comprehensive reports for your property management data</p>
      </div>

      {/* Report Configuration */}
      <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Generate Report</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Report Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Report Type *
            </label>
            <div className="space-y-3">
              {reportTypes.map((type) => (
                <label key={type.value} className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="reportType"
                    value={type.value}
                    checked={selectedReport === type.value}
                    onChange={(e) => setSelectedReport(e.target.value)}
                    className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{type.label}</div>
                    <div className="text-xs text-gray-500">{type.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Date Range (for applicable reports) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range (Optional)
            </label>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Start Date</label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">End Date</label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Date range applies to Payment and Utility Bill reports only
            </p>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-6">
          <button
            onClick={() => handleExport('csv')}
            disabled={!selectedReport || isGenerating}
            className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            {isGenerating ? 'Generating...' : 'Download CSV'}
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={!selectedReport || isGenerating}
            className="bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            {isGenerating ? 'Generating...' : 'Generate PDF'}
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-2xl">👥</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Tenants</p>
              <p className="text-2xl font-bold text-gray-900">{tenantReport?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-2xl">🏠</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Properties</p>
              <p className="text-2xl font-bold text-gray-900">{propertyReport?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <span className="text-2xl">📋</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Leases</p>
              <p className="text-2xl font-bold text-gray-900">{leaseReport?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <span className="text-2xl">💰</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Payments</p>
              <p className="text-2xl font-bold text-gray-900">{paymentReport?.length || 0}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
