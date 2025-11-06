import { cronJobs } from "convex/server";

const crons = cronJobs();

// Cron jobs can be added here when needed
// Example: crons.cron("daily task", "0 9 * * *", internal.someModule.someFunction, {});

export default crons;
