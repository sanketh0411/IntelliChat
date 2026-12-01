
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Bot,
  CheckCircle,
  Sparkles,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Loader2
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState("");

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  const [step, setStep] = useState("register");
  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;

    const timer = setTimeout(() => {
      setResendTimer((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: ""
    }));

    setMessage("");
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    } else if (form.full_name.trim().length < 3) {
      newErrors.full_name = "Name must contain at least 3 characters";
    } else if (form.full_name.trim().length > 100) {
      newErrors.full_name = "Name cannot exceed 100 characters";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address";
    } else if (form.email.trim().length > 150) {
      newErrors.email = "Email is too long";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    } else if (form.password.length < 8) {
      newErrors.password = "Minimum 8 characters required";
    } else if (form.password.length > 72) {
      newErrors.password = "Maximum 72 characters allowed";
    } else if (!/[A-Z]/.test(form.password)) {
      newErrors.password = "Include at least one uppercase letter";
    } else if (!/[a-z]/.test(form.password)) {
      newErrors.password = "Include at least one lowercase letter";
    } else if (!/[0-9]/.test(form.password)) {
      newErrors.password = "Include at least one number";
    } else if (!/[^A-Za-z0-9]/.test(form.password)) {
      newErrors.password = "Include at least one special character";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const passwordStrength = () => {
    const password = form.password;
    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return score;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    if (!validateForm()) {
      toast.error("Please correct the errors in the form.");
      return;
    }

    try {
      setLoading(true);
      setAction("register");

      const response = await api.post("/auth/register", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password
      });

      const successMessage =
        response.data.message ||
        "Verification OTP sent to your email address.";

      setStep("otp");
      setOtp("");
      setResendTimer(60);

      setMessage(successMessage);
      setMessageType("success");

      toast.success(successMessage);

    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Registration failed. Please try again.";

      setMessage(errorMessage);
      setMessageType("error");

      toast.error(errorMessage);

    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      setAction("verify");
      setMessage("");

      const response = await api.post("/auth/verify-otp", {
        email: form.email.trim(),
        otp
      });

      const successMessage =
        response.data.message ||
        "Email verified and account created successfully!";

      setMessage(successMessage);
      setMessageType("success");

      toast.success(successMessage);

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);

    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "OTP verification failed. Please try again.";

      setMessage(errorMessage);
      setMessageType("error");

      toast.error(errorMessage);

    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0 || loading) return;

    try {
      setLoading(true);
      setAction("resend");
      setMessage("");

      const response = await api.post("/auth/resend-otp", {
        email: form.email.trim()
      });

      const successMessage =
        response.data.message ||
        "A new verification OTP has been sent.";

      setOtp("");
      setResendTimer(60);

      setMessage(successMessage);
      setMessageType("success");

      toast.success(successMessage);

    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Unable to resend OTP. Please try again.";

      setMessage(errorMessage);
      setMessageType("error");

      toast.error(errorMessage);

    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const strength = passwordStrength();

  const strengthLabel =
    strength <= 2 ? "Weak" :
    strength <= 4 ? "Medium" : "Strong";

  const inputTextStyle =
    "text-white placeholder:text-gray-500 caret-violet-400";

  const whiteInputStyle = {
    color: "#ffffff",
    WebkitTextFillColor: "#ffffff"
  };

  return (
    <div className="min-h-screen bg-[#080B18] text-white flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-6xl min-h-[680px] grid md:grid-cols-2 bg-[#101629] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">

        {/* LEFT SIDE */}
        <div className="hidden md:flex flex-col justify-between p-10 lg:p-12 bg-gradient-to-br from-violet-700 via-indigo-800 to-[#101629]">

          <div className="flex items-center gap-3">
            <div className="bg-white/15 p-3 rounded-xl">
              <Bot size={30} />
            </div>

            <span className="text-2xl font-bold">
              IntelliChat
            </span>
          </div>

          <div>

            <div className="bg-white/10 border border-white/20 rounded-2xl p-6 mb-8">

              <Sparkles size={36} className="mb-5 text-purple-200" />

              <h2 className="text-4xl font-bold leading-tight mb-5">
                Your ideas deserve an intelligent conversation.
              </h2>

              <p className="text-purple-100 leading-relaxed">
                Experience smarter conversations, instant answers
                and a new way to get things done with AI.
              </p>

            </div>

            <div className="space-y-4">

              {[
                "Get intelligent AI responses",
                "Save your conversation history",
                "Access your AI assistant anytime"
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle size={19} className="text-green-300" />
                  <span className="text-sm text-purple-100">
                    {item}
                  </span>
                </div>
              ))}

            </div>

          </div>

          <p className="text-xs text-purple-200">
            © 2026 IntelliChat. All rights reserved.
          </p>

        </div>

        {/* RIGHT SIDE */}
        <div className="p-8 sm:p-10 lg:p-12 flex flex-col justify-center">

          <div className="mb-8">

            <div className="md:hidden flex items-center gap-2 mb-8">
              <Bot className="text-violet-400" size={30} />
              <span className="text-xl font-bold">IntelliChat</span>
            </div>

            <p className="text-violet-400 text-sm font-semibold mb-2">
              {step === "register"
                ? "GET STARTED FOR FREE"
                : "EMAIL VERIFICATION"}
            </p>

            <h1 className="text-3xl font-bold mb-2">
              {step === "register"
                ? "Create your account"
                : "Verify your email"}
            </h1>

            <p className="text-gray-400 text-sm">
              {step === "register"
                ? "Join us and start your AI-powered journey."
                : `We've sent a 6-digit verification code to ${form.email}.`}
            </p>

          </div>

          {/* INLINE MESSAGE */}
          {message && (
            <div
              className={`mb-5 p-3 rounded-xl text-sm flex items-center gap-2 ${
                messageType === "success"
                  ? "bg-green-500/10 text-green-400 border border-green-500/20"
                  : "bg-red-500/10 text-red-400 border border-red-500/20"
              }`}
            >
              {messageType === "success"
                ? <CheckCircle size={18} className="shrink-0" />
                : <AlertCircle size={18} className="shrink-0" />}

              <span>{message}</span>
            </div>
          )}

          {/* REGISTRATION FORM */}
          {step === "register" && (
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* FULL NAME */}
              <div>
                <label className="text-sm text-gray-300 block mb-2">
                  Full name
                </label>

                <div className="relative">
                  <User
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    size={19}
                  />

                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    style={whiteInputStyle}
                    className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                  />
                </div>

                {errors.full_name && (
                  <p className="text-red-400 text-xs mt-2">
                    {errors.full_name}
                  </p>
                )}
              </div>

              {/* EMAIL */}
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
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    autoComplete="email"
                    style={whiteInputStyle}
                    className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                  />
                </div>

                {errors.email && (
                  <p className="text-red-400 text-xs mt-2">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* PASSWORD */}
              <div>
                <label className="text-sm text-gray-300 block mb-2">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    size={19}
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    style={whiteInputStyle}
                    className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {form.password && (
                  <div className="mt-3">
                    <div className="flex gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((item) => (
                        <div
                          key={item}
                          className={`h-1.5 flex-1 rounded-full ${
                            item <= strength
                              ? strength <= 2
                                ? "bg-red-500"
                                : strength <= 4
                                  ? "bg-yellow-400"
                                  : "bg-green-500"
                              : "bg-gray-700"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-xs text-gray-400">
                      Password strength: {strengthLabel}
                    </p>
                  </div>
                )}

                {errors.password && (
                  <p className="text-red-400 text-xs mt-2">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* CONFIRM PASSWORD */}
              <div>
                <label className="text-sm text-gray-300 block mb-2">
                  Confirm password
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    size={19}
                  />

                  <input
                    type={showConfirm ? "text" : "password"}
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    style={whiteInputStyle}
                    className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {errors.confirmPassword && (
                  <p className="text-red-400 text-xs mt-2">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
              >
                {loading && action === "register" ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Create Account
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>
          )}

          {/* OTP VERIFICATION FORM */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOTP} className="space-y-6">

              <div className="flex justify-center">
                <div className="bg-violet-500/10 border border-violet-500/20 p-5 rounded-2xl">
                  <ShieldCheck size={42} className="text-violet-400" />
                </div>
              </div>

              <div className="text-center">
                <h2 className="text-lg font-semibold mb-2">
                  Enter verification code
                </h2>

                <p className="text-sm text-gray-400">
                  Enter the 6-digit code sent to your email address.
                </p>
              </div>

              <div>
                <label className="text-sm text-gray-300 block mb-3 text-center">
                  Verification code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setMessage("");
                  }}
                  placeholder="000000"
                  style={whiteInputStyle}
                  className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-4 px-4 text-center text-2xl tracking-[0.6em] font-bold outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                  autoFocus
                />

                <p className="text-xs text-gray-500 text-center mt-2">
                  The verification code expires in 5 minutes.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
              >
                {loading && action === "verify" ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Verifying OTP...
                  </>
                ) : (
                  <>
                    Verify Email
                    <CheckCircle size={19} />
                  </>
                )}
              </button>

              {/* RESEND OTP */}
              <div className="text-center space-y-3">
                <p className="text-sm text-gray-400">
                  Didn't receive the code?
                </p>

                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={loading || resendTimer > 0}
                  className="inline-flex items-center gap-2 text-violet-400 hover:text-violet-300 disabled:text-gray-500 disabled:cursor-not-allowed font-semibold text-sm transition"
                >
                  {loading && action === "resend" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <RefreshCw size={16} />
                  )}

                  {loading && action === "resend"
                    ? "Sending OTP..."
                    : resendTimer > 0
                      ? `Resend OTP in ${resendTimer}s`
                      : "Resend OTP"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep("register");
                  setOtp("");
                  setMessage("");
                }}
                disabled={loading}
                className="w-full text-sm text-gray-400 hover:text-white transition"
              >
                Back to registration
              </button>

            </form>
          )}

          <p className="text-center text-gray-400 text-sm mt-7">
            Already have an account?{" "}

            <Link
              to="/login"
              className="text-violet-400 font-semibold hover:text-violet-300"
            >
              Sign in
            </Link>
          </p>

        </div>

      </div>

    </div>
  );
}
