
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

    setErrors({
      ...errors,
      [e.target.name]: ""
    });

    setMessage("");
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      newErrors.email = "Enter a valid email";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please enter valid login details.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/auth/login", {
        email: form.email.trim(),
        password: form.password
      });

      const { token, user } = response.data;

      // Store login session
      sessionStorage.setItem("token", token);
      sessionStorage.setItem("user", JSON.stringify(user));

      toast.success("Login successful! Welcome back.");

      // Redirect according to account role
      if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }

    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Login failed. Please try again.";

      setMessage(errorMessage);
      toast.error(errorMessage);

    } finally {
      setLoading(false);
    }
  };

  const inputTextStyle =
    "text-white placeholder:text-gray-500 caret-violet-400";

  const whiteInputStyle = {
    color: "#ffffff",
    WebkitTextFillColor: "#ffffff"
  };

  return (
    <div className="min-h-screen bg-[#080B18] text-white flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-6xl min-h-[650px] grid md:grid-cols-2 bg-[#101629] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">

        {/* LEFT PANEL */}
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
            <div className="bg-white/10 border border-white/20 rounded-2xl p-7 mb-8">

              <Sparkles size={36} className="mb-5 text-purple-200" />

              <h2 className="text-4xl font-bold leading-tight mb-5">
                Welcome back to intelligent conversations.
              </h2>

              <p className="text-purple-100 leading-relaxed">
                Your AI assistant is ready to help you explore ideas,
                solve problems and get things done.
              </p>

            </div>

            <div className="space-y-4">
              {[
                "Get instant AI-powered answers",
                "Continue your previous conversations",
                "Make your work smarter with AI"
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

        {/* RIGHT PANEL */}
        <div className="p-8 sm:p-10 lg:p-12 flex flex-col justify-center">

          <div className="md:hidden flex items-center gap-2 mb-8">
            <Bot className="text-violet-400" size={30} />

            <span className="text-xl font-bold">
              IntelliChat
            </span>
          </div>

          <div className="mb-8">

            <p className="text-violet-400 text-sm font-semibold mb-2">
              WELCOME BACK
            </p>

            <h1 className="text-3xl font-bold mb-2">
              Sign in to your account
            </h1>

            <p className="text-gray-400 text-sm">
              Enter your credentials to continue.
            </p>

          </div>

          {message && (
            <div className="mb-5 p-3 rounded-xl text-sm flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/20">
              <AlertCircle size={18} />
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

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
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  style={whiteInputStyle}
                  className={`w-full bg-[#080F20] border border-white/10 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:border-violet-500 transition ${inputTextStyle}`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="text-red-400 text-xs mt-2">
                  {errors.password}
                </p>
              )}

              {/* FORGOT PASSWORD */}
              <div className="flex justify-end mt-3">
                <Link
                  to="/forgot-password"
                  className="text-sm text-violet-400 font-medium hover:text-violet-300 transition"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 py-3.5 rounded-xl font-semibold flex justify-center items-center gap-2 transition shadow-lg shadow-violet-900/30"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          <p className="text-center text-gray-400 text-sm mt-7">
            Don't have an account?{" "}

            <Link
              to="/register"
              className="text-violet-400 font-semibold hover:text-violet-300"
            >
              Create account
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}
