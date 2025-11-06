import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { toast } from "sonner";

export function UtilityBillsManagement() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBill, setEditingBill] = useState<any>(null);
  const [formData, setFormData] = useState({
    tenantId: "",
    leaseId: "",
    billType: "UTILITIES" as const,
    amount: 0,
    dueDate: "",
    billingPeriod: "",
    description: "",
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const utilityBills = useQuery(api.utilityBills.getUtilityBills, {});
  const tenants = useQuery(api.tenants.getTenants);
  const leases = useQuery(api.leases.getLeases);
  const createUtilityBill = useMutation(api.utilityBills.createUtilityBill);
  const updateUtilityBill = useMutation(api.utilityBills.updateUtilityBill);
  const updateUtilityBillStatus = useMutation(api.utilityBills.updateUtilityBillStatus);
  const deleteUtilityBill = useMutation(api.utilityBills.deleteUtilityBill);
  const generateUploadUrl = useMutation(api.utilityBills.generateUploadUrl);

  const billTypes = [
    { value: "UTILITIES", label: "Utilities (Water, Electricity, Maintenance)" },
    { value: "OTHER", label: "Other (Internet, Gas, etc.)" },
  ];

  const resetForm = () => {
    setFormData({
      tenantId: "",
      leaseId: "",
      billType: "UTILITIES",
      amount: 0,
      dueDate: "",
      billingPeriod: "",
      description: "",
    });
    setSelectedImage(null);
    setImagePreview(null);
    setEditingBill(null);
    setShowAddForm(false);
  };

  const handleEdit = (bill: any) => {
    setFormData({
      tenantId: bill.tenantId || "",
      leaseId: bill.leaseId || "",
      billType: bill.billType || "UTILITIES",
      amount: bill.amount || 0,
      dueDate: new Date(bill.dueDate).toISOString().split('T')[0],
      billingPeriod: bill.billingPeriod || "",
      description: bill.description || "",
    });
    setImagePreview(bill.imageUrl || null);
    setEditingBill(bill);
    setShowAddForm(true);
  };

  const handleStatusChange = async (billId: string, newStatus: "PENDING" | "PAID") => {
    try {
      await updateUtilityBillStatus({ 
        billId: billId as any, 
        status: newStatus 
      });
      toast.success(`Bill status updated to ${newStatus.toLowerCase()}!`);
    } catch (error) {
      toast.error("Failed to update bill status: " + (error as Error).message);
    }
  };

  const handleDelete = async (billId: string, billType: string) => {
    if (!confirm(`Are you sure you want to delete this ${billType.toLowerCase()} bill? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteUtilityBill({ billId: billId as any });
      toast.success("Utility bill deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete utility bill: " + (error as Error).message);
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

    if (!formData.dueDate) {
      toast.error("Due date is required");
      return;
    }

    if (!formData.billingPeriod.trim()) {
      toast.error("Billing period is required");
      return;
    }

    try {
      let billImageId = editingBill?.billImageId;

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
        billImageId = storageId;
      }

      if (editingBill) {
        await updateUtilityBill({
          billId: editingBill._id,
          billType: formData.billType,
          amount: formData.amount,
          dueDate: new Date(formData.dueDate).getTime(),
          billingPeriod: formData.billingPeriod.trim(),
          status: editingBill.status,
          description: formData.description.trim() || undefined,
          billImageId: billImageId || undefined,
        });
        toast.success("Utility bill updated successfully!");
      } else {
        await createUtilityBill({
          tenantId: formData.tenantId as any,
          leaseId: formData.leaseId as any,
          billType: formData.billType,
          amount: formData.amount,
          dueDate: new Date(formData.dueDate).getTime(),
          billingPeriod: formData.billingPeriod.trim(),
          description: formData.description.trim() || undefined,
          billImageId: billImageId || undefined,
        });
        toast.success("Utility bill added successfully!");
      }
      resetForm();
    } catch (error) {
      toast.error(`Failed to ${editingBill ? 'update' : 'add'} utility bill: ` + (error as Error).message);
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
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const sendToWhatsApp = (bill: any) => {
    if (!bill.tenant?.phone) {
      toast.error("Tenant phone number not available");
      return;
    }
    const cleanPhone = bill.tenant.phone.replace(/\D/g, '');
    const billUrl = `${window.location.origin}/bills/${bill._id}`;
    const billTypeText = bill.billType === "UTILITIES" ? "utility" : "other";
    const message = `Hi ${bill.tenant.name}, Your ${billTypeText} bill for ${bill.billingPeriod} is ready. Amount: ${formatCurrency(bill.amount)}, Due: ${formatDate(bill.dueDate)}. View: ${billUrl}`;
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
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Utility Bills</h1>
          <p className="text-sm text-gray-600 mt-1">📱 Click the WhatsApp button to send bills to tenants instantly!</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 w-full sm:w-auto"
        >
          Add Utility Bill
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">
            {editingBill ? 'Edit Utility Bill' : 'Add New Utility Bill'}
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
                  Bill Type *
                </label>
                <select
                  required
                  value={formData.billType}
                  onChange={(e) => setFormData({ ...formData, billType: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {billTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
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
                  Due Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Billing Period *
                </label>
                <input
                  type="text"
                  required
                  value={formData.billingPeriod}
                  onChange={(e) => setFormData({ ...formData, billingPeriod: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Jan 2024, Q1 2024"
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
                  rows={3}
                  placeholder="For Utilities: specify type (e.g., Electricity, Water, Maintenance). For Others: specify type (e.g., Internet, Gas)"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bill Image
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
                      alt="Bill preview"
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
                {editingBill ? 'Update Bill' : 'Add Bill'}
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

      {/* Bills List */}
      <div className="bg-white rounded-lg shadow">
        {utilityBills && utilityBills.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-6">
            {utilityBills.map((bill) => (
              <div key={bill._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      {bill.billType === "UTILITIES" ? "Utilities" : "Other Bills"}
                    </h3>
                    <p className="text-sm text-gray-600">{bill.tenant?.name}</p>
                    {bill.description && (
                      <p className="text-sm text-blue-600 font-medium">{bill.description}</p>
                    )}
                  </div>
                  <div className="flex flex-col space-y-2">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(bill)}
                        className="text-blue-600 hover:text-blue-900 px-2 py-1 rounded border border-blue-300 hover:bg-blue-50 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(bill._id, bill.billType)}
                        className="text-red-600 hover:text-red-900 px-2 py-1 rounded border border-red-300 hover:bg-red-50 text-xs"
                      >
                        Delete
                      </button>
                    </div>
                    {bill.tenant?.phone && (
                      <button
                        onClick={() => sendToWhatsApp(bill)}
                        className="text-green-600 hover:text-green-900 px-2 py-1 rounded border border-green-300 hover:bg-green-50 text-xs"
                        title="Send to WhatsApp"
                      >
                        📱 WhatsApp
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Amount:</span>
                    <span className="font-medium">{formatCurrency(bill.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Due Date:</span>
                    <span className="font-medium">{formatDate(bill.dueDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Period:</span>
                    <span className="font-medium">{bill.billingPeriod}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Status:</span>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(bill.status)}`}>
                        {bill.status}
                      </span>
                      <select
                        value={bill.status}
                        onChange={(e) => handleStatusChange(bill._id, e.target.value as "PENDING" | "PAID")}
                        className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PAID">PAID</option>
                      </select>
                    </div>
                  </div>
                </div>

                {bill.imageUrl && (
                  <div className="mt-4">
                    <img
                      src={bill.imageUrl}
                      alt="Bill"
                      className="w-full h-32 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => bill.imageUrl && window.open(bill.imageUrl, '_blank')}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 mb-4">No utility bills added yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Add your first utility bill
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
