import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { toast } from "sonner";

export function PropertiesManagement() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    type: "APARTMENT" as const,
    totalUnits: 1,
    description: "",
    amenities: [] as string[],
  });
  const [newAmenity, setNewAmenity] = useState("");

  const properties = useQuery(api.properties.getProperties);
  const createProperty = useMutation(api.properties.createProperty);
  const updateProperty = useMutation(api.properties.updateProperty);
  const deleteProperty = useMutation(api.properties.deleteProperty);

  const propertyTypes = [
    { value: "APARTMENT", label: "Apartment" },
    { value: "HOUSE", label: "House" },
    { value: "CONDO", label: "Condo" },
    { value: "STUDIO", label: "Studio" },
    { value: "OTHER", label: "Other" },
  ];

  const resetForm = () => {
    setFormData({
      name: "",
      address: "",
      type: "APARTMENT",
      totalUnits: 1,
      description: "",
      amenities: [],
    });
    setNewAmenity("");
    setEditingProperty(null);
    setShowAddForm(false);
  };

  const handleEdit = (property: any) => {
    setFormData({
      name: property.name || "",
      address: property.address || "",
      type: property.type || "APARTMENT",
      totalUnits: property.totalUnits || 1,
      description: property.description || "",
      amenities: property.amenities || [],
    });
    setEditingProperty(property);
    setShowAddForm(true);
  };

  const handleDelete = async (propertyId: string, propertyName: string) => {
    if (!confirm(`Are you sure you want to delete property "${propertyName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteProperty({ propertyId: propertyId as any });
      toast.success("Property deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete property: " + (error as Error).message);
    }
  };

  const addAmenity = () => {
    if (newAmenity.trim() && !formData.amenities.includes(newAmenity.trim())) {
      setFormData({
        ...formData,
        amenities: [...formData.amenities, newAmenity.trim()]
      });
      setNewAmenity("");
    }
  };

  const removeAmenity = (amenity: string) => {
    setFormData({
      ...formData,
      amenities: formData.amenities.filter(a => a !== amenity)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error("Property name is required");
      return;
    }

    if (!formData.address.trim()) {
      toast.error("Address is required");
      return;
    }

    if (formData.totalUnits < 1) {
      toast.error("Total units must be at least 1");
      return;
    }

    try {
      if (editingProperty) {
        await updateProperty({
          propertyId: editingProperty._id,
          name: formData.name.trim(),
          address: formData.address.trim(),
          type: formData.type,
          totalUnits: formData.totalUnits,
          description: formData.description.trim() || undefined,
          amenities: formData.amenities.length > 0 ? formData.amenities : undefined,
        });
        toast.success("Property updated successfully!");
      } else {
        await createProperty({
          name: formData.name.trim(),
          address: formData.address.trim(),
          type: formData.type,
          totalUnits: formData.totalUnits,
          description: formData.description.trim() || undefined,
          amenities: formData.amenities.length > 0 ? formData.amenities : undefined,
        });
        toast.success("Property added successfully!");
      }
      resetForm();
    } catch (error) {
      toast.error(`Failed to ${editingProperty ? 'update' : 'add'} property: ` + (error as Error).message);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-IN');
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header - Responsive */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Properties</h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 w-full sm:w-auto"
        >
          Add Property
        </button>
      </div>

      {/* Add/Edit Property Form - Responsive */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">
            {editingProperty ? 'Edit Property' : 'Add New Property'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Property Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  placeholder="e.g., Sunrise Apartments"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Property Type *
                </label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                >
                  {propertyTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Units *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.totalUnits}
                  onChange={(e) => setFormData({ ...formData, totalUnits: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address *
                </label>
                <textarea
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  rows={2}
                  placeholder="Full property address"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                  rows={3}
                  placeholder="Property description and details"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amenities
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newAmenity}
                    onChange={(e) => setNewAmenity(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAmenity())}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                    placeholder="Add amenity (e.g., Parking, Gym, Pool)"
                  />
                  <button
                    type="button"
                    onClick={addAmenity}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Add
                  </button>
                </div>
                {formData.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.amenities.map((amenity, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                      >
                        {amenity}
                        <button
                          type="button"
                          onClick={() => removeAmenity(amenity)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 w-full sm:w-auto"
              >
                {editingProperty ? 'Update Property' : 'Add Property'}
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

      {/* Properties List - Responsive */}
      <div className="bg-white rounded-lg shadow">
        {properties && properties.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-6">
            {properties.map((property) => (
              <div key={property._id} className="border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-medium text-gray-900 truncate">{property.name}</h3>
                    <p className="text-sm text-gray-600 capitalize">{property.type ? property.type.toLowerCase() : 'unknown'}</p>
                  </div>
                  <div className="flex space-x-2 ml-4">
                    <button
                      onClick={() => handleEdit(property)}
                      className="text-blue-600 hover:text-blue-900 px-2 py-1 rounded border border-blue-300 hover:bg-blue-50 text-xs"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(property._id, property.name)}
                      className="text-red-600 hover:text-red-900 px-2 py-1 rounded border border-red-300 hover:bg-red-50 text-xs"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div>
                    <span className="text-sm text-gray-600">Address:</span>
                    <p className="text-sm text-gray-900 mt-1">{property.address}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Total Units:</span>
                    <span className="ml-1 text-sm font-medium text-gray-900">{property.totalUnits}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Added:</span>
                    <span className="ml-1 text-sm text-gray-900">{formatDate(property.createdAt)}</span>
                  </div>
                </div>

                {property.description && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">{property.description}</p>
                )}

                {property.amenities && property.amenities.length > 0 && (
                  <div>
                    <span className="text-sm text-gray-600 block mb-2">Amenities:</span>
                    <div className="flex flex-wrap gap-1">
                      {property.amenities.slice(0, 3).map((amenity, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-700"
                        >
                          {amenity}
                        </span>
                      ))}
                      {property.amenities.length > 3 && (
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-700">
                          +{property.amenities.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="text-gray-500 mb-4">No properties added yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Add your first property
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
