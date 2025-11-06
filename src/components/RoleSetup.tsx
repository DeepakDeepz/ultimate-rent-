import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function RoleSetup() {
  const [selectedRole, setSelectedRole] = useState<"LANDLORD" | "TENANT" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTenant, setSelectedTenant] = useState<any>(null);

  const createProfile = useMutation(api.users.getOrCreateProfile);
  const linkTenantAccount = useMutation(api.tenants.linkTenantAccount);
  const searchResults = useQuery(
    api.tenants.searchTenantsForLinking,
    selectedRole === "TENANT" && searchTerm.length >= 3 ? { searchTerm } : "skip"
  );

  const handleRoleSubmit = async () => {
    if (!selectedRole) {
      toast.error("Please select a role");
      return;
    }

    if (selectedRole === "TENANT" && !selectedTenant) {
      toast.error("Please select a tenant account to link");
      return;
    }

    setIsSubmitting(true);

    try {
      if (selectedRole === "LANDLORD") {
        await createProfile({ role: "LANDLORD" });
        toast.success("Landlord profile created successfully!");
      } else {
        // First create tenant profile
        await createProfile({ role: "TENANT" });
        
        // Then link to tenant account
        await linkTenantAccount({ tenantId: selectedTenant._id });
        toast.success("Tenant account linked successfully!");
      }
    } catch (error) {
      console.error("Role setup error:", error);
      toast.error("Failed to set up profile: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTenantSelect = (tenant: any) => {
    setSelectedTenant(tenant);
    setSearchTerm(tenant.name);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to RentRoll!</h1>
          <p className="text-gray-600">Please select your role to get started</p>
        </div>

        <div className="space-y-4">
          {/* Role Selection */}
          <div className="space-y-3">
            <button
              onClick={() => {
                setSelectedRole("LANDLORD");
                setSelectedTenant(null);
                setSearchTerm("");
              }}
              className={`w-full p-4 rounded-lg border-2 transition-all ${
                selectedRole === "LANDLORD"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="text-2xl">🏠</div>
                <div className="text-left">
                  <div className="font-semibold">Landlord</div>
                  <div className="text-sm text-gray-600">
                    Manage properties, tenants, and collect rent
                  </div>
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                setSelectedRole("TENANT");
                setSelectedTenant(null);
                setSearchTerm("");
              }}
              className={`w-full p-4 rounded-lg border-2 transition-all ${
                selectedRole === "TENANT"
                  ? "border-green-500 bg-green-50 text-green-700"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="text-2xl">👤</div>
                <div className="text-left">
                  <div className="font-semibold">Tenant</div>
                  <div className="text-sm text-gray-600">
                    View lease details, pay rent, and track bills
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Tenant Account Linking */}
          {selectedRole === "TENANT" && (
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-semibold text-yellow-800 mb-2">Link Your Tenant Account</h3>
              <p className="text-sm text-yellow-700 mb-3">
                Search for your tenant account using your name, phone, or email as provided by your landlord.
              </p>
              
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Search by name, phone, or email..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setSelectedTenant(null);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {searchResults && searchResults.length > 0 && (
                  <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md">
                    {searchResults.map((tenant) => (
                      <button
                        key={tenant._id}
                        onClick={() => handleTenantSelect(tenant)}
                        className={`w-full p-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 ${
                          selectedTenant?._id === tenant._id ? "bg-blue-50 border-blue-200" : ""
                        }`}
                      >
                        <div className="font-medium">{tenant.name}</div>
                        <div className="text-sm text-gray-600">
                          {tenant.email && <span>{tenant.email}</span>}
                          {tenant.phone && <span className="ml-2">{tenant.phone}</span>}
                        </div>
                        {tenant.isLinked && (
                          <div className="text-xs text-green-600 mt-1">✓ Already linked to your account</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {searchTerm.length >= 3 && searchResults && searchResults.length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    <p>No tenant accounts found matching "{searchTerm}"</p>
                    <p className="text-sm mt-1">Please contact your landlord to add your details first.</p>
                  </div>
                )}

                {selectedTenant && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span className="font-medium">Selected: {selectedTenant.name}</span>
                    </div>
                    {selectedTenant.isLinked && (
                      <p className="text-sm text-green-600 mt-1">
                        This account is already linked to you.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleRoleSubmit}
            disabled={
              isSubmitting || 
              !selectedRole || 
              (selectedRole === "TENANT" && !selectedTenant)
            }
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Setting up...</span>
              </div>
            ) : (
              `Continue as ${selectedRole === "LANDLORD" ? "Landlord" : "Tenant"}`
            )}
          </button>

          {selectedRole === "TENANT" && (
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Don't see your account? Contact your landlord to add your details first.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
