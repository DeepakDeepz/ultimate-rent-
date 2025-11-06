import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("LANDLORD"), v.literal("TENANT")),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    tenantId: v.optional(v.id("tenants")),
    createdAt: v.number(),
  }).index("by_user_id", ["userId"]),

  tenants: defineTable({
    landlordId: v.id("users"),
    userId: v.optional(v.id("users")),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
    idNumber: v.optional(v.string()),
    idProofNumber: v.optional(v.string()), // Legacy field
    idProofType: v.optional(v.string()), // Legacy field
    isActive: v.optional(v.boolean()), // Legacy field
    occupation: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_landlord", ["landlordId"])
    .index("by_email", ["email"])
    .index("by_phone", ["phone"]),

  properties: defineTable({
    landlordId: v.id("users"),
    name: v.string(),
    address: v.string(),
    type: v.optional(v.union(
      v.literal("APARTMENT"),
      v.literal("HOUSE"),
      v.literal("CONDO"),
      v.literal("STUDIO"),
      v.literal("OTHER")
    )),
    propertyType: v.optional(v.string()), // Legacy field for existing data
    totalUnits: v.number(),
    description: v.optional(v.string()),
    amenities: v.optional(v.array(v.string())),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  }).index("by_landlord", ["landlordId"]),

  leases: defineTable({
    landlordId: v.id("users"),
    tenantId: v.id("tenants"),
    propertyId: v.id("properties"),
    unitNumber: v.string(),
    monthlyRent: v.number(),
    securityDeposit: v.number(),
    leaseStartDate: v.number(),
    leaseEndDate: v.number(),
    rentDueDay: v.number(),
    status: v.union(
      v.literal("ACTIVE"),
      v.literal("EXPIRED"),
      v.literal("TERMINATED")
    ),
    terms: v.optional(v.string()),
    documentIds: v.optional(v.array(v.id("_storage"))),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_landlord", ["landlordId"])
    .index("by_tenant", ["tenantId"])
    .index("by_property", ["propertyId"]),

  payments: defineTable({
    landlordId: v.id("users"),
    tenantId: v.id("tenants"),
    leaseId: v.id("leases"),
    amount: v.number(),
    paymentMethod: v.union(
      v.literal("CASH"),
      v.literal("UPI"),
      v.literal("BANK_TRANSFER"),
      v.literal("CHEQUE"),
      v.literal("ONLINE")
    ),
    paymentDate: v.number(),
    forMonth: v.string(),
    status: v.union(
      v.literal("PAID"),
      v.literal("PENDING"),
      v.literal("OVERDUE")
    ),
    receiptReference: v.optional(v.string()),
    notes: v.optional(v.string()),
    description: v.optional(v.string()),
    receiptImageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_landlord", ["landlordId"])
    .index("by_tenant", ["tenantId"])
    .index("by_lease", ["leaseId"]),

  utilityBills: defineTable({
    landlordId: v.id("users"),
    tenantId: v.id("tenants"),
    leaseId: v.id("leases"),
    billType: v.union(
      v.literal("UTILITIES"),
      v.literal("OTHER")
    ),
    amount: v.number(),
    dueDate: v.number(),
    billingPeriod: v.string(),
    status: v.union(v.literal("PENDING"), v.literal("PAID")),
    description: v.optional(v.string()),
    billImageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_landlord", ["landlordId"])
    .index("by_tenant", ["tenantId"])
    .index("by_lease", ["leaseId"]),

  notifications: defineTable({
    userId: v.id("users"),
    title: v.string(),
    message: v.string(),
    type: v.union(
      v.literal("PAYMENT"),
      v.literal("LEASE"),
      v.literal("UTILITY"),
      v.literal("GENERAL")
    ),
    priority: v.union(
      v.literal("LOW"),
      v.literal("MEDIUM"),
      v.literal("HIGH")
    ),
    isRead: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
