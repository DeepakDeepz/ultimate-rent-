/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as leases from "../leases.js";
import type * as notifications from "../notifications.js";
import type * as payments from "../payments.js";
import type * as properties from "../properties.js";
import type * as reports from "../reports.js";
import type * as router from "../router.js";
import type * as tenants from "../tenants.js";
import type * as users from "../users.js";
import type * as utilityBills from "../utilityBills.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  crons: typeof crons;
  http: typeof http;
  leases: typeof leases;
  notifications: typeof notifications;
  payments: typeof payments;
  properties: typeof properties;
  reports: typeof reports;
  router: typeof router;
  tenants: typeof tenants;
  users: typeof users;
  utilityBills: typeof utilityBills;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
