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

// Create a new tenant (Landlord only)
export const createTenant = mutation({
  args: {
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
    idNumber: v.optional(v.string()),
    occupation: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    return await ctx.db.insert("tenants", {
      landlordId: userId,
      name: args.name,
      email: args.email,
      phone: args.phone,
      address: args.address,
      emergencyContact: args.emergencyContact,
      idNumber: args.idNumber,
      occupation: args.occupation,
      createdAt: Date.now(),
    });
  },
});

// Update tenant (Landlord only)
export const updateTenant = mutation({
  args: {
    tenantId: v.id("tenants"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
    idNumber: v.optional(v.string()),
    occupation: v.optional(v.string()),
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

    await ctx.db.patch(args.tenantId, {
      name: args.name,
      email: args.email,
      phone: args.phone,
      address: args.address,
      emergencyContact: args.emergencyContact,
      idNumber: args.idNumber,
      occupation: args.occupation,
      updatedAt: Date.now(),
    });

    return args.tenantId;
  },
});

// Delete tenant (Landlord only)
export const deleteTenant = mutation({
  args: {
    tenantId: v.id("tenants"),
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

    // Check if tenant has active leases
    const activeLeases = await ctx.db
      .query("leases")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .filter((q) => q.eq(q.field("status"), "ACTIVE"))
      .collect();

    if (activeLeases.length > 0) {
      throw new Error("Cannot delete tenant with active leases");
    }

    // Delete the tenant
    await ctx.db.delete(args.tenantId);

    return { success: true };
  },
});

// Link tenant account to user account
export const linkTenantAccount = mutation({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "TENANT") {
      throw new Error("Access denied: Tenant role required");
    }

    // Get the tenant record
    const tenant = await ctx.db.get(args.tenantId);
    if (!tenant) {
      throw new Error("Tenant not found");
    }

    // Check if tenant is already linked to another user
    if (tenant.userId && tenant.userId !== userId) {
      throw new Error("This tenant account is already linked to another user");
    }

    // Check if user is already linked to another tenant
    if (profile.tenantId && profile.tenantId !== args.tenantId) {
      throw new Error("Your account is already linked to another tenant profile");
    }

    // Link the tenant to the user
    await ctx.db.patch(args.tenantId, {
      userId: userId,
      updatedAt: Date.now(),
    });

    // Update user profile with tenant ID
    await ctx.db.patch(profile._id, {
      tenantId: args.tenantId,
    });

    return { success: true, message: "Account linked successfully!" };
  },
});

// Search tenants for linking (by phone or email)
export const searchTenantsForLinking = query({
  args: {
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if user has a profile, if not, allow search (they're setting up their role)
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q: any) => q.eq("userId", userId))
      .unique();

    // If profile exists and is not TENANT, deny access
    if (profile && profile.role !== "TENANT") {
      throw new Error("Access denied: Tenant role required");
    }

    const searchTerm = args.searchTerm.trim().toLowerCase();
    if (searchTerm.length < 3) {
      return [];
    }

    // Search by phone or email
    const tenants = await ctx.db.query("tenants").collect();
    
    const matchingTenants = tenants.filter(tenant => {
      // Only show unlinked tenants or tenant linked to current user
      if (tenant.userId && tenant.userId !== userId) {
        return false;
      }

      const phoneMatch = tenant.phone && tenant.phone.toLowerCase().includes(searchTerm);
      const emailMatch = tenant.email && tenant.email.toLowerCase().includes(searchTerm);
      const nameMatch = tenant.name.toLowerCase().includes(searchTerm);
      
      return phoneMatch || emailMatch || nameMatch;
    });

    return matchingTenants.map(tenant => ({
      _id: tenant._id,
      name: tenant.name,
      email: tenant.email,
      phone: tenant.phone,
      isLinked: tenant.userId === userId,
    }));
  },
});

// Get tenants with role-based access control
export const getTenants = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role === "LANDLORD") {
      // Landlord sees all their tenants
      return await ctx.db
        .query("tenants")
        .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
        .order("desc")
        .collect();
    } else if (profile.role === "TENANT") {
      // Tenant sees only their own record
      if (!profile.tenantId) {
        return [];
      }
      const tenant = await ctx.db.get(profile.tenantId);
      return tenant ? [tenant] : [];
    }

    return [];
  },
});

// Get tenant analytics for landlord dashboard
export const getTenantAnalytics = query({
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

    const linkedTenants = tenants.filter(tenant => tenant.userId);
    const unlinkedTenants = tenants.filter(tenant => !tenant.userId);

    return {
      totalTenants: tenants.length,
      linkedTenants: linkedTenants.length,
      unlinkedTenants: unlinkedTenants.length,
    };
  },
});
