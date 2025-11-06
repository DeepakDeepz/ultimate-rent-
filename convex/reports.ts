import { query } from "./_generated/server";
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

// Get comprehensive tenant report data
export const getTenantReport = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    const tenants = await ctx.db
      .query("tenants")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    // Enrich with lease and payment data
    const enrichedTenants = await Promise.all(
      tenants.map(async (tenant) => {
        const leases = await ctx.db
          .query("leases")
          .withIndex("by_tenant", (q) => q.eq("tenantId", tenant._id))
          .collect();

        const payments = await ctx.db
          .query("payments")
          .withIndex("by_tenant", (q) => q.eq("tenantId", tenant._id))
          .collect();

        const activeLeases = leases.filter(lease => lease.status === "ACTIVE");
        const totalPaid = payments.filter(p => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0);
        const totalOverdue = payments.filter(p => p.status === "OVERDUE").reduce((sum, p) => sum + p.amount, 0);

        return {
          ...tenant,
          activeLeases: activeLeases.length,
          totalLeases: leases.length,
          totalPayments: payments.length,
          totalPaid,
          totalOverdue,
          lastPaymentDate: payments.length > 0 ? Math.max(...payments.map(p => p.paymentDate)) : null,
        };
      })
    );

    return enrichedTenants;
  },
});

// Get comprehensive payment report data
export const getPaymentReport = query({
  args: {
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    let payments = await ctx.db
      .query("payments")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    // Apply date filters if provided
    if (args.startDate) {
      payments = payments.filter(p => p.paymentDate >= args.startDate!);
    }
    if (args.endDate) {
      payments = payments.filter(p => p.paymentDate <= args.endDate!);
    }

    // Enrich with tenant and lease data
    const enrichedPayments = await Promise.all(
      payments.map(async (payment) => {
        const tenant = await ctx.db.get(payment.tenantId);
        const lease = await ctx.db.get(payment.leaseId);
        const property = lease ? await ctx.db.get(lease.propertyId) : null;

        return {
          ...payment,
          tenantName: tenant?.name || "Unknown",
          tenantEmail: tenant?.email || "",
          tenantPhone: tenant?.phone || "",
          propertyName: property?.name || "Unknown",
          propertyAddress: property?.address || "",
          unitNumber: lease?.unitNumber || "",
        };
      })
    );

    return enrichedPayments;
  },
});

// Get comprehensive property report data
export const getPropertyReport = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    const properties = await ctx.db
      .query("properties")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    // Enrich with lease and financial data
    const enrichedProperties = await Promise.all(
      properties.map(async (property) => {
        const leases = await ctx.db
          .query("leases")
          .withIndex("by_property", (q) => q.eq("propertyId", property._id))
          .collect();

        const activeLeases = leases.filter(lease => lease.status === "ACTIVE");
        const totalRevenue = leases.reduce((sum, lease) => {
          // Calculate total revenue from all payments for this property
          return sum + lease.monthlyRent;
        }, 0);

        // Get all payments for this property
        const propertyPayments = await Promise.all(
          leases.map(async (lease) => {
            return await ctx.db
              .query("payments")
              .withIndex("by_lease", (q) => q.eq("leaseId", lease._id))
              .collect();
          })
        );

        const allPayments = propertyPayments.flat();
        const totalCollected = allPayments.filter(p => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0);
        const totalOverdue = allPayments.filter(p => p.status === "OVERDUE").reduce((sum, p) => sum + p.amount, 0);

        return {
          ...property,
          totalLeases: leases.length,
          activeLeases: activeLeases.length,
          occupancyRate: property.totalUnits > 0 ? Math.round((activeLeases.length / property.totalUnits) * 100) : 0,
          monthlyRevenue: activeLeases.reduce((sum, lease) => sum + lease.monthlyRent, 0),
          totalCollected,
          totalOverdue,
          totalPayments: allPayments.length,
        };
      })
    );

    return enrichedProperties;
  },
});

// Get comprehensive lease report data
export const getLeaseReport = query({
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

    // Enrich with tenant and property data
    const enrichedLeases = await Promise.all(
      leases.map(async (lease) => {
        const tenant = await ctx.db.get(lease.tenantId);
        const property = await ctx.db.get(lease.propertyId);

        const payments = await ctx.db
          .query("payments")
          .withIndex("by_lease", (q) => q.eq("leaseId", lease._id))
          .collect();

        const totalPaid = payments.filter(p => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0);
        const totalOverdue = payments.filter(p => p.status === "OVERDUE").reduce((sum, p) => sum + p.amount, 0);

        // Calculate lease duration in months
        const startDate = new Date(lease.leaseStartDate);
        const endDate = new Date(lease.leaseEndDate);
        const durationMonths = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));

        return {
          ...lease,
          tenantName: tenant?.name || "Unknown",
          tenantEmail: tenant?.email || "",
          tenantPhone: tenant?.phone || "",
          propertyName: property?.name || "Unknown",
          propertyAddress: property?.address || "",
          durationMonths,
          totalPaid,
          totalOverdue,
          paymentCount: payments.length,
          isExpiringSoon: lease.leaseEndDate <= Date.now() + (30 * 24 * 60 * 60 * 1000), // Within 30 days
        };
      })
    );

    return enrichedLeases;
  },
});

// Get utility bills report data
export const getUtilityBillReport = query({
  args: {
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    let bills = await ctx.db
      .query("utilityBills")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    // Apply date filters if provided
    if (args.startDate) {
      bills = bills.filter(b => b.dueDate >= args.startDate!);
    }
    if (args.endDate) {
      bills = bills.filter(b => b.dueDate <= args.endDate!);
    }

    // Enrich with tenant, lease, and property data
    const enrichedBills = await Promise.all(
      bills.map(async (bill) => {
        const tenant = await ctx.db.get(bill.tenantId);
        const lease = await ctx.db.get(bill.leaseId);
        const property = lease ? await ctx.db.get(lease.propertyId) : null;

        return {
          ...bill,
          tenantName: tenant?.name || "Unknown",
          tenantEmail: tenant?.email || "",
          tenantPhone: tenant?.phone || "",
          propertyName: property?.name || "Unknown",
          propertyAddress: property?.address || "",
          unitNumber: lease?.unitNumber || "",
        };
      })
    );

    return enrichedBills;
  },
});
