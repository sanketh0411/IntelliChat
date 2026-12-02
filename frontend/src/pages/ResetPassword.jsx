
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Bot,
  ShieldCheck,
  Lock,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token") || "";

  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpVerified, setOtpVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [error, setError] = useState("");

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    if (!token) {
      setError("This password reset link is invalid or incomplete.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    try {
      setVerifying(true);
      setError("");

      await api.post("/auth/verify-reset-otp", {
        token,
        otp
      });

      setOtpVerified(true);
      toast.success("OTP verified successfully.");
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "OTP verification failed. Please try again.";

      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setVerifying(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!token) {
      setError("This password reset link is invalid or incomplete.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError("Password must contain an uppercase letter.");
      return;
    }

    if (!/[a-z]/.test(password)) {
      setError("Password must contain a lowercase letter.");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("Password must contain a number.");
      return;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      setError("Password must contain a special character.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setResetting(true);
      setError("");

      await api.post("/auth/reset-password", {
        token,
        password,
        confirmPassword
      });

      toast.success("Password reset successfully!");

      navigate("/login", { replace: true });
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Unable to reset password. Please try again.";

      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080B18] text-white flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md bg-[#101629] border border-white/10 rounded-3xl p-7 sm:p-10 shadow-2xl">

        {/* LOGO */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="bg-violet-600/20 p-3 rounded-xl">
            <Bot size={30} className="text-violet-400" />
          </div>

          <span className="text-2xl font-bold">
            IntelliChat
          </span>
        </div>

        {/* HEADING */}
        <div className="text-center mb-8">

          <div className="flex justify-center mb-5">
            <div className="bg-violet-500/10 p-4 rounded-full">
              {otpVerified ? (
                <Lock size={36} className="text-violet-400" />
              ) : (
                <ShieldCheck size={36} className="text-violet-400" />
              )}
            </div>
          </div>

          <p className="text-violet-400 text-sm font-semibold mb-2">
            ACCOUNT SECURITY
          </p>

          <h1 className="text-3xl font-bold mb-3">
            {otpVerified ? "Create new password" : "Verify your email"}
          </h1>

          <p className="text-gray-400 text-sm leading-relaxed">
            {otpVerified
              ? "Choose a strong new password for your IntelliChat account."
              : "Enter the 6-digit verification code sent to your email address."}
          </p>

        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 p-3 rounded-xl text-sm flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/20">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!token ? (
          <div className="text-center">
            <p className="text-red-400 text-sm mb-6">
              This password reset link is invalid or missing its token.
              Please request a new reset link.
            </p>

            <Link
              to="/forgot-password"
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition"
            >
              Request New Link
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : !otpVerified ? (
          /* OTP FORM */
          <form onSubmit={handleVerifyOTP} className="space-y-6">

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                6-digit verification code
              </label>

              <div className="relative">
                <KeyRound
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={19}
                />

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setError("");
                  }}
                  placeholder="Enter 6-digit OTP"
                  required
                  className="w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 tracking-[0.3em] outline-none focus:border-violet-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={verifying || otp.length !== 6}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
            >
              {verifying ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify OTP
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>
        ) : (
          /* NEW PASSWORD FORM */
          <form onSubmit={handleResetPassword} className="space-y-5">

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                New password
              </label>

              <div className="relative">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={19}
                />

                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Create a new password"
                  autoComplete="new-password"
                  required
                  className="w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 outline-none focus:border-violet-500 transition"
                />
              </div>

              <p className="text-xs text-gray-500 mt-2">
                Minimum 8 characters, uppercase, lowercase, number and special character.
              </p>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Confirm new password
              </label>

              <div className="relative">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={19}
                />

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  required
                  className="w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 outline-none focus:border-violet-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={resetting}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
            >
              {resetting ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Resetting password...
                </>
              ) : (
                <>
                  Reset Password
                  <CheckCircle size={19} />
                </>
              )}
            </button>

          </form>
        )}

        {/* BACK TO LOGIN */}
        <div className="text-center mt-7">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-violet-300 transition"
          >
            <ArrowLeft size={16} />
            Back to Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
