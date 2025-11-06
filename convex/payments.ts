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

// Generate upload URL for receipt images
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

// Create a new payment (Landlord only)
export const createPayment = mutation({
  args: {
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
    receiptReference: v.optional(v.string()),
    notes: v.optional(v.string()),
    description: v.optional(v.string()),
    receiptImageId: v.optional(v.id("_storage")),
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

    // Validate cash payment requires receipt reference
    if (args.paymentMethod === "CASH" && !args.receiptReference) {
      throw new Error("Receipt reference is required for cash payments");
    }

    return await ctx.db.insert("payments", {
      landlordId: userId,
      tenantId: args.tenantId,
      leaseId: args.leaseId,
      amount: args.amount,
      paymentMethod: args.paymentMethod,
      paymentDate: args.paymentDate,
      forMonth: args.forMonth,
      status: "PAID",
      receiptReference: args.receiptReference,
      notes: args.notes,
      description: args.description,
      receiptImageId: args.receiptImageId,
      createdAt: Date.now(),
    });
  },
});

// Update payment (Landlord only)
export const updatePayment = mutation({
  args: {
    paymentId: v.id("payments"),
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
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify payment belongs to this landlord
    const payment = await ctx.db.get(args.paymentId);
    if (!payment || payment.landlordId !== userId) {
      throw new Error("Payment not found or access denied");
    }

    // Validate cash payment requires receipt reference
    if (args.paymentMethod === "CASH" && !args.receiptReference) {
      throw new Error("Receipt reference is required for cash payments");
    }

    await ctx.db.patch(args.paymentId, {
      amount: args.amount,
      paymentMethod: args.paymentMethod,
      paymentDate: args.paymentDate,
      forMonth: args.forMonth,
      status: args.status,
      receiptReference: args.receiptReference,
      notes: args.notes,
      description: args.description,
      receiptImageId: args.receiptImageId,
      updatedAt: Date.now(),
    });

    return args.paymentId;
  },
});

// Delete payment (Landlord only)
export const deletePayment = mutation({
  args: {
    paymentId: v.id("payments"),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify payment belongs to this landlord
    const payment = await ctx.db.get(args.paymentId);
    if (!payment || payment.landlordId !== userId) {
      throw new Error("Payment not found or access denied");
    }

    // Delete the payment
    await ctx.db.delete(args.paymentId);

    return { success: true };
  },
});

// Get single payment by ID (for public viewing)
export const getPaymentById = query({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args) => {
    const payment = await ctx.db.get(args.paymentId);
    if (!payment) return null;
    
    const tenant = await ctx.db.get(payment.tenantId);
    const lease = await ctx.db.get(payment.leaseId);
    const property = lease ? await ctx.db.get(lease.propertyId) : null;
    const receiptImageUrl = payment.receiptImageId ? await ctx.storage.getUrl(payment.receiptImageId) : null;
    
    return { ...payment, tenant, lease: lease ? { ...lease, property } : null, receiptImageUrl };
  },
});

// Get payments with role-based access control
export const getPayments = query({
  args: {
    leaseId: v.optional(v.id("leases")),
    tenantId: v.optional(v.id("tenants")),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    let payments;

    if (profile.role === "LANDLORD") {
      // Landlord sees all their payments
      payments = await ctx.db
        .query("payments")
        .withIndex("by_landlord", (q: any) => q.eq("landlordId", userId))
        .order("desc")
        .collect();
    } else if (profile.role === "TENANT") {
      // Tenant sees only their payments
      if (!profile.tenantId) {
        return [];
      }
      payments = await ctx.db
        .query("payments")
        .withIndex("by_tenant", (q: any) => q.eq("tenantId", profile.tenantId))
        .order("desc")
        .collect();
    } else {
      return [];
    }

    // Apply additional filters
    if (args.leaseId) {
      payments = payments.filter(p => p.leaseId === args.leaseId);
    }
    if (args.tenantId && profile.role === "LANDLORD") {
      payments = payments.filter(p => p.tenantId === args.tenantId);
    }

    // Enrich with tenant, lease, property data, and receipt image URLs
    const enrichedPayments = await Promise.all(
      payments.map(async (payment) => {
        const tenant = await ctx.db.get(payment.tenantId);
        const lease = await ctx.db.get(payment.leaseId);
        const property = lease ? await ctx.db.get(lease.propertyId) : null;
        
        // Get receipt image URL if payment has an image
        const receiptImageUrl = payment.receiptImageId ? await ctx.storage.getUrl(payment.receiptImageId) : null;

        return {
          ...payment,
          tenant,
          lease: lease ? { ...lease, property } : null,
          receiptImageUrl,
        };
      })
    );

    return enrichedPayments;
  },
});

// Get payment analytics for landlord dashboard
export const getPaymentAnalytics = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    const payments = await ctx.db
      .query("payments")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .collect();

    // Calculate metrics
    const currentMonthPayments = payments.filter(p => p.forMonth === currentMonth);
    const totalMonthlyRentDue = currentMonthPayments.reduce((sum, p) => sum + p.amount, 0);
    
    const overduePayments = payments.filter(p => p.status === "OVERDUE");
    const totalOverdueAmount = overduePayments.reduce((sum, p) => sum + p.amount, 0);

    const paidPayments = payments.filter(p => p.status === "PAID");
    const collectionRate = payments.length > 0 ? (paidPayments.length / payments.length) * 100 : 0;

    // Payment method breakdown
    const paymentMethodBreakdown = paidPayments.reduce((acc, payment) => {
      acc[payment.paymentMethod] = (acc[payment.paymentMethod] || 0) + payment.amount;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalMonthlyRentDue,
      totalOverdueAmount,
      collectionRate: Math.round(collectionRate * 100) / 100,
      paymentMethodBreakdown,
      totalPayments: payments.length,
      paidPayments: paidPayments.length,
      overduePayments: overduePayments.length,
    };
  },
});
