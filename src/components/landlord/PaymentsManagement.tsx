import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { toast } from "sonner";

export function PaymentsManagement() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [formData, setFormData] = useState({
    tenantId: "",
    leaseId: "",
    amount: 0,
    paymentMethod: "UPI" as "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "ONLINE",
    paymentDate: "",
    forMonth: "",
    receiptReference: "",
    notes: "",
    description: "",
    status: "PAID" as const,
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const payments = useQuery(api.payments.getPayments, {});
  const tenants = useQuery(api.tenants.getTenants);
  const leases = useQuery(api.leases.getLeases);
  const createPayment = useMutation(api.payments.createPayment);
  const updatePayment = useMutation(api.payments.updatePayment);
  const deletePayment = useMutation(api.payments.deletePayment);
  const generateUploadUrl = useMutation(api.payments.generateUploadUrl);

  const paymentMethods = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" },
    { value: "CHEQUE", label: "Cheque" },
    { value: "ONLINE", label: "Online" },
  ];

  const paymentStatuses = [
    { value: "PAID", label: "Paid" },
    { value: "PENDING", label: "Pending" },
    { value: "OVERDUE", label: "Overdue" },
  ];

  const resetForm = () => {
    setFormData({
      tenantId: "",
      leaseId: "",
      amount: 0,
      paymentMethod: "UPI",
      paymentDate: "",
      forMonth: "",
      receiptReference: "",
      notes: "",
      description: "",
      status: "PAID",
    });
    setSelectedImage(null);
    setImagePreview(null);
    setEditingPayment(null);
    setShowAddForm(false);
  };

  const handleEdit = (payment: any) => {
    setFormData({
      tenantId: payment.tenantId || "",
      leaseId: payment.leaseId || "",
      amount: payment.amount || 0,
      paymentMethod: payment.paymentMethod || "UPI",
      paymentDate: new Date(payment.paymentDate).toISOString().split('T')[0],
      forMonth: payment.forMonth || "",
      receiptReference: payment.receiptReference || "",
      notes: payment.notes || "",
      description: payment.description || "",
      status: payment.status || "PAID",
    });
    setImagePreview(payment.receiptImageUrl || null);
    setEditingPayment(payment);
    setShowAddForm(true);
  };

  const handleDelete = async (paymentId: string, tenantName: string) => {
    if (!confirm(`Are you sure you want to delete this payment for ${tenantName}? This action cannot be undone.`)) {
      return;
    }

    try {
      await deletePayment({ paymentId: paymentId as any });
      toast.success("Payment deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete payment: " + (error as Error).message);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.tenantId) {
      toast.error("Please select a tenant");
      return;
    }

    if (!formData.leaseId) {
      toast.error("Please select a lease");
      return;
    }

    if (formData.amount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }

    if (!formData.paymentDate) {
      toast.error("Payment date is required");
      return;
    }

    if (!formData.forMonth.trim()) {
      toast.error("Payment month is required");
      return;
    }

    if (formData.paymentMethod === "CASH" && !formData.receiptReference.trim()) {
      toast.error("Receipt reference is required for cash payments");
      return;
    }

    try {
      let receiptImageId = editingPayment?.receiptImageId;

      // Upload image if selected
      if (selectedImage) {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedImage.type },
          body: selectedImage,
        });
        
        if (!result.ok) {
          throw new Error("Failed to upload image");
        }
        
        const { storageId } = await result.json();
        receiptImageId = storageId;
      }

      if (editingPayment) {
        await updatePayment({
          paymentId: editingPayment._id,
          amount: formData.amount,
          paymentMethod: formData.paymentMethod,
          paymentDate: new Date(formData.paymentDate).getTime(),
          forMonth: formData.forMonth.trim(),
          status: formData.status,
          receiptReference: formData.receiptReference.trim() || undefined,
          notes: formData.notes.trim() || undefined,
          description: formData.description.trim() || undefined,
          receiptImageId: receiptImageId || undefined,
        });
        toast.success("Payment updated successfully!");
      } else {
        await createPayment({
          tenantId: formData.tenantId as any,
          leaseId: formData.leaseId as any,
          amount: formData.amount,
          paymentMethod: formData.paymentMethod,
          paymentDate: new Date(formData.paymentDate).getTime(),
          forMonth: formData.forMonth.trim(),
          receiptReference: formData.receiptReference.trim() || undefined,
          notes: formData.notes.trim() || undefined,
          description: formData.description.trim() || undefined,
          receiptImageId: receiptImageId || undefined,
        });
        toast.success("Payment added successfully!");
      }
      resetForm();
    } catch (error) {
      toast.error(`Failed to ${editingPayment ? 'update' : 'add'} payment: ` + (error as Error).message);
    }
  };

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

  const sendReceiptToWhatsApp = (payment: any) => {
    if (!payment.tenant?.phone) {
      toast.error("Tenant phone number not available");
      return;
    }
    const cleanPhone = payment.tenant.phone.replace(/\D/g, '');
    const receiptUrl = `${window.location.origin}/receipts/${payment._id}`;
    const message = `Hi ${payment.tenant.name}, Payment receipt for ${payment.forMonth}. Amount: ${formatCurrency(payment.amount)}, Method: ${payment.paymentMethod}, Date: ${formatDate(payment.paymentDate)}. Receipt: ${receiptUrl}`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
    toast.success("WhatsApp opened!");
  };

  // Filter leases based on selected tenant
  const filteredLeases = leases?.filter(lease => 
    !formData.tenantId || lease.tenantId === formData.tenantId
  ) || [];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-sm text-gray-600 mt-1">📱 Send payment receipts to tenants via WhatsApp!</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 w-full sm:w-auto"
        >
          Add Payment
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">
            {editingPayment ? 'Edit Payment' : 'Add New Payment'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tenant *
                </label>
                <select
                  required
                  value={formData.tenantId}
                  onChange={(e) => setFormData({ ...formData, tenantId: e.target.value, leaseId: "" })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Tenant</option>
                  {tenants?.map((tenant) => (
                    <option key={tenant._id} value={tenant._id}>
                      {(tenant as any).name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lease *
                </label>
                <select
                  required
                  value={formData.leaseId}
                  onChange={(e) => setFormData({ ...formData, leaseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={!formData.tenantId}
                >
                  <option value="">Select Lease</option>
                  {filteredLeases.map((lease) => (
                    <option key={lease._id} value={lease._id}>
                      {lease.property?.name} - Unit {lease.unitNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method *
                </label>
                <select
                  required
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {paymentMethods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  For Month *
                </label>
                <input
                  type="text"
                  required
                  value={formData.forMonth}
                  onChange={(e) => setFormData({ ...formData, forMonth: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 2024-01, Jan 2024"
                />
              </div>

              {editingPayment && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status *
                  </label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {paymentStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Receipt Reference {formData.paymentMethod === "CASH" && "*"}
                </label>
                <input
                  type="text"
                  required={formData.paymentMethod === "CASH"}
                  value={formData.receiptReference}
                  onChange={(e) => setFormData({ ...formData, receiptReference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Receipt number or reference"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  placeholder="Payment description or details"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  placeholder="Additional notes"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Receipt Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {imagePreview && (
                  <div className="mt-2">
                    <img
                      src={imagePreview}
                      alt="Receipt preview"
                      className="w-32 h-32 object-cover rounded-lg border"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 w-full sm:w-auto"
              >
                {editingPayment ? 'Update Payment' : 'Add Payment'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 w-full sm:w-auto"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payments List */}
      <div className="bg-white rounded-lg shadow">
        {payments && payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tenant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Property
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{payment.tenant?.name}</div>
                      <div className="text-sm text-gray-500">For: {payment.forMonth}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{payment.lease?.property?.name}</div>
                      <div className="text-sm text-gray-500">Unit {payment.lease?.unitNumber}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {payment.paymentMethod}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(payment.paymentDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(payment.status)}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(payment)}
                          className="text-blue-600 hover:text-blue-900 px-2 py-1 rounded border border-blue-300 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(payment._id, payment.tenant?.name || "Unknown")}
                          className="text-red-600 hover:text-red-900 px-2 py-1 rounded border border-red-300 hover:bg-red-50"
                        >
                          Delete
                        </button>
                        {payment.receiptImageUrl && (
                          <button
                            onClick={() => payment.receiptImageUrl && window.open(payment.receiptImageUrl, '_blank')}
                            className="text-green-600 hover:text-green-900 px-2 py-1 rounded border border-green-300 hover:bg-green-50"
                          >
                            View
                          </button>
                        )}
                        {payment.tenant?.phone && (
                          <button
                            onClick={() => sendReceiptToWhatsApp(payment)}
                            className="text-green-600 hover:text-green-900 px-2 py-1 rounded border border-green-300 hover:bg-green-50"
                            title="Send receipt to WhatsApp"
                          >
                            📱
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 px-4">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
            <p className="text-gray-500 mb-4">No payments recorded yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Add your first payment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
