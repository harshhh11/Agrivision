import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { BrandLogo } from "../components/BrandLogo";
import {
  ArrowRight,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

export const SignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const { signup, authError } = useAuth();
  const { t } = useI18n();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !mobileNumber.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setIsLoading(true);
    setError(null);
    const success = await signup(fullName, email, password, mobileNumber);
    setIsLoading(false);

    if (success) {
      navigate("/profile/setup");
    } else {
      setError(
        authError ||
          "Could not create account. Please try a different email or mobile number."
      );
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F7F7F5] text-[#0A0F0D] font-sans">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#111111] text-white p-12">
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo variant="light" size="md" showTagline />
          </Link>
        </div>

        <div className="max-w-md">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-400 mb-4">
            60-Second Digital Twin Setup
          </span>
          <h2 className="font-serif text-5xl font-normal leading-[1.04] tracking-tight mb-5">
            Build a living twin for{" "}
            <span className="italic text-neutral-300">every sugarcane plot.</span>
          </h2>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Enter your Soil Health Card NPK, variety, and irrigation schedule to
            unlock real-time yield predictions and SHAP guidance.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono text-neutral-400 border-t border-white/15 pt-6">
          <span className="inline-flex items-center gap-1.5 text-white">
            <ShieldCheck className="w-4 h-4" />
            Farmer-Owned Data
          </span>
          <span>•</span>
          <span>Q/acre ↔ t/ha Parity</span>
        </div>
      </div>

      {/* Right Sign-Up Form Panel */}
      <div className="flex flex-col justify-center items-center px-6 py-10">
        <div className="w-full max-w-md mb-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#646864] hover:text-[#0A0F0D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to AgriVision</span>
          </Link>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E6E1] p-8 sm:p-10 shadow-brand-md">
          <div className="mb-7">
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0A0F0D] tracking-tight">
              {t("createAccount")}
            </h1>
            <p className="text-sm text-[#646864] mt-2 font-normal">
              {t("createAccountSubtitle")}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ramesh Patil"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 98220 12345"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="e.g. ramesh@agrivision.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-[#8E928E] hover:text-[#0A0F0D]"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-[#0B120E] hover:bg-[#1B4332] text-white text-xs py-3.5 rounded-full transition-all font-semibold flex items-center justify-center gap-1.5 shadow-brand-sm active:scale-[0.98]"
            >
              <span>{isLoading ? "Creating Account..." : "Create Account"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="text-center mt-6 pt-5 border-t border-[#F0F0EC] text-xs text-[#646864]">
            <span>Already have an account? </span>
            <Link
              to="/login"
              className="text-[#0A0F0D] font-semibold hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
