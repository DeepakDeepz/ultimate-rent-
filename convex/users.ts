import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";

// Get or create user profile
export const getOrCreateProfile = mutation({
  args: {
    role: v.optional(v.union(v.literal("LANDLORD"), v.literal("TENANT"))),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if profile already exists
    let profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      // Create new profile
      const profileId = await ctx.db.insert("userProfiles", {
        userId,
        role: args.role || "TENANT",
        phone: args.phone,
        address: args.address,
        createdAt: Date.now(),
      });
      
      profile = await ctx.db.get(profileId);
    } else if (args.role && profile.role !== args.role) {
      // Update role if provided and different
      await ctx.db.patch(profile._id, {
        role: args.role,
        phone: args.phone || profile.phone,
        address: args.address || profile.address,
      });
      
      profile = await ctx.db.get(profile._id);
    }

    return profile;
  },
});

// Update user profile
export const updateProfile = mutation({
  args: {
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Profile not found");
    }

    await ctx.db.patch(profile._id, {
      phone: args.phone || profile.phone,
      address: args.address || profile.address,
    });

    return await ctx.db.get(profile._id);
  },
});

// Get current user profile
export const getCurrentProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    return {
      user,
      profile,
    };
  },
});

// Check if user needs to set up profile
export const needsProfileSetup = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    return !profile;
  },
});

// Link tenant account to user
export const linkTenantAccount = mutation({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get user profile
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("User profile not found");
    }

    // Verify tenant exists and is not already linked
    const tenant = await ctx.db.get(args.tenantId);
    if (!tenant) {
      throw new Error("Tenant not found");
    }

    if (tenant.userId) {
      throw new Error("Tenant is already linked to another account");
    }

    // Link tenant to user
    await ctx.db.patch(args.tenantId, {
      userId: userId,
    });

    // Update user profile with tenant ID
    await ctx.db.patch(profile._id, {
      tenantId: args.tenantId,
      role: "TENANT",
    });

    return { success: true };
  },
});

// Search tenants by phone for linking
export const searchTenantsByPhone = query({
  args: {
    phone: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Clean phone number for search
    const cleanPhone = args.phone.replace(/\D/g, "");
    
    // Search for tenants with matching phone (unlinked only)
    const tenants = await ctx.db
      .query("tenants")
      .withIndex("by_phone", (q) => q.eq("phone", args.phone))
      .filter((q) => q.eq(q.field("userId"), undefined))
      .collect();

    // Also search with different phone formats
    const alternativeFormats = [
      `+91${cleanPhone}`,
      cleanPhone,
      `91${cleanPhone}`,
    ];

    const additionalTenants = await Promise.all(
      alternativeFormats.map(async (format) => {
        return await ctx.db
          .query("tenants")
          .withIndex("by_phone", (q) => q.eq("phone", format))
          .filter((q) => q.eq(q.field("userId"), undefined))
          .collect();
      })
    );

    // Combine and deduplicate results
    const allTenants = [
      ...tenants,
      ...additionalTenants.flat(),
    ];

    const uniqueTenants = allTenants.filter(
      (tenant, index, self) =>
        index === self.findIndex((t) => t._id === tenant._id)
    );

    return uniqueTenants;
  },
});
