"use client";
import { useAuthActions } from "@convex-dev/auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { PhoneAuth } from "./PhoneAuth";

export function EnhancedSignInForm() {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="w-full">
      {/* Auth Method Toggle */}
      <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
        <button
          type="button"
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            authMethod === "email"
              ? "bg-white text-primary shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
          onClick={() => setAuthMethod("email")}
        >
          📧 Email
        </button>
        <button
          type="button"
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            authMethod === "phone"
              ? "bg-white text-primary shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
          onClick={() => setAuthMethod("phone")}
        >
          📱 Phone
        </button>
      </div>

      {authMethod === "phone" ? (
        <PhoneAuth flow={flow} />
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitting(true);
            const formData = new FormData(e.target as HTMLFormElement);
            formData.set("flow", flow);
            void signIn("password", formData).catch((error) => {
              let toastTitle = "";
              if (error.message.includes("Invalid password")) {
                toastTitle = "Invalid password. Please try again.";
              } else {
                toastTitle =
                  flow === "signIn"
                    ? "Could not sign in, did you mean to sign up?"
                    : "Could not sign up, did you mean to sign in?";
              }
              toast.error(toastTitle);
              setSubmitting(false);
            });
          }}
        >
          <input
            className="auth-input-field"
            type="email"
            name="email"
            placeholder="Email"
            required
          />
          <input
            className="auth-input-field"
            type="password"
            name="password"
            placeholder="Password"
            required
          />
          <button className="auth-button" type="submit" disabled={submitting}>
            {flow === "signIn" ? "Sign in" : "Sign up"}
          </button>
        </form>
      )}

      <div className="text-center text-sm text-secondary mt-4">
        <span>
          {flow === "signIn"
            ? "Don't have an account? "
            : "Already have an account? "}
        </span>
        <button
          type="button"
          className="text-primary hover:text-primary-hover hover:underline font-medium cursor-pointer"
          onClick={() => setFlow(flow === "signIn" ? "signUp" : "signIn")}
        >
          {flow === "signIn" ? "Sign up instead" : "Sign in instead"}
        </button>
      </div>

      <div className="flex items-center justify-center my-3">
        <hr className="my-4 grow border-gray-200" />
        <span className="mx-4 text-secondary">or</span>
        <hr className="my-4 grow border-gray-200" />
      </div>
      <button className="auth-button" onClick={() => void signIn("anonymous")}>
        Continue as Guest
      </button>
    </div>
  );
}
