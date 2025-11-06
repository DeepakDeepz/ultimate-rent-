import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";

// Helper function to get user context
async function getUserContext(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }

  const profile = await ctx.db
    .query("userProfiles")
    .withIndex("by_user_id", (q: any) => q.eq("userId", userId))
    .unique();

  if (!profile) {
    throw new Error("User profile not found");
  }

  return { userId, profile };
}

// Generate upload URL for lease documents
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const { profile } = await getUserContext(ctx);
    
    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }
    
    return await ctx.storage.generateUploadUrl();
  },
});

// Create a new lease (Landlord only)
export const createLease = mutation({
  args: {
    tenantId: v.id("tenants"),
    propertyId: v.id("properties"),
    unitNumber: v.string(),
    monthlyRent: v.number(),
    securityDeposit: v.number(),
    leaseStartDate: v.number(),
    leaseEndDate: v.number(),
    rentDueDay: v.number(),
    terms: v.optional(v.string()),
    documentIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify tenant belongs to this landlord
    const tenant = await ctx.db.get(args.tenantId);
    if (!tenant || tenant.landlordId !== userId) {
      throw new Error("Tenant not found or access denied");
    }

    // Verify property belongs to this landlord
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.landlordId !== userId) {
      throw new Error("Property not found or access denied");
    }

    // Check for existing active lease for the same unit
    const existingLease = await ctx.db
      .query("leases")
      .withIndex("by_property", (q) => q.eq("propertyId", args.propertyId))
      .filter((q) => 
        q.and(
          q.eq(q.field("unitNumber"), args.unitNumber),
          q.eq(q.field("status"), "ACTIVE")
        )
      )
      .unique();

    if (existingLease) {
      throw new Error("An active lease already exists for this unit");
    }

    return await ctx.db.insert("leases", {
      landlordId: userId,
      tenantId: args.tenantId,
      propertyId: args.propertyId,
      unitNumber: args.unitNumber,
      monthlyRent: args.monthlyRent,
      securityDeposit: args.securityDeposit,
      leaseStartDate: args.leaseStartDate,
      leaseEndDate: args.leaseEndDate,
      rentDueDay: args.rentDueDay,
      status: "ACTIVE",
      terms: args.terms,
      documentIds: args.documentIds,
      createdAt: Date.now(),
    });
  },
});

// Update lease (Landlord only)
export const updateLease = mutation({
  args: {
    leaseId: v.id("leases"),
    tenantId: v.id("tenants"),
    propertyId: v.id("properties"),
    unitNumber: v.string(),
    monthlyRent: v.number(),
    securityDeposit: v.number(),
    leaseStartDate: v.number(),
    leaseEndDate: v.number(),
    rentDueDay: v.number(),
    terms: v.optional(v.string()),
    documentIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify lease belongs to this landlord
    const lease = await ctx.db.get(args.leaseId);
    if (!lease || lease.landlordId !== userId) {
      throw new Error("Lease not found or access denied");
    }

    // Verify tenant belongs to this landlord
    const tenant = await ctx.db.get(args.tenantId);
    if (!tenant || tenant.landlordId !== userId) {
      throw new Error("Tenant not found or access denied");
    }

    // Verify property belongs to this landlord
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.landlordId !== userId) {
      throw new Error("Property not found or access denied");
    }

    // Check for existing active lease for the same unit (excluding current lease)
    if (args.propertyId !== lease.propertyId || args.unitNumber !== lease.unitNumber) {
      const existingLease = await ctx.db
        .query("leases")
        .withIndex("by_property", (q) => q.eq("propertyId", args.propertyId))
        .filter((q) => 
          q.and(
            q.eq(q.field("unitNumber"), args.unitNumber),
            q.eq(q.field("status"), "ACTIVE"),
            q.neq(q.field("_id"), args.leaseId)
          )
        )
        .unique();

      if (existingLease) {
        throw new Error("An active lease already exists for this unit");
      }
    }

    await ctx.db.patch(args.leaseId, {
      tenantId: args.tenantId,
      propertyId: args.propertyId,
      unitNumber: args.unitNumber,
      monthlyRent: args.monthlyRent,
      securityDeposit: args.securityDeposit,
      leaseStartDate: args.leaseStartDate,
      leaseEndDate: args.leaseEndDate,
      rentDueDay: args.rentDueDay,
      terms: args.terms,
      documentIds: args.documentIds,
      updatedAt: Date.now(),
    });

    return args.leaseId;
  },
});

