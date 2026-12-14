import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { BrandLogo } from "../components/BrandLogo";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, enterDemoMode, authError } = useAuth();
  const { t } = useI18n();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  const from = (location.state as any)?.from?.pathname || "/farm";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError("Please enter your mobile number or email and password.");
      return;
    }

    setIsLoading(true);
    setError(null);
    const success = await login(identifier, password);
    setIsLoading(false);

    if (success) {
      navigate(from, { replace: true });
    } else {
      setError(
        authError ||
          "Invalid credentials. Please verify your mobile number / email and password."
      );
    }
  };

  const handleDemoLogin = () => {
    enterDemoMode();
    navigate("/farm");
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
            Maharashtra Sugarcane Digital Twin
          </span>
          <h2 className="font-serif text-5xl font-normal leading-[1.04] tracking-tight mb-5">
            Your entire farm&apos;s yield trajectory,{" "}
            <span className="italic text-neutral-300">explained.</span>
          </h2>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Access live parcel telemetry, Soil Health Card NPK diagnostics,
            Sentinel-2 vegetation health, and counterfactual What-If
            simulations.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono text-neutral-400 border-t border-white/15 pt-6">
          <span className="inline-flex items-center gap-1.5 text-white">
            <ShieldCheck className="w-4 h-4" />
            XGBoost R² 0.9402
          </span>
          <span>•</span>
          <span>8 Regional Languages</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-md mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#646864] hover:text-[#0A0F0D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to AgriVision</span>
          </Link>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E6E1] p-8 sm:p-10 shadow-brand-md">
          <div className="mb-8">
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0A0F0D] tracking-tight">
              {t("welcomeBack")}
            </h1>
            <p className="text-sm text-[#646864] mt-2 font-normal">
              {t("signInSubtitle")}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0A0F0D] mb-1.5">
                Mobile number or Email
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 9822012345 or farmer@agrivision.in"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-[#F7F7F5] border border-[#E6E6E1] rounded-xl px-4 py-3 text-xs text-[#0A0F0D] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] focus:bg-white transition-all placeholder:text-[#9E9E96]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#0A0F0D]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    alert(
                      "Password reset link will be sent to your registered mobile/email."
                    )
                  }
                  className="text-[11px] text-[#646864] hover:text-[#0A0F0D] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-[#0B120E] hover:bg-[#1B4332] text-white text-xs py-3.5 rounded-full transition-all font-semibold flex items-center justify-center gap-1.5 shadow-brand-sm active:scale-[0.98]"
            >
              <span>{isLoading ? "Signing In..." : "Sign In"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-[#F0F0EC] text-xs text-[#646864]">
            <span>Don&apos;t have an account? </span>
            <Link
              to="/signup"
              className="text-[#0A0F0D] font-semibold hover:underline"
            >
              Create one
            </Link>
          </div>

          <div className="mt-4 pt-2 text-center">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full py-2.5 px-4 rounded-full bg-[#EAF3EC] hover:bg-[#D8ECDC] text-xs text-[#1B4332] font-semibold transition-colors flex items-center justify-center gap-1.5 mx-auto"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("exploreDemoFarm")} (Ramesh Patil)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
