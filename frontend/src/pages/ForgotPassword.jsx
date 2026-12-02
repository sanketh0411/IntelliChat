
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Mail,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await api.post("/auth/forgot-password", {
        email: trimmedEmail
      });

      setSuccess(true);
      toast.success("Password reset instructions sent.");
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Unable to send the reset email. Please try again.";

      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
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

        {success ? (
          <div className="text-center">

            <div className="flex justify-center mb-5">
              <div className="bg-green-500/10 p-4 rounded-full">
                <CheckCircle size={42} className="text-green-400" />
              </div>
            </div>

            <h1 className="text-2xl font-bold mb-3">
              Check your email
            </h1>

            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              If an account exists with that email address, password
              reset instructions have been sent. Check your inbox and
              spam folder.
            </p>

            <Link
              to="/login"
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition"
            >
              <ArrowLeft size={18} />
              Back to Sign In
            </Link>

          </div>
        ) : (
          <>
            <div className="text-center mb-8">

              <p className="text-violet-400 text-sm font-semibold mb-2">
                PASSWORD RECOVERY
              </p>

              <h1 className="text-3xl font-bold mb-3">
                Forgot password?
              </h1>

              <p className="text-gray-400 text-sm leading-relaxed">
                Enter the email address associated with your account.
                We'll send you a password reset link and verification code.
              </p>

            </div>

            {error && (
              <div className="mb-5 p-3 rounded-xl text-sm flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/20">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

              <div>
                <label className="text-sm text-gray-300 block mb-2">
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    size={19}
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                    disabled={loading}
                    className="w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-500 caret-violet-400 outline-none focus:border-violet-500 transition disabled:opacity-60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send Reset Link
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            <div className="text-center mt-7">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-violet-300 transition"
              >
                <ArrowLeft size={16} />
                Back to Sign In
              </Link>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
