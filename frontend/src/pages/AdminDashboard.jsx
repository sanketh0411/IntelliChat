
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Activity,
  ShieldCheck,
  Search,
  RefreshCw,
  Trash2,
  Ban,
  CheckCircle,
  LogOut,
  Bot,
  Menu,
  X,
  UserRound,
  MessagesSquare
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    disabled_users: 0,
    total_conversations: 0,
    total_messages: 0
  });

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [statsResponse, usersResponse] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users")
      ]);

      setStats(statsResponse.data.stats);
      setUsers(usersResponse.data.users);

    } catch (error) {
      console.error("Admin dashboard error:", error);

      if (error.response?.status === 401 ||
          error.response?.status === 403) {
        toast.error("Admin access denied.");
        navigate("/dashboard");
      } else {
        toast.error("Unable to load admin dashboard.");
      }

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("intellchat-active-conversation");
    navigate("/login", { replace: true });
  };

  const handleUserStatus = async (userId, currentStatus) => {
    try {
      setActionLoading(userId);

      const response = await api.patch(
        `/admin/users/${userId}/status`,
        {
          is_active: !currentStatus
        }
      );

      setUsers(previous =>
        previous.map(user =>
          user.id === userId
            ? response.data.user
            : user
        )
      );

      toast.success(response.data.message);
      await loadStatsOnly();

    } catch (error) {
      console.error("User status error:", error);
      toast.error(
        error.response?.data?.message || "Unable to update user."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const loadStatsOnly = async () => {
    try {
      const response = await api.get("/admin/stats");
      setStats(response.data.stats);
    } catch (error) {
      console.error("Stats refresh error:", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this user and their associated data?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(userId);

      const response = await api.delete(`/admin/users/${userId}`);

      setUsers(previous =>
        previous.filter(user => user.id !== userId)
      );

      toast.success(response.data.message);
      await loadStatsOnly();

    } catch (error) {
      console.error("Delete user error:", error);
      toast.error(
        error.response?.data?.message || "Unable to delete user."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(user => {
    const value = search.toLowerCase();

    return (
      user.full_name?.toLowerCase().includes(value) ||
      user.email?.toLowerCase().includes(value)
    );
  });

  return (
    <div className="min-h-screen bg-[#080d1a] text-white flex">

      {/* MOBILE OVERLAY */}
      {mobileMenu && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0d1528] border-r border-white/10 flex flex-col transition-transform duration-300 ${
        mobileMenu ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}>

        <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Bot size={23} />
            </div>

            <div>
              <h1 className="font-bold text-lg">IntelliChat</h1>
              <p className="text-xs text-indigo-400">Admin Panel</p>
            </div>
          </div>

          <button
            onClick={() => setMobileMenu(false)}
            className="lg:hidden text-gray-400"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">

          <button
            onClick={() => {
              setActiveTab("overview");
              setMobileMenu(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition ${
              activeTab === "overview"
                ? "bg-indigo-600 text-white"
                : "text-gray-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
            onClick={() => {
              setActiveTab("users");
              setMobileMenu(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition ${
              activeTab === "users"
                ? "bg-indigo-600 text-white"
                : "text-gray-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Users size={19} />
            User Management
          </button>

          <div className="pt-6 px-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider">
              Administration
            </p>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 text-gray-400">
            <ShieldCheck size={19} />
            <span>Administrator</span>
          </div>

        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">

          <button
            onClick={() => navigate("/dashboard")}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
          >
            <MessagesSquare size={19} />
            Back to Chat
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0">

        {/* TOP HEADER */}
        <header className="h-20 px-5 md:px-8 border-b border-white/10 flex items-center justify-between bg-[#0d1528]/70">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden text-gray-300"
            >
              <Menu size={23} />
            </button>

            <div>
              <h2 className="text-xl md:text-2xl font-bold">
                {activeTab === "overview"
                  ? "Dashboard Overview"
                  : "User Management"}
              </h2>

              <p className="text-xs md:text-sm text-gray-400">
                Welcome to IntelliChat administration
              </p>
            </div>

          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition text-sm"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

        </header>

        <div className="p-5 md:p-8">

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <RefreshCw className="animate-spin text-indigo-400" size={35} />
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (

                <>

                  <div className="mb-8">
                    <h3 className="text-lg font-semibold">
                      Platform Statistics
                    </h3>

                    <p className="text-sm text-gray-400 mt-1">
                      Overview of your IntelliChat platform
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                    {/* TOTAL USERS */}
                    <div className="bg-[#111c33] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl bg-indigo-500/15 text-indigo-400">
                          <Users size={23} />
                        </div>
                        <span className="text-xs text-gray-400">All time</span>
                      </div>

                      <p className="text-gray-400 text-sm mt-5">
                        Total Users
                      </p>

                      <h3 className="text-3xl font-bold mt-1">
                        {stats.total_users}
                      </h3>
                    </div>

                    {/* ACTIVE USERS */}
                    <div className="bg-[#111c33] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400">
                          <Activity size={23} />
                        </div>
                        <span className="text-xs text-emerald-400">Enabled</span>
                      </div>

                      <p className="text-gray-400 text-sm mt-5">
                        Active Users
                      </p>

                      <h3 className="text-3xl font-bold mt-1">
                        {stats.active_users}
                      </h3>
                    </div>

                    {/* DISABLED USERS */}
                    <div className="bg-[#111c33] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl bg-red-500/15 text-red-400">
                          <Ban size={23} />
                        </div>
                        <span className="text-xs text-red-400">Disabled</span>
                      </div>

                      <p className="text-gray-400 text-sm mt-5">
                        Disabled Users
                      </p>

                      <h3 className="text-3xl font-bold mt-1">
                        {stats.disabled_users}
                      </h3>
                    </div>

                    {/* CONVERSATIONS */}
                    <div className="bg-[#111c33] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400">
                          <MessageSquare size={23} />
                        </div>
                      </div>

                      <p className="text-gray-400 text-sm mt-5">
                        Total Conversations
                      </p>

                      <h3 className="text-3xl font-bold mt-1">
                        {stats.total_conversations}
                      </h3>
                    </div>

                    {/* MESSAGES */}
                    <div className="bg-[#111c33] border border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-400">
                          <MessagesSquare size={23} />
                        </div>
                      </div>

                      <p className="text-gray-400 text-sm mt-5">
                        Total Messages
                      </p>

                      <h3 className="text-3xl font-bold mt-1">
                        {stats.total_messages}
                      </h3>
                    </div>

                  </div>

                  <div className="mt-8 bg-[#111c33] border border-white/10 rounded-2xl p-6">
                    <h3 className="font-semibold text-lg">
                      Quick Actions
                    </h3>

                    <p className="text-gray-400 text-sm mt-1 mb-5">
                      Manage your IntelliChat platform
                    </p>

                    <button
                      onClick={() => setActiveTab("users")}
                      className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition flex items-center gap-2"
                    >
                      <Users size={18} />
                      Manage Users
                    </button>
                  </div>

                </>
              )}

              {/* USER MANAGEMENT TAB */}
              {activeTab === "users" && (

                <div className="bg-[#111c33] border border-white/10 rounded-2xl overflow-hidden">

                  <div className="p-5 md:p-6 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">

                    <div>
                      <h3 className="text-lg font-semibold">
                        User Management
                      </h3>

                      <p className="text-sm text-gray-400 mt-1">
                        Manage registered IntelliChat accounts
                      </p>
                    </div>

                    <div className="relative w-full md:w-72">
                      <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                      />

                      <input
                        type="text"
                        placeholder="Search users..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-[#080d1a] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>

                  </div>

                  <div className="overflow-x-auto">

                    <table className="w-full text-left min-w-[750px]">

                      <thead className="bg-white/5 text-gray-400 text-xs uppercase">
                        <tr>
                          <th className="px-6 py-4">User</th>
                          <th className="px-6 py-4">Role</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4">Joined</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-white/5">

                        {filteredUsers.map((user) => (

                          <tr
                            key={user.id}
                            className="hover:bg-white/[0.03] transition"
                          >

                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">

                                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                  <UserRound size={19} />
                                </div>

                                <div>
                                  <p className="font-medium text-sm">
                                    {user.full_name}
                                  </p>

                                  <p className="text-xs text-gray-400 mt-1">
                                    {user.email}
                                  </p>
                                </div>

                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <span className={`text-xs px-3 py-1 rounded-full ${
                                user.role === "admin"
                                  ? "bg-purple-500/15 text-purple-400"
                                  : "bg-blue-500/15 text-blue-400"
                              }`}>
                                {user.role}
                              </span>
                            </td>

                            <td className="px-6 py-4">
                              <span className={`text-xs px-3 py-1 rounded-full ${
                                user.is_active
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-red-500/15 text-red-400"
                              }`}>
                                {user.is_active ? "Active" : "Disabled"}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-sm text-gray-400">
                              {user.created_at
                                ? new Date(user.created_at).toLocaleDateString()
                                : "—"}
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center justify-end gap-2">

                                {user.role !== "admin" && (
                                  <>

                                    <button
                                      onClick={() =>
                                        handleUserStatus(
                                          user.id,
                                          user.is_active
                                        )
                                      }
                                      disabled={actionLoading === user.id}
                                      title={user.is_active ? "Disable user" : "Enable user"}
                                      className={`p-2 rounded-lg transition disabled:opacity-50 ${
                                        user.is_active
                                          ? "text-orange-400 hover:bg-orange-500/10"
                                          : "text-emerald-400 hover:bg-emerald-500/10"
                                      }`}
                                    >
                                      {user.is_active
                                        ? <Ban size={17} />
                                        : <CheckCircle size={17} />}
                                    </button>

                                    <button
                                      onClick={() =>
                                        handleDeleteUser(user.id)
                                      }
                                      disabled={actionLoading === user.id}
                                      title="Delete user"
                                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
                                    >
                                      <Trash2 size={17} />
                                    </button>

                                  </>
                                )}

                                {user.role === "admin" && (
                                  <span className="text-xs text-gray-500">
                                    Protected
                                  </span>
                                )}

                              </div>
                            </td>

                          </tr>

                        ))}

                        {filteredUsers.length === 0 && (
                          <tr>
                            <td
                              colSpan="5"
                              className="text-center py-12 text-gray-400"
                            >
                              No users found.
                            </td>
                          </tr>
                        )}

                      </tbody>

                    </table>

                  </div>

                  <div className="px-6 py-4 border-t border-white/10 text-sm text-gray-400">
                    Showing {filteredUsers.length} of {users.length} users
                  </div>

                </div>

              )}

            </>
          )}

        </div>

        <footer className="px-5 md:px-8 py-5 border-t border-white/10 text-center text-xs text-gray-500">
          IntelliChat Admin Panel © {new Date().getFullYear()}
        </footer>

      </main>

    </div>
  );
}
        