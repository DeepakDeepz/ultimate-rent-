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

// Generate upload URL for bill images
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

// Create a new utility bill (Landlord only)
export const createUtilityBill = mutation({
  args: {
    tenantId: v.id("tenants"),
    leaseId: v.id("leases"),
    billType: v.union(
      v.literal("UTILITIES"),
      v.literal("OTHER")
    ),
    amount: v.number(),
    dueDate: v.number(),
    billingPeriod: v.string(),
    description: v.optional(v.string()),
    billImageId: v.optional(v.id("_storage")),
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

    return await ctx.db.insert("utilityBills", {
      landlordId: userId,
      tenantId: args.tenantId,
      leaseId: args.leaseId,
      billType: args.billType,
      amount: args.amount,
      dueDate: args.dueDate,
      billingPeriod: args.billingPeriod,
      status: "PENDING",
      description: args.description,
      billImageId: args.billImageId,
      createdAt: Date.now(),
    });
  },
});

// Update utility bill (Landlord only)
export const updateUtilityBill = mutation({
  args: {
    billId: v.id("utilityBills"),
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
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify bill belongs to this landlord
    const bill = await ctx.db.get(args.billId);
    if (!bill || bill.landlordId !== userId) {
      throw new Error("Utility bill not found or access denied");
    }

    await ctx.db.patch(args.billId, {
      billType: args.billType,
      amount: args.amount,
      dueDate: args.dueDate,
      billingPeriod: args.billingPeriod,
      status: args.status,
      description: args.description,
      billImageId: args.billImageId,
      updatedAt: Date.now(),
    });

    return args.billId;
  },
});

// Update utility bill status (Landlord only)
export const updateUtilityBillStatus = mutation({
  args: {
    billId: v.id("utilityBills"),
    status: v.union(v.literal("PENDING"), v.literal("PAID")),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify bill belongs to this landlord
    const bill = await ctx.db.get(args.billId);
    if (!bill || bill.landlordId !== userId) {
      throw new Error("Utility bill not found or access denied");
    }

    await ctx.db.patch(args.billId, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Delete utility bill (Landlord only)
export const deleteUtilityBill = mutation({
  args: {
    billId: v.id("utilityBills"),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify bill belongs to this landlord
    const bill = await ctx.db.get(args.billId);
    if (!bill || bill.landlordId !== userId) {
      throw new Error("Utility bill not found or access denied");
    }

    // Delete the bill
    await ctx.db.delete(args.billId);

    return { success: true };
  },
});

// Get single bill by ID (for public viewing)
export const getBillById = query({
  args: { billId: v.id("utilityBills") },
  handler: async (ctx, args) => {
    const bill = await ctx.db.get(args.billId);
    if (!bill) return null;
    
    const tenant = await ctx.db.get(bill.tenantId);
    const lease = await ctx.db.get(bill.leaseId);
    const property = lease ? await ctx.db.get(lease.propertyId) : null;
    const imageUrl = bill.billImageId ? await ctx.storage.getUrl(bill.billImageId) : null;
    
    return { ...bill, tenant, lease: lease ? { ...lease, property } : null, imageUrl };
  },
});

// Get utility bills with role-based access control
export const getUtilityBills = query({
  args: {
    leaseId: v.optional(v.id("leases")),
    tenantId: v.optional(v.id("tenants")),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    let bills;

    if (profile.role === "LANDLORD") {
      // Landlord sees all their bills
      bills = await ctx.db
        .query("utilityBills")
        .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
        .order("desc")
        .collect();
    } else if (profile.role === "TENANT") {
      // Tenant sees only their bills
      if (!profile.tenantId) {
        return [];
      }
      bills = await ctx.db
        .query("utilityBills")
        .withIndex("by_tenant", (q) => q.eq("tenantId", profile.tenantId))
        .order("desc")
        .collect();
    } else {
      return [];
    }

    // Apply additional filters
    if (args.leaseId) {
      bills = bills.filter(b => b.leaseId === args.leaseId);
    }
    if (args.tenantId && profile.role === "LANDLORD") {
      bills = bills.filter(b => b.tenantId === args.tenantId);
    }

    // Enrich with tenant, lease data, and image URLs
    const enrichedBills = await Promise.all(
      bills.map(async (bill) => {
        const tenant = await ctx.db.get(bill.tenantId);
        const lease = await ctx.db.get(bill.leaseId);
        
        // Get image URL if bill has an image
        const imageUrl = bill.billImageId ? await ctx.storage.getUrl(bill.billImageId) : null;

        return {
          ...bill,
          tenant,
          lease,
          imageUrl,
        };
      })
    );

    return enrichedBills;
  },
});

// Get utility bill analytics for landlord dashboard
export const getUtilityBillAnalytics = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    const bills = await ctx.db
      .query("utilityBills")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    const pendingBills = bills.filter(bill => bill.status === "PENDING");
    const paidBills = bills.filter(bill => bill.status === "PAID");
    
    const totalPendingAmount = pendingBills.reduce((sum, bill) => sum + bill.amount, 0);
    const totalPaidAmount = paidBills.reduce((sum, bill) => sum + bill.amount, 0);

    // Bill type breakdown
    const billTypeBreakdown = bills.reduce((acc, bill) => {
      acc[bill.billType] = (acc[bill.billType] || 0) + bill.amount;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalBills: bills.length,
      pendingBills: pendingBills.length,
      paidBills: paidBills.length,
      totalPendingAmount,
      totalPaidAmount,
      billTypeBreakdown,
    };
  },
});