// Delete lease (Landlord only)
export const deleteLease = mutation({
  args: {
    leaseId: v.id("leases"),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify lease belongs to this landlord
    const lease = await ctx.db.get(args.leaseId);
    if (!lease || lease.landlordId !== userId) {
      throw new Error("Lease not found or access denied");
    }

    // Check if lease has associated payments
    const payments = await ctx.db
      .query("payments")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .collect();

    if (payments.length > 0) {
      throw new Error("Cannot delete lease with associated payments. Please delete payments first.");
    }

    // Check if lease has associated utility bills
    const utilityBills = await ctx.db
      .query("utilityBills")
      .withIndex("by_lease", (q) => q.eq("leaseId", args.leaseId))
      .collect();

    if (utilityBills.length > 0) {
      throw new Error("Cannot delete lease with associated utility bills. Please delete utility bills first.");
    }

    // Delete the lease
    await ctx.db.delete(args.leaseId);

    return { success: true };
  },
});

// Update lease status (Landlord only)
export const updateLeaseStatus = mutation({
  args: {
    leaseId: v.id("leases"),
    status: v.union(
      v.literal("ACTIVE"),
      v.literal("EXPIRED"),
      v.literal("TERMINATED")
    ),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify lease belongs to this landlord
    const lease = await ctx.db.get(args.leaseId);
    if (!lease || lease.landlordId !== userId) {
      throw new Error("Lease not found or access denied");
    }

    await ctx.db.patch(args.leaseId, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return args.leaseId;
  },
});

// Get leases with role-based access control
export const getLeases = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    let leases;

    if (profile.role === "LANDLORD") {
      // Landlord sees all their leases
      leases = await ctx.db
        .query("leases")
        .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
        .order("desc")
        .collect();
    } else if (profile.role === "TENANT") {
      // Tenant sees only their leases
      if (!profile.tenantId) {
        return [];
      }
      leases = await ctx.db
        .query("leases")
        .withIndex("by_tenant", (q) => q.eq("tenantId", profile.tenantId))
        .order("desc")
        .collect();
    } else {
      return [];
    }

    // Enrich with tenant and property data
    const enrichedLeases = await Promise.all(
      leases.map(async (lease) => {
        const tenant = await ctx.db.get(lease.tenantId);
        const property = await ctx.db.get(lease.propertyId);
        
        // Get document URLs for lease documents
        const documentUrls = lease.documentIds ? await Promise.all(
          lease.documentIds.map(async (docId) => {
            const url = await ctx.storage.getUrl(docId);
            return { id: docId, url };
          })
        ) : [];

        return {
          ...lease,
          tenant,
          property,
          documentUrls,
        };
      })
    );

    return enrichedLeases;
  },
});

// Get lease analytics for landlord dashboard
export const getLeaseAnalytics = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    const leases = await ctx.db
      .query("leases")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    const activeLeases = leases.filter(lease => lease.status === "ACTIVE");
    const expiredLeases = leases.filter(lease => lease.status === "EXPIRED");
    const terminatedLeases = leases.filter(lease => lease.status === "TERMINATED");

    // Calculate expiring leases (within next 30 days)
    const thirtyDaysFromNow = Date.now() + (30 * 24 * 60 * 60 * 1000);
    const expiringLeases = activeLeases.filter(lease => lease.leaseEndDate <= thirtyDaysFromNow);

    return {
      totalLeases: leases.length,
      activeLeases: activeLeases.length,
      expiredLeases: expiredLeases.length,
      terminatedLeases: terminatedLeases.length,
      expiringLeases: expiringLeases.length,
    };
  },
});
