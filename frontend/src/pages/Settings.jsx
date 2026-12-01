
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Lock,
  Settings as SettingsIcon,
  Trash2,
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Volume2,
  Mic,
  Loader2,
  ShieldCheck
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function Settings() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    created_at: ""
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showPasswords, setShowPasswords] = useState(false);

  const [preferences, setPreferences] = useState({
    theme: localStorage.getItem("intellchat-theme") || "dark",
    voice_enabled: false,
    sound_enabled: true
  });

  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const theme = preferences.theme;

  const dark = theme === "dark";

  const cardStyle = dark
    ? "bg-[#08294A] border-blue-400/20 text-white"
    : "bg-white border-blue-200 text-slate-900";

  const inputStyle = dark
    ? "bg-[#041B32] border-blue-400/30 text-white placeholder-blue-200/40"
    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400";

  const mutedText = dark ? "text-blue-200/60" : "text-slate-500";

  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("intellchat-theme", theme);
  }, [theme]);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const [profileResponse, preferencesResponse] = await Promise.all([
        api.get("/users/profile"),
        api.get("/users/preferences")
      ]);

      const userData = profileResponse.data.user;

      setProfile({
        full_name: userData.full_name || "",
        email: userData.email || "",
        created_at: userData.created_at || ""
      });

      sessionStorage.setItem("user", JSON.stringify({
        ...user,
        ...userData
      }));

      const savedPreferences = preferencesResponse.data.preferences;

      if (savedPreferences) {
        setPreferences({
          theme: savedPreferences.theme || "dark",
          voice_enabled: savedPreferences.voice_enabled ?? false,
          sound_enabled: savedPreferences.sound_enabled ?? true
        });
      }

    } catch (error) {
      console.error("Settings loading error:", error);

      if (error.response?.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        navigate("/login", { replace: true });
      } else {
        toast.error(
          error.response?.data?.message || "Unable to load settings."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Update profile
  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      const response = await api.put("/users/profile", {
        full_name: profile.full_name,
        email: profile.email
      });

      setProfile(previous => ({
        ...previous,
        ...response.data.user
      }));

      const existingUser = JSON.parse(
        sessionStorage.getItem("user") || "{}"
      );

      sessionStorage.setItem(
        "user",
        JSON.stringify({
          ...existingUser,
          ...response.data.user
        })
      );

      toast.success("Profile updated successfully!");

    } catch (error) {
      console.error("Profile update error:", error);

      toast.error(
        error.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  // Change password
  const handlePasswordChange = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (passwords.newPassword.length < 8) {
      toast.error("New password must contain at least 8 characters.");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    if (passwords.currentPassword === passwords.newPassword) {
      toast.error("New password must be different from current password.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.put("/users/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });

      toast.success(response.data.message || "Password changed successfully!");

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

    } catch (error) {
      console.error("Password change error:", error);

      toast.error(
        error.response?.data?.message || "Unable to change password."
      );
    } finally {
      setSaving(false);
    }
  };

  // Update preferences
  const updatePreference = async (key, value) => {
    const updatedPreferences = {
      ...preferences,
      [key]: value
    };

    setPreferences(updatedPreferences);

    if (key === "theme") {
      localStorage.setItem("intellchat-theme", value);
    }

    try {
      await api.put("/users/preferences", {
        [key]: value
      });

      toast.success("Preference saved.");

    } catch (error) {
      console.error("Preference update error:", error);

      setPreferences(previous => ({
        ...previous,
        [key]: preferences[key]
      }));

      toast.error(
        error.response?.data?.message || "Unable to save preference."
      );
    }
  };

  // Delete account
  const handleDeleteAccount = async (event) => {
    event.preventDefault();

    if (!deletePassword) {
      toast.error("Please enter your password.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.delete("/users/account", {
        data: {
          password: deletePassword
        }
      });

      toast.success(response.data.message || "Account deleted successfully.");

      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      localStorage.removeItem("intellchat-theme");

      navigate("/register", { replace: true });

    } catch (error) {
      console.error("Account deletion error:", error);

      toast.error(
        error.response?.data?.message || "Unable to delete account."
      );
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Lock },
    { id: "preferences", label: "Preferences", icon: SettingsIcon },
    { id: "account", label: "Account", icon: ShieldCheck }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <Loader2 size={32} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen p-4 sm:p-6 lg:p-10 transition-colors"
      style={{
        background: dark ? "#031326" : "#eff6ff",
        color: dark ? "#ffffff" : "#0f172a"
      }}
    >
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}
        <header className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-700 flex items-center justify-center">
              <SettingsIcon size={25} className="text-white" />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                Settings
              </h1>
              <p className={`text-sm ${mutedText}`}>
                Manage your IntelliChat account
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition ${
              dark
                ? "border-blue-400/30 hover:bg-blue-500/20"
                : "border-blue-200 hover:bg-blue-100"
            }`}
          >
            <ArrowLeft size={18} />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-6">

          {/* SIDEBAR */}
          <aside className={`rounded-2xl border p-3 h-fit ${cardStyle}`}>
            <div className="px-3 py-4 mb-3 border-b border-blue-400/10">
              <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold mb-3">
                {profile.full_name.charAt(0).toUpperCase() || "U"}
              </div>

              <p className="font-semibold truncate">
                {profile.full_name}
              </p>

              <p className={`text-xs mt-1 truncate ${mutedText}`}>
                {profile.email}
              </p>
            </div>

            <nav className="space-y-2">
              {tabs.map(tab => {
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                      activeTab === tab.id
                        ? "bg-blue-600 text-white"
                        : dark
                          ? "hover:bg-blue-500/15"
                          : "hover:bg-blue-100"
                    }`}
                  >
                    <Icon size={19} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* CONTENT */}
          <main className={`rounded-2xl border p-5 sm:p-8 ${cardStyle}`}>

            {/* PROFILE */}
            {activeTab === "profile" && (
              <section>
                <h2 className="text-xl font-bold mb-2">
                  Profile information
                </h2>

                <p className={`text-sm mb-7 ${mutedText}`}>
                  Update your personal account information.
                </p>

                <form onSubmit={handleProfileUpdate} className="space-y-5 max-w-xl">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Full name
                    </label>

                    <input
                      value={profile.full_name}
                      onChange={e => setProfile({
                        ...profile,
                        full_name: e.target.value
                      })}
                      required
                      minLength={3}
                      maxLength={100}
                      className={`w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${inputStyle}`}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Email address
                    </label>

                    <input
                      type="email"
                      value={profile.email}
                      onChange={e => setProfile({
                        ...profile,
                        email: e.target.value
                      })}
                      required
                      className={`w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${inputStyle}`}
                    />
                    <p className={`text-xs mt-2 ${mutedText}`}>
                      Email changes currently take effect immediately.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Member since
                    </label>

                    <p className={`text-sm ${mutedText}`}>
                      {profile.created_at
                        ? new Date(profile.created_at).toLocaleDateString()
                        : "Not available"}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium disabled:opacity-50"
                  >
                    {saving
                      ? <Loader2 size={18} className="animate-spin" />
                      : <Save size={18} />}
                    Save profile
                  </button>
                </form>
              </section>
            )}

            {/* SECURITY */}
            {activeTab === "security" && (
              <section>
                <h2 className="text-xl font-bold mb-2">
                  Change password
                </h2>

                <p className={`text-sm mb-7 ${mutedText}`}>
                  Keep your IntelliChat account secure.
                </p>

                <form onSubmit={handlePasswordChange} className="space-y-5 max-w-xl">
                  {[
                    { key: "currentPassword", label: "Current password" },
                    { key: "newPassword", label: "New password" },
                    { key: "confirmPassword", label: "Confirm new password" }
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block text-sm font-medium mb-2">
                        {field.label}
                      </label>

                      <div className="relative">
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={passwords[field.key]}
                          onChange={e => setPasswords({
                            ...passwords,
                            [field.key]: e.target.value
                          })}
                          required
                          maxLength={128}
                          className={`w-full rounded-xl border px-4 py-3 pr-12 outline-none focus:border-blue-500 ${inputStyle}`}
                        />

                        <button
                          type="button"
                          onClick={() => setShowPasswords(!showPasswords)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                          aria-label="Toggle password visibility"
                        >
                          {showPasswords ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium disabled:opacity-50"
                  >
                    {saving
                      ? <Loader2 size={18} className="animate-spin" />
                      : <Lock size={18} />}
                    Update password
                  </button>
                </form>
              </section>
            )}

            {/* PREFERENCES */}
            {activeTab === "preferences" && (
              <section>
                <h2 className="text-xl font-bold mb-2">
                  App preferences
                </h2>

                <p className={`text-sm mb-7 ${mutedText}`}>
                  Customize your IntelliChat experience.
                </p>

                <div className="space-y-5 max-w-xl">

                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-blue-400/20">
                    <div className="flex items-center gap-3">
                      {dark
                        ? <Moon size={22} className="text-blue-400" />
                        : <Sun size={22} className="text-amber-500" />}

                      <div>
                        <p className="font-medium">Appearance</p>
                        <p className={`text-xs ${mutedText}`}>
                          Choose light or dark theme.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => updatePreference(
                        "theme",
                        dark ? "light" : "dark"
                      )}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm"
                    >
                      {dark ? "Light mode" : "Dark mode"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-blue-400/20">
                    <div className="flex items-center gap-3">
                      <Volume2 size={22} className="text-blue-500" />

                      <div>
                        <p className="font-medium">Sound effects</p>
                        <p className={`text-xs ${mutedText}`}>
                          Enable or disable app sound effects.
                        </p>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={preferences.sound_enabled}
                      onChange={e => updatePreference(
                        "sound_enabled",
                        e.target.checked
                      )}
                      className="w-5 h-5 accent-blue-600"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-blue-400/20">
                    <div className="flex items-center gap-3">
                      <Mic size={22} className="text-blue-500" />

                      <div>
                        <p className="font-medium">Voice responses</p>
                        <p className={`text-xs ${mutedText}`}>
                          Enable spoken AI responses when available.
                        </p>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={preferences.voice_enabled}
                      onChange={e => updatePreference(
                        "voice_enabled",
                        e.target.checked
                      )}
                      className="w-5 h-5 accent-blue-600"
                    />
                  </div>

                </div>
              </section>
            )}

            {/* ACCOUNT */}
            {activeTab === "account" && (
              <section>
                <h2 className="text-xl font-bold mb-2">
                  Account management
                </h2>

                <p className={`text-sm mb-7 ${mutedText}`}>
                  Permanently remove your IntelliChat account.
                </p>

                <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5 max-w-xl">
                  <div className="flex items-center gap-3 mb-3 text-red-500">
                    <Trash2 size={23} />
                    <h3 className="font-bold">Delete account</h3>
                  </div>

                  <p className={`text-sm leading-6 mb-5 ${mutedText}`}>
                    This action permanently deletes your account, conversations,
                    messages, and saved preferences. This cannot be undone.
                  </p>

                  {!showDeleteConfirm ? (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium"
                    >
                      Delete my account
                    </button>
                  ) : (
                    <form onSubmit={handleDeleteAccount} className="space-y-4">
                      <p className="text-sm font-medium text-red-500">
                        Enter your current password to confirm deletion.
                      </p>

                      <div className="relative">
                        <input
                          type={showDeletePassword ? "text" : "password"}
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Current password"
                          required
                          className={`w-full rounded-xl border px-4 py-3 pr-12 outline-none focus:border-red-500 ${inputStyle}`}
                        />

                        <button
                          type="button"
                          onClick={() => setShowDeletePassword(!showDeletePassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          {showDeletePassword
                            ? <EyeOff size={19} />
                            : <Eye size={19} />}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={saving}
                          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium disabled:opacity-50"
                        >
                          {saving
                            ? <Loader2 size={18} className="animate-spin" />
                            : <Trash2 size={18} />}
                          Permanently delete
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteConfirm(false);
                            setDeletePassword("");
                          }}
                          className={`px-5 py-3 rounded-xl border ${
                            dark
                              ? "border-blue-400/30 hover:bg-blue-500/10"
                              : "border-slate-300 hover:bg-slate-100"
                          }`}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}
