import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// Simple bill viewer
http.route({
  path: "/bills/:billId",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const billId = new URL(request.url).pathname.split('/').pop();
    if (!billId) return new Response("Bill ID required", { status: 400 });
    
    try {
      const bill = await ctx.runQuery(api.utilityBills.getBillById, { billId: billId as any });
      if (!bill) return new Response("Bill not found", { status: 404 });
      
      const html = `<html><body style="font-family:Arial;padding:20px;max-width:600px;margin:0 auto"><h1>RentEase Bill</h1><p><b>Type:</b> ${bill.billType}</p><p><b>Amount:</b> ₹${bill.amount}</p><p><b>Due:</b> ${new Date(bill.dueDate).toLocaleDateString()}</p><p><b>Period:</b> ${bill.billingPeriod}</p></body></html>`;
      return new Response(html, { headers: { "Content-Type": "text/html" } });
    } catch (error) {
      return new Response("Error", { status: 500 });
    }
  }),
});

// Receipt viewer
http.route({
  path: "/receipts/:paymentId",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const paymentId = new URL(request.url).pathname.split('/').pop();
    if (!paymentId) return new Response("Payment ID required", { status: 400 });
    const payment = await ctx.runQuery(api.payments.getPaymentById, { paymentId: paymentId as any });
    if (!payment) return new Response("Receipt not found", { status: 404 });
    const html = `<html><body style="font-family:Arial;padding:20px"><h1>Receipt</h1><p>Amount: ₹${payment.amount}</p><p>Date: ${new Date(payment.paymentDate).toLocaleDateString()}</p></body></html>`;
    return new Response(html, { headers: { "Content-Type": "text/html" } });
  }),
});

export default http;
