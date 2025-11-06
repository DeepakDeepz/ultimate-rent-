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

// Create a new property (Landlord only)
export const createProperty = mutation({
  args: {
    name: v.string(),
    address: v.string(),
    type: v.union(
      v.literal("APARTMENT"),
      v.literal("HOUSE"),
      v.literal("CONDO"),
      v.literal("STUDIO"),
      v.literal("OTHER")
    ),
    totalUnits: v.number(),
    description: v.optional(v.string()),
    amenities: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    return await ctx.db.insert("properties", {
      landlordId: userId,
      name: args.name,
      address: args.address,
      type: args.type,
      totalUnits: args.totalUnits,
      description: args.description,
      amenities: args.amenities,
      createdAt: Date.now(),
    });
  },
});

// Update property (Landlord only)
export const updateProperty = mutation({
  args: {
    propertyId: v.id("properties"),
    name: v.string(),
    address: v.string(),
    type: v.union(
      v.literal("APARTMENT"),
      v.literal("HOUSE"),
      v.literal("CONDO"),
      v.literal("STUDIO"),
      v.literal("OTHER")
    ),
    totalUnits: v.number(),
    description: v.optional(v.string()),
    amenities: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify property belongs to this landlord
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.landlordId !== userId) {
      throw new Error("Property not found or access denied");
    }

    await ctx.db.patch(args.propertyId, {
      name: args.name,
      address: args.address,
      type: args.type,
      totalUnits: args.totalUnits,
      description: args.description,
      amenities: args.amenities,
      updatedAt: Date.now(),
    });

    return args.propertyId;
  },
});

// Delete property (Landlord only)
export const deleteProperty = mutation({
  args: {
    propertyId: v.id("properties"),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    // Verify property belongs to this landlord
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.landlordId !== userId) {
      throw new Error("Property not found or access denied");
    }

    // Check if property has active leases
    const activeLeases = await ctx.db
      .query("leases")
      .withIndex("by_property", (q) => q.eq("propertyId", args.propertyId))
      .filter((q) => q.eq(q.field("status"), "ACTIVE"))
      .collect();

    if (activeLeases.length > 0) {
      throw new Error("Cannot delete property with active leases. Please terminate or expire the leases first.");
    }

    // Delete the property
    await ctx.db.delete(args.propertyId);

    return { success: true };
  },
});

// Get properties with role-based access control
export const getProperties = query({
  args: {},
  handler: async (ctx) => {
    const { userId, profile } = await getUserContext(ctx);

    if (profile.role !== "LANDLORD") {
      throw new Error("Access denied: Landlord role required");
    }

    return await ctx.db
      .query("properties")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .order("desc")
      .collect();
  },
});

// Get property analytics for landlord dashboard
export const getPropertyAnalytics = query({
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

    const activeLeases = await ctx.db
      .query("leases")
      .withIndex("by_landlord", (q) => q.eq("landlordId", userId))
      .filter((q) => q.eq(q.field("status"), "ACTIVE"))
      .collect();

    const totalUnits = properties.reduce((sum, property) => sum + property.totalUnits, 0);
    const occupiedUnits = activeLeases.length;

    return {
      totalProperties: properties.length,
      totalUnits,
      occupiedUnits,
      vacantUnits: totalUnits - occupiedUnits,
      occupancyRate: totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0,
    };
  },
});
