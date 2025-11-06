import { useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { toast } from "sonner";

interface PhoneAuthProps {
  flow: "signIn" | "signUp";
  onSuccess?: () => void;
}

export function PhoneAuth({ flow, onSuccess }: PhoneAuthProps) {
  const { signIn } = useAuthActions();
  const [isLoading, setIsLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");

  const formatPhoneNumber = (phone: string) => {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, "");
    
    // If it's a 10-digit number, add +91 prefix
    if (digits.length === 10) {
      return `+91${digits}`;
    }
    // If it already has country code, keep as is
    if (digits.length > 10) {
      return `+${digits}`;
    }
    
    return phone;
  };

  const validatePhoneNumber = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    // Accept 10-digit Indian numbers or numbers with country codes
    return digits.length >= 10;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phoneNumber.trim()) {
      toast.error("Please enter your phone number");
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    if (!password.trim()) {
      toast.error("Please enter your password");
      return;
    }

    setIsLoading(true);
    
    try {
      const formattedPhone = formatPhoneNumber(phoneNumber);
      
      // Create form data with phone as email (since Convex Auth uses email field)
      const formData = new FormData();
      formData.set("email", formattedPhone);
      formData.set("password", password);
      formData.set("flow", flow);
      
      await signIn("password", formData);
      
      toast.success(flow === "signUp" ? "Account created successfully!" : "Signed in successfully!");
      onSuccess?.();
      
    } catch (error: any) {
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
      console.error("Phone auth error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Phone Number
        </label>
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          className="auth-input-field"
          placeholder="Enter phone number (e.g., 9876543210 or +919876543210)"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="auth-input-field"
          placeholder="Enter password"
          required
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="auth-button"
      >
        {isLoading 
          ? (flow === "signUp" ? "Creating Account..." : "Signing In...") 
          : (flow === "signUp" ? "Create Account" : "Sign In")
        }
      </button>
    </form>
  );
}
