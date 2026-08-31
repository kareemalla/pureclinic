import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Building2,
  Users,
  FileText,
  Settings,
  Shield,
  LogOut,
  Lock,
  DollarSign,
  PieChart,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  Plus,
  Edit,
  Eye,
  EyeOff,
  Check,
  X,
  Calculator,
  Search,
  UserCheck,
  Menu,
  Home,
  History,
} from "lucide-react";

axios.defaults.withCredentials = true;

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await axios.get("/api/auth/me");
      setUser(res.data.user);
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
        <div className="text-xl font-bold animate-pulse">جاري التحميل...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={setUser} />;
  }

  return <MainLayout user={user} onLogout={() => setUser(null)} />;
}

// ----------------------------------------------------------------------
// LOGIN SCREEN
// ----------------------------------------------------------------------
function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post("/api/auth/login", { username, password });
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(err.response?.data?.error || "فشل تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#073B3A] via-[#0D5C5B] to-[#073B3A] p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-8 border border-gray-100">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center mb-4 bg-slate-50 p-2 border border-gray-100 shadow-sm">
            <img
              src="/logo_pure.png"
              alt="Pure Clinic Logo"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-gray-900">
            بيور كلينك | PURE CLINIC
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            بوابة إدارة المساهمين والأسهم
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-r-4 border-red-500 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              اسم المستخدم
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] focus:border-[#0D5C5B] outline-none text-base transition"
              placeholder="أدخل اسم المستخدم"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] focus:border-[#0D5C5B] outline-none text-base transition pl-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-2"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-[#0D5C5B] hover:bg-[#073B3A] active:scale-[0.99] text-white font-semibold rounded-xl shadow-lg shadow-[#0D5C5B]/20 transition duration-200 disabled:opacity-50 text-base"
          >
            {loading ? "جاري التحقق..." : "تسجيل الدخول"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center text-xs text-gray-400">
          PURE CLINIC © 2026 - جميع الحقوق محفوظة
        </div>
      </div>
    </div>
  );
}

function ShareholderSearchField({ onSelect, initialValue = null }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(initialValue);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!searchTerm) {
      setResults([]);
      return;
    }
    const handler = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `/api/shareholders/search?q=${encodeURIComponent(searchTerm)}`,
        );
        setResults(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleSelect = (sh) => {
    setSelected(sh);
    setSearchTerm("");
    setIsOpen(false);
    onSelect(sh.id);
  };

  const handleClear = () => {
    setSelected(null);
    onSelect("");
  };

  if (selected) {
    return (
      <div className="w-full px-4 py-3 border rounded-xl bg-gray-50 flex items-center justify-between">
        <span className="font-semibold text-[#0D5C5B]">
          {selected.full_name}
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="text-gray-500 hover:text-red-600"
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div className="relative">
        <input
          type="text"
          placeholder="اكتب اسم المساهم أو رقم الهاتف... 🔍"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          className="w-full px-4 py-3 border rounded-xl text-base"
        />
        {loading && (
          <div className="absolute left-3 top-3">
            <div className="w-5 h-5 border-2 border-[#0D5C5B] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
      {isOpen && results.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-white border rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {results.map((sh) => (
            <li
              key={sh.id}
              onClick={() => handleSelect(sh)}
              className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b last:border-0"
            >
              <div className="font-semibold">{sh.full_name}</div>
              <div className="text-xs text-gray-500">
                {sh.phone} - {sh.national_id}
              </div>
            </li>
          ))}
        </ul>
      )}
      {isOpen && searchTerm && !loading && results.length === 0 && (
        <div className="absolute z-50 w-full mt-1 p-4 bg-white border rounded-xl shadow-lg text-center text-gray-500">
          لا توجد نتائج
        </div>
      )}
    </div>
  );
}
function MainLayout({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState(
    user.role === "USER"
      ? "my_dashboard"
      : user.role === "SALES"
        ? "calculator"
        : "overview",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post("/api/auth/logout");
      onLogout();
    } catch (err) {
      onLogout();
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col md:flex-row bg-[#F8FAFC] pb-20 md:pb-0 overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-[#073B3A] text-slate-300 flex-col shadow-xl flex-shrink-0">
        <div className="p-6 border-b border-[#0D5C5B] flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl p-1.5 flex items-center justify-center shadow-md flex-shrink-0">
            <img
              src="/logo_pure.png"
              alt="Logo"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div>
            <h2 className="font-bold text-white text-base">بيور كلينك</h2>
            <span className="text-xs px-2.5 py-0.5 bg-[#14B8A6]/20 text-[#14B8A6] rounded-full font-medium inline-block mt-1">
              {user.role === "ADMIN"
                ? "مسؤول النظام"
                : user.role === "SALES"
                  ? "موظف مبيعات"
                  : "مساهم معتمد"}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {user.role === "ADMIN" && (
            <>
              <SidebarItem
                icon={<PieChart size={20} />}
                label="لوحة الإحصائيات"
                active={activeTab === "overview"}
                onClick={() => setActiveTab("overview")}
              />
              <SidebarItem
                icon={<Settings size={20} />}
                label="إعدادات الشركة"
                active={activeTab === "settings"}
                onClick={() => setActiveTab("settings")}
              />
              <SidebarItem
                icon={<Users size={20} />}
                label="إدارة المساهمين"
                active={activeTab === "shareholders"}
                onClick={() => setActiveTab("shareholders")}
              />
              <SidebarItem
                icon={<FileText size={20} />}
                label="طلبات الدفع"
                active={activeTab === "payment_requests"}
                onClick={() => setActiveTab("payment_requests")}
              />
              <SidebarItem
                icon={<FileText size={20} />}
                label="طلبات شراء المساهمين"
                active={activeTab === "shareholder_requests"}
                onClick={() => setActiveTab("shareholder_requests")}
              />
              <SidebarItem
                icon={<DollarSign size={20} />}
                label="المعاملات وسجل الملكية"
                active={activeTab === "transactions"}
                onClick={() => setActiveTab("transactions")}
              />
              <SidebarItem
                icon={<AlertTriangle size={20} />}
                label="مراقبة صلاحية الهويات"
                active={activeTab === "expirations"}
                onClick={() => setActiveTab("expirations")}
              />
              <SidebarItem
                icon={<Download size={20} />}
                label="مركز تقارير الإكسل"
                active={activeTab === "reports"}
                onClick={() => setActiveTab("reports")}
              />
              <SidebarItem
                icon={<Shield size={20} />}
                label="إدارة حسابات المستخدمين"
                active={activeTab === "users"}
                onClick={() => setActiveTab("users")}
              />
            </>
          )}

          {user.role === "SALES" && (
            <>
              <SidebarItem
                icon={<Calculator size={20} />}
                label="حاسبة الأسهم"
                active={activeTab === "calculator"}
                onClick={() => setActiveTab("calculator")}
              />
              <SidebarItem
                icon={<Plus size={20} />}
                label="إنشاء طلب دفع"
                active={activeTab === "create_request"}
                onClick={() => setActiveTab("create_request")}
              />
              <SidebarItem
                icon={<FileText size={20} />}
                label="طلبات الدفع الخاصة بي"
                active={activeTab === "sales_requests"}
                onClick={() => setActiveTab("sales_requests")}
              />
            </>
          )}

          {user.role === "USER" && (
            <>
              <SidebarItem
                icon={<Home size={20} />}
                label="لوحة المساهم"
                active={activeTab === "my_dashboard"}
                onClick={() => setActiveTab("my_dashboard")}
              />
              <SidebarItem
                icon={<Plus size={20} />}
                label="طلب شراء أسهم"
                active={activeTab === "purchase_shares"}
                onClick={() => setActiveTab("purchase_shares")}
              />
              <SidebarItem
                icon={<Lock size={20} />}
                label="تغيير كلمة المرور"
                active={activeTab === "change_password"}
                onClick={() => setActiveTab("change_password")}
              />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-[#0D5C5B]">
          <div className="px-3 py-2 text-sm text-slate-400 mb-2 truncate">
            مرحباً، <strong className="text-white">{user.username}</strong>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white rounded-xl transition text-sm font-medium"
          >
            <LogOut size={18} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-[#073B3A] text-white h-16 flex items-center justify-between px-4 shadow-md sticky top-0 z-30 w-full">
        <div className="flex items-center gap-2.5">
          {user.role === "USER" && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-white hover:bg-white/10 rounded-xl transition focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          )}
          <div className="w-9 h-9 bg-white rounded-xl p-1 flex items-center justify-center shadow">
            <img
              src="/logo_pure.png"
              alt="Logo"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div>
            <span className="font-bold text-sm block">بيور كلينك</span>
            <span className="text-[10px] text-[#14B8A6] font-medium">
              {user.role === "ADMIN"
                ? "مسؤول النظام"
                : user.role === "SALES"
                  ? "مبيعات"
                  : "مساهم معتمد"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-[#0D5C5B] px-3 py-1 rounded-full text-slate-200 font-medium truncate max-w-[120px]">
            {user.username}
          </span>
        </div>
      </header>

      {/* Mobile Slide-out Menu from RIGHT (RTL) for USER */}
      {user.role === "USER" && (
        <>
          {/* Backdrop */}
          {mobileMenuOpen && (
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
            />
          )}

          {/* Drawer Sliding from RIGHT */}
          <div
            className={`fixed inset-y-0 right-0 z-50 w-72 bg-[#073B3A] text-white shadow-2xl transform transition-transform duration-300 ease-in-out md:hidden flex flex-col ${mobileMenuOpen ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="p-6 border-b border-[#0D5C5B] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-xl p-1.5 flex items-center justify-center shadow">
                  <img
                    src="/logo_pure.png"
                    alt="Logo"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">بيور كلينك</h3>
                  <span className="text-[11px] text-[#14B8A6]">
                    قائمة المساهم
                  </span>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-2">
              <button
                onClick={() => {
                  setActiveTab("my_dashboard");
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition ${activeTab === "my_dashboard" ? "bg-[#0D5C5B] text-white shadow-md" : "text-slate-300 hover:bg-white/5"}`}
              >
                <Home size={20} />
                <span>لوحة المساهم (الرئيسية)</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab("purchase_shares");
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition ${activeTab === "purchase_shares" ? "bg-[#0D5C5B] text-white shadow-md" : "text-slate-300 hover:bg-white/5"}`}
              >
                <Plus size={20} />
                <span>طلب شراء أسهم</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab("change_password");
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition ${activeTab === "change_password" ? "bg-[#0D5C5B] text-white shadow-md" : "text-slate-300 hover:bg-white/5"}`}
              >
                <Lock size={20} />
                <span>تغيير كلمة المرور</span>
              </button>
            </nav>

            <div className="p-4 border-t border-[#0D5C5B]">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white rounded-xl transition text-sm font-medium"
              >
                <LogOut size={18} />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Mobile Bottom Navigation for USER */}
      {user.role === "USER" && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 flex justify-around items-center h-16 shadow-lg">
          <button
            onClick={() => setActiveTab("my_dashboard")}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium transition ${activeTab === "my_dashboard" ? "text-[#0D5C5B] font-bold bg-[#E6F4F4]/50" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Home size={22} className="mb-0.5" />
            <span>الرئيسية</span>
          </button>
          <button
            onClick={() => setActiveTab("purchase_shares")}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium transition ${activeTab === "purchase_shares" ? "text-[#0D5C5B] font-bold bg-[#E6F4F4]/50" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Plus size={22} className="mb-0.5" />
            <span>شراء</span>
          </button>
          <button
            onClick={() => setActiveTab("change_password")}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium transition ${activeTab === "change_password" ? "text-[#0D5C5B] font-bold bg-[#E6F4F4]/50" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Lock size={22} className="mb-0.5" />
            <span>كلمة المرور</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium text-red-500 hover:bg-red-50 transition"
          >
            <LogOut size={22} className="mb-0.5" />
            <span>خروج</span>
          </button>
        </nav>
      )}

      {/* Main Content Area */}
      <main className="w-full md:flex-1 flex flex-col min-w-0 min-h-[100dvh] overflow-y-auto">
        <header className="hidden md:flex bg-white border-b border-gray-200 h-16 items-center justify-between px-8 shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">
            {activeTab === "overview" && "لوحة إحصائيات النظام"}
            {activeTab === "settings" && "إعدادات الشركة"}
            {activeTab === "shareholders" && "إدارة المساهمين والأسهم"}
            {activeTab === "payment_requests" && "مراجعة طلبات الدفع"}
            {activeTab === "shareholder_requests" && "طلبات شراء المساهمين"}
            {activeTab === "transactions" && "المعاملات وسجل الملكية"}
            {activeTab === "expirations" && "مراقبة صلاحية البطاقات"}
            {activeTab === "reports" && "مركز تقارير الإكسل"}
            {activeTab === "users" && "إدارة حسابات النظام"}
            {activeTab === "calculator" && "حاسبة الأسهم الفورية"}
            {activeTab === "create_request" && "إنشاء طلب دفع جديد"}
            {activeTab === "sales_requests" && "طلبات الدفع المسجلة"}
            {activeTab === "my_dashboard" && "لوحة معلومات المساهم"}
            {activeTab === "purchase_shares" && "طلب شراء أسهم"}
            {activeTab === "change_password" && "تغيير كلمة المرور"}
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#0D5C5B] bg-[#E6F4F4] px-4 py-1.5 rounded-xl border border-[#0D5C5B]/20">
              {user.role === "ADMIN"
                ? "مسؤول النظام"
                : user.role === "SALES"
                  ? "موظف مبيعات"
                  : "مساهم معتمد"}
            </span>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 flex-1 w-full">
          {activeTab === "overview" && <AdminOverview />}
          {activeTab === "settings" && <CompanySettingsView />}
          {activeTab === "shareholders" && <ShareholdersManagementView />}
          {activeTab === "payment_requests" && <PaymentRequestsView />}
          {activeTab === "shareholder_requests" && (
            <AdminShareholderRequestsView />
          )}
          {activeTab === "transactions" && <TransactionsView />}
          {activeTab === "expirations" && <ExpirationsView />}
          {activeTab === "reports" && <ReportsView />}
          {activeTab === "users" && <UsersManagementView />}
          {activeTab === "calculator" && <SalesCalculatorView />}
          {activeTab === "create_request" && <SalesCreateRequestView />}
          {activeTab === "sales_requests" && <PaymentRequestsView />}
          {activeTab === "my_dashboard" && (
            <UserDashboardView
              shareholderId={user.shareholder_id}
              username={user.username}
            />
          )}
          {activeTab === "purchase_shares" && (
            <ShareholderPurchaseDashboardView />
          )}
          {activeTab === "change_password" && <ChangePasswordView />}
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition duration-200 ${
        active
          ? "bg-[#0D5C5B] text-white shadow-md shadow-[#0D5C5B]/30"
          : "text-slate-300 hover:bg-[#0D5C5B]/50 hover:text-white"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

// ----------------------------------------------------------------------
// ADMIN OVERVIEW DASHBOARD
// ----------------------------------------------------------------------
function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [settingsRes, shRes, reqRes, expRes] = await Promise.all([
        axios.get("/api/settings"),
        axios.get("/api/shareholders"),
        axios.get("/api/sales/payment-requests"),
        axios.get("/api/expirations"),
      ]);

      const settings = settingsRes.data;
      const shareholders = shRes.data;
      const requests = reqRes.data;
      const expirations = expRes.data;

      const totalSoldShares = shareholders.reduce(
        (acc, sh) => acc + Number(sh.current_shares),
        0,
      );
      const pendingReqs = requests.filter((r) => r.status === "PENDING").length;
      const expiredCount = expirations.filter(
        (e) => e.id_status === "EXPIRED",
      ).length;
      const expiringSoonCount = expirations.filter(
        (e) => e.id_status === "EXPIRING SOON",
      ).length;
      const totalInvestment = totalSoldShares * Number(settings.share_price);

      setStats({
        totalShares: settings.total_shares,
        availableShares: settings.available_shares,
        soldShares: totalSoldShares,
        sharePrice: settings.share_price,
        feePercentage: settings.fee_percentage,
        shareholdersCount: shareholders.length,
        pendingRequests: pendingReqs,
        expiredCount,
        expiringSoonCount,
        totalInvestment,
      });
    } catch (err) {
      console.error("Error fetching stats:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className="text-center py-12 text-gray-500 font-medium">
        جاري تحميل الإحصائيات...
      </div>
    );
  if (!stats)
    return (
      <div className="text-center py-12 text-red-500 font-medium">
        فشل تحميل البيانات
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="إجمالي أسهم الشركة"
          value={Number(stats.totalShares).toLocaleString()}
          icon={<Building2 className="text-[#0D5C5B]" size={24} />}
          bg="bg-[#E6F4F4]"
        />
        <StatCard
          title="الأسهم المتاحة للبيع"
          value={Number(stats.availableShares).toLocaleString()}
          icon={<PieChart className="text-emerald-600" size={24} />}
          bg="bg-emerald-50"
        />
        <StatCard
          title="الأسهم المباعة/المملوكة"
          value={Number(stats.soldShares).toLocaleString()}
          icon={<Users className="text-indigo-600" size={24} />}
          bg="bg-indigo-50"
        />
        <StatCard
          title="سعر السهم الحالي"
          value={`${Number(stats.sharePrice).toLocaleString()} ج.م`}
          icon={<DollarSign className="text-amber-600" size={24} />}
          bg="bg-amber-50"
        />
        <StatCard
          title="المصاريف الادارية الإضافية"
          value={`${stats.feePercentage}%`}
          icon={<Shield className="text-purple-600" size={24} />}
          bg="bg-purple-50"
        />
        <StatCard
          title="عدد المساهمين"
          value={stats.shareholdersCount}
          icon={<UserCheck className="text-teal-600" size={24} />}
          bg="bg-teal-50"
        />
        <StatCard
          title="طلبات الدفع المعلقة"
          value={stats.pendingRequests}
          icon={<Clock className="text-orange-600" size={24} />}
          bg="bg-orange-50"
        />
        <StatCard
          title="إجمالي قيمة الاستثمارات الحالية"
          value={`${Number(stats.totalInvestment).toLocaleString()} ج.م`}
          icon={<DollarSign className="text-[#0D5C5B]" size={24} />}
          bg="bg-[#E6F4F4]"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <AlertTriangle className="text-red-500" size={20} />
            <span>تنبيهات صلاحية الهويات</span>
          </h3>
          <div className="flex gap-4">
            <div className="flex-1 bg-red-50 p-4 rounded-xl border border-red-100 text-center">
              <span className="block text-2xl font-bold text-red-600">
                {stats.expiredCount}
              </span>
              <span className="text-sm font-medium text-red-700">
                بطاقات منتهية
              </span>
            </div>
            <div className="flex-1 bg-amber-50 p-4 rounded-xl border border-amber-100 text-center">
              <span className="block text-2xl font-bold text-amber-600">
                {stats.expiringSoonCount}
              </span>
              <span className="text-sm font-medium text-amber-700">
                توشك على الانتهاء (&lt;=30 يوم)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, bg }) {
  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-gray-200 flex items-center justify-between">
      <div>
        <p className="text-xs sm:text-sm font-medium text-gray-500">{title}</p>
        <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
          {value}
        </p>
      </div>
      <div className={`p-3.5 sm:p-4 rounded-2xl ${bg}`}>{icon}</div>
    </div>
  );
}

// ----------------------------------------------------------------------
// COMPANY SETTINGS VIEW
// ----------------------------------------------------------------------
function CompanySettingsView() {
  const [settings, setSettings] = useState({
    total_shares: "",
    available_shares: "",
    share_price: "",
    fee_percentage: "",
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get("/api/settings");
      setSettings(res.data);
    } catch (err) {
      setError("فشل جلب إعدادات الشركة");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const res = await axios.put("/api/settings", settings);
      setSettings(res.data.settings);
      setMessage(
        "تم تحديث إعدادات الشركة بنجاح، وستنعكس فوراً على كافة الحسابات.",
      );
    } catch (err) {
      setError(err.response?.data?.error || "حدث خطأ أثناء التحديث");
    }
  };

  if (loading) return <div className="text-center py-12">جاري التحميل...</div>;

  return (
    <div className="max-w-2xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200">
      <h3 className="text-lg font-bold text-gray-900 mb-6">
        إعدادات الشركة العامة
      </h3>

      {message && (
        <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleUpdate} className="space-y-4 sm:space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            إجمالي أسهم الشركة
          </label>
          <input
            type="number"
            required
            value={settings.total_shares}
            onChange={(e) =>
              setSettings({ ...settings, total_shares: e.target.value })
            }
            className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] outline-none text-base"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            الأسهم المتاحة للبيع (يتحكم بها المسؤول)
          </label>
          <input
            type="number"
            required
            value={settings.available_shares}
            onChange={(e) =>
              setSettings({ ...settings, available_shares: e.target.value })
            }
            className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] outline-none text-base"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            سعر السهم الحالي (ج.م)
          </label>
          <input
            type="number"
            step="0.01"
            required
            value={settings.share_price}
            onChange={(e) =>
              setSettings({ ...settings, share_price: e.target.value })
            }
            className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] outline-none text-base"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            نسبة المصاريف الادارية (%)
          </label>
          <input
            type="number"
            step="0.01"
            required
            value={settings.fee_percentage}
            onChange={(e) =>
              setSettings({ ...settings, fee_percentage: e.target.value })
            }
            className="w-full px-4 py-3.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#0D5C5B] outline-none text-base"
          />
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto py-3.5 px-6 bg-[#0D5C5B] hover:bg-[#073B3A] active:scale-[0.99] text-white font-semibold rounded-xl shadow transition text-base"
        >
          حفظ التغييرات
        </button>
      </form>
    </div>
  );
}

// ----------------------------------------------------------------------
// SHAREHOLDERS MANAGEMENT VIEW
// ----------------------------------------------------------------------
function ShareholdersManagementView() {
  const [shareholders, setShareholders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSh, setSelectedSh] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: "",
    phone: "",
    national_id: "",
    id_expiration_date: "",
  });
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    full_name: "",
    phone: "",
    national_id: "",
    id_expiration_date: "",
    shares: "",
    create_user: false,
    username: "",
    password: "",
  });
  const [newSharesInput, setNewSharesInput] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    fetchShareholders();
  }, [debouncedSearchTerm]);

  const fetchShareholders = async () => {
    try {
      const res = await axios.get(
        `/api/shareholders?search=${debouncedSearchTerm}`,
      );
      setShareholders(res.data);
    } catch (err) {
      console.error("Error fetching shareholders:", err);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = async (sh) => {
    try {
      const res = await axios.get(`/api/shareholders/${sh.id}`);
      setSelectedSh(res.data);
      setDetailModalOpen(true);
    } catch (err) {
      alert("فشل جلب تفاصيل المساهم");
    }
  };

  const openEdit = (sh) => {
    setSelectedSh(sh);
    setEditForm({
      full_name: sh.full_name,
      phone: sh.phone,
      national_id: sh.national_id,
      id_expiration_date: sh.id_expiration_date
        ? sh.id_expiration_date.split("T")[0]
        : "",
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/shareholders/${selectedSh.id}`, editForm);
      setEditModalOpen(false);
      fetchShareholders();
      alert("تم تحديث بيانات المساهم بنجاح");
    } catch (err) {
      alert(err.response?.data?.error || "فشل التحديث");
    }
  };

  const openAdjust = (sh) => {
    setSelectedSh(sh);
    setNewSharesInput(sh.current_shares);
    setAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`/api/shareholders/${selectedSh.id}/adjust-shares`, {
        new_shares: newSharesInput,
      });
      setAdjustModalOpen(false);
      fetchShareholders();
      alert("تم تعديل عدد الأسهم بنجاح وتسجيل العملية في سجل الملكية");
    } catch (err) {
      alert(err.response?.data?.error || "فشل تعديل الأسهم");
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("/api/shareholders", addForm);
      setAddModalOpen(false);
      setAddForm({
        full_name: "",
        phone: "",
        national_id: "",
        id_expiration_date: "",
        shares: "",
        create_user: false,
        username: "",
        password: "",
      });
      fetchShareholders();
      alert("تم إضافة المساهم الجديد بنجاح");
    } catch (err) {
      alert(err.response?.data?.error || "فشل إضافة المساهم");
    }
  };

  if (loading) return <div className="text-center py-12">جاري التحميل...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center gap-4 flex-wrap">
        <h3 className="text-lg font-bold text-gray-900">قائمة المساهمين</h3>
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="بحث عن مساهم..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-xl"
          />
          <Search
            className="absolute right-3 top-2.5 text-gray-400"
            size={18}
          />
        </div>
        <button
          onClick={() => setAddModalOpen(true)}
          className="flex items-center gap-2 bg-[#0D5C5B] text-white px-4 py-2 rounded-xl font-medium hover:bg-[#073B3A] transition"
        >
          <Plus size={18} />
          <span>إضافة مساهم جديد</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b border-gray-200">
              <th className="p-4">الاسم الكامل</th>
              <th className="p-4">رقم الهاتف</th>
              <th className="p-4">الرقم القومي</th>
              <th className="p-4">الأسهم الحالية</th>
              <th className="p-4">نسبة الملكية</th>
              <th className="p-4">إجمالي القيمة</th>
              <th className="p-4 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {shareholders.map((sh) => (
              <tr key={sh.id} className="hover:bg-gray-50/50">
                <td className="p-4 font-semibold text-gray-900">
                  {sh.full_name}
                </td>
                <td className="p-4 text-gray-600">{sh.phone}</td>
                <td className="p-4 text-gray-600">{sh.national_id}</td>
                <td className="p-4 font-bold text-[#0D5C5B]">
                  {Number(sh.current_shares).toLocaleString()}
                </td>
                <td className="p-4 text-gray-600">
                  {Number(sh.ownership_percentage).toFixed(4)}%
                </td>
                <td className="p-4 text-gray-900 font-semibold">
                  {Number(sh.current_total_value).toLocaleString()} ج.م
                </td>
                <td className="p-4 flex items-center justify-center gap-2">
                  <button
                    onClick={() => openDetail(sh)}
                    className="p-2 bg-[#E6F4F4] text-[#0D5C5B] rounded-xl hover:bg-[#0D5C5B] hover:text-white transition"
                    title="عرض التفاصيل"
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    onClick={() => openEdit(sh)}
                    className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition"
                    title="تعديل البيانات"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => openAdjust(sh)}
                    className="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition"
                    title="تعديل الأسهم يدوياً"
                  >
                    <Plus size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add New Shareholder Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              إضافة مساهم جديد
            </h3>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  value={addForm.full_name}
                  onChange={(e) =>
                    setAddForm({ ...addForm, full_name: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="text"
                  required
                  value={addForm.phone}
                  onChange={(e) =>
                    setAddForm({ ...addForm, phone: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  الرقم القومي
                </label>
                <input
                  type="text"
                  required
                  value={addForm.national_id}
                  onChange={(e) =>
                    setAddForm({ ...addForm, national_id: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  تاريخ انتهاء البطاقة
                </label>
                <input
                  type="date"
                  required
                  value={addForm.id_expiration_date}
                  onChange={(e) =>
                    setAddForm({
                      ...addForm,
                      id_expiration_date: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  عدد الأسهم
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={addForm.shares}
                  onChange={(e) =>
                    setAddForm({ ...addForm, shares: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="create_user"
                  checked={addForm.create_user}
                  onChange={(e) =>
                    setAddForm({ ...addForm, create_user: e.target.checked })
                  }
                  className="w-5 h-5 rounded"
                />
                <label htmlFor="create_user" className="text-sm text-gray-700">
                  إنشاء حساب مستخدم للمساهم
                </label>
              </div>
              {addForm.create_user && (
                <>
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">
                      اسم المستخدم
                    </label>
                    <input
                      type="text"
                      required
                      value={addForm.username}
                      onChange={(e) =>
                        setAddForm({ ...addForm, username: e.target.value })
                      }
                      className="w-full px-4 py-3 border rounded-xl text-base"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">
                      كلمة المرور
                    </label>
                    <input
                      type="password"
                      required
                      value={addForm.password}
                      onChange={(e) =>
                        setAddForm({ ...addForm, password: e.target.value })
                      }
                      className="w-full px-4 py-3 border rounded-xl text-base"
                    />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-[#0D5C5B] text-white rounded-xl font-medium"
                >
                  إضافة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModalOpen && selectedSh && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="text-xl font-bold text-gray-900">
                تفاصيل المساهم: {selectedSh.shareholder.full_name}
              </h3>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-2xl text-sm">
              <div>
                <span className="text-gray-500 text-xs block">
                  الرقم القومي:
                </span>{" "}
                <span className="font-semibold">
                  {selectedSh.shareholder.national_id}
                </span>
              </div>
              <div>
                <span className="text-gray-500 text-xs block">
                  انتهاء البطاقة:
                </span>{" "}
                <span className="font-semibold">
                  {selectedSh.shareholder.id_expiration_date?.split("T")[0]}
                </span>
              </div>
              <div>
                <span className="text-gray-500 text-xs block">
                  الأسهم الحالية:
                </span>{" "}
                <span className="font-semibold text-[#0D5C5B]">
                  {Number(
                    selectedSh.shareholder.current_shares,
                  ).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-gray-500 text-xs block">
                  نسبة الملكية:
                </span>{" "}
                <span className="font-semibold">
                  {Number(selectedSh.shareholder.ownership_percentage).toFixed(
                    4,
                  )}
                  %
                </span>
              </div>
            </div>

            <h4 className="font-bold text-gray-800 mb-3">
              سجل معاملات المساهم
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse min-w-[500px]">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 border-b">
                    <th className="p-2.5">النوع</th>
                    <th className="p-2.5">الأسهم</th>
                    <th className="p-2.5">سعر الشراء التاريخي</th>
                    <th className="p-2.5">المبلغ النهائي</th>
                    <th className="p-2.5">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {selectedSh.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="p-2.5 font-medium">
                        {tx.transaction_type === "PURCHASE"
                          ? "شراء"
                          : "أسهم اضافية"}
                      </td>
                      <td className="p-2.5 font-bold text-[#0D5C5B]">
                        {tx.shares_added}
                      </td>
                      <td className="p-2.5">{tx.purchase_price} ج.م</td>
                      <td className="p-2.5 font-semibold">
                        {tx.final_amount} ج.م
                      </td>
                      <td className="p-2.5 text-gray-500">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              تعديل بيانات المساهم
            </h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, full_name: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  الرقم القومي
                </label>
                <input
                  type="text"
                  required
                  value={editForm.national_id}
                  onChange={(e) =>
                    setEditForm({ ...editForm, national_id: e.target.value })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  تاريخ انتهاء البطاقة
                </label>
                <input
                  type="date"
                  required
                  value={editForm.id_expiration_date}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      id_expiration_date: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-[#0D5C5B] text-white rounded-xl font-medium"
                >
                  حفظ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Shares Modal */}
      {adjustModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              تعديل أسهم المساهم يدويًا
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              المساهم: {selectedSh?.full_name}
            </p>
            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  عدد الأسهم الإجمالي الجديد
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newSharesInput}
                  onChange={(e) => setNewSharesInput(e.target.value)}
                  className="w-full px-4 py-3 border rounded-xl text-base"
                />
                <p className="text-xs text-gray-500 mt-1">
                  سيقوم النظام باحتساب الفارق وتسجيله تلقائياً في سجل الملكية
                  والمعاملات.
                </p>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-[#0D5C5B] text-white rounded-xl font-medium"
                >
                  تأكيد التعديل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// ADMIN SHAREHOLDER PURCHASE REQUESTS VIEW
// ----------------------------------------------------------------------
function AdminShareholderRequestsView() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await axios.get("/api/shareholder-purchases");
      setRequests(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("هل أنت متأكد من تأكيد الطلب؟")) return;
    try {
      await axios.post(`/api/shareholder-purchases/${id}/approve`);
      alert("تم التأكيد");
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.error || "فشل التأكيد");
    }
  };

  const handleReject = async (id) => {
    if (!confirm("هل أنت متأكد من رفض الطلب؟")) return;
    try {
      await axios.post(`/api/shareholder-purchases/${id}/reject`);
      alert("تم الرفض");
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.error || "فشل الرفض");
    }
  };

  if (loading) return <div>جاري التحميل...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-6">
        طلبات شراء الأسهم (المساهمون)
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-gray-50 border-b text-gray-600 font-semibold">
              <th className="p-3">المساهم</th>
              <th className="p-3">التاريخ</th>
              <th className="p-3">الأسهم</th>
              <th className="p-3">سعر السهم</th>
              <th className="p-3">الإجمالي</th>
              <th className="p-3">الحالة</th>
              <th className="p-3">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {requests.map((req) => (
              <tr key={req.id} className="hover:bg-gray-50/50">
                <td className="p-3 font-semibold">{req.shareholder_name}</td>
                <td className="p-3 text-gray-500">
                  {new Date(req.created_at).toLocaleDateString()}
                </td>
                <td className="p-3 font-bold text-[#0D5C5B]">
                  {Number(req.requested_shares).toLocaleString()}
                </td>
                <td className="p-3">
                  {Number(req.share_price).toLocaleString()} ج.م
                </td>
                <td className="p-3 font-semibold">
                  {Number(req.final_amount).toLocaleString()} ج.م
                </td>
                <td className="p-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      req.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700"
                        : req.status === "REJECTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {req.status === "APPROVED"
                      ? "مؤكد"
                      : req.status === "REJECTED"
                        ? "مرفوض"
                        : "قيد الانتظار"}
                  </span>
                </td>
                <td className="p-3">
                  {req.status === "PENDING" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(req.id)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 text-xs font-medium"
                      >
                        قبول
                      </button>
                      <button
                        onClick={() => handleReject(req.id)}
                        className="px-3 py-1.5 bg-red-600 text-white rounded-xl hover:bg-red-700 text-xs font-medium"
                      >
                        رفض
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// PAYMENT REQUESTS VIEW (Admin & Sales)
// ----------------------------------------------------------------------
function PaymentRequestsView() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await axios.get("/api/sales/payment-requests");
      setRequests(res.data);
    } catch (err) {
      console.error("Error fetching payment requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("هل أنت متأكد من تأكيد طلب الدفع واعتماد الأسهم؟")) return;
    try {
      await axios.post(`/api/sales/payment-requests/${id}/approve`);
      alert("تم تأكيد طلب الدفع بنجاح");
      fetchRequests();
      setDetailModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.error || "فشل تأكيد الطلب");
    }
  };

  const handleReject = async (id) => {
    if (!confirm("هل أنت متأكد من رفض طلب الدفع؟")) return;
    try {
      await axios.post(`/api/sales/payment-requests/${id}/reject`);
      alert("تم رفض طلب الدفع");
      fetchRequests();
      setDetailModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.error || "فشل رفض الطلب");
    }
  };

  const openImage = async (id) => {
    try {
      const res = await axios.get(`/api/sales/payment-requests/${id}/image`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      setImageUrl(url);
      setImageModalOpen(true);
    } catch (err) {
      alert("فشل عرض صورة البطاقة (للمسؤولين فقط)");
    }
  };

  if (loading) return <div className="text-center py-12">جاري التحميل...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-bold text-gray-900">
          طلبات الدفع والمشتريات
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b border-gray-200">
              <th className="p-4">اسم العميل</th>
              <th className="p-4">الهاتف</th>
              <th className="p-4">الأسهم المطلوبة</th>
              <th className="p-4">سعر السهم (وقت الطلب)</th>
              <th className="p-4">المبلغ النهائي</th>
              <th className="p-4">موظف المبيعات</th>
              <th className="p-4">الحالة</th>
              <th className="p-4 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {requests.map((req) => (
              <tr key={req.id} className="hover:bg-gray-50/50">
                <td className="p-4 font-semibold text-gray-900">
                  {req.customer_name}
                </td>
                <td className="p-4 text-gray-600">{req.phone}</td>
                <td className="p-4 font-bold text-[#0D5C5B]">
                  {Number(req.requested_shares).toLocaleString()}
                </td>
                <td className="p-4 text-gray-600">{req.share_price} ج.م</td>
                <td className="p-4 font-semibold text-gray-900">
                  {Number(req.final_amount).toLocaleString()} ج.م
                </td>
                <td className="p-4 text-gray-600">
                  {req.sales_username || "-"}
                </td>
                <td className="p-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      req.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700"
                        : req.status === "REJECTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {req.status === "APPROVED"
                      ? "مؤكد"
                      : req.status === "REJECTED"
                        ? "مرفوض"
                        : "قيد الانتظار"}
                  </span>
                </td>
                <td className="p-4 flex items-center justify-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedReq(req);
                      setDetailModalOpen(true);
                    }}
                    className="p-2 bg-[#E6F4F4] text-[#0D5C5B] rounded-xl hover:bg-[#0D5C5B] hover:text-white transition"
                    title="عرض التفاصيل"
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {detailModalOpen && selectedReq && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="text-xl font-bold text-gray-900">
                تفاصيل طلب الدفع #{selectedReq.id}
              </h3>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-2xl text-sm">
              <div>
                <span className="text-gray-500 block text-xs">اسم العميل:</span>{" "}
                <span className="font-semibold">
                  {selectedReq.customer_name}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">رقم الهاتف:</span>{" "}
                <span className="font-semibold">{selectedReq.phone}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  الرقم القومي:
                </span>{" "}
                <span className="font-semibold">{selectedReq.national_id}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  انتهاء البطاقة:
                </span>{" "}
                <span className="font-semibold">
                  {selectedReq.id_expiration_date?.split("T")[0]}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  الأسهم المطلوبة:
                </span>{" "}
                <span className="font-semibold text-[#0D5C5B]">
                  {Number(selectedReq.requested_shares).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  سعر السهم (وقت الطلب):
                </span>{" "}
                <span className="font-semibold">
                  {selectedReq.share_price} ج.م
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  المصاريف الادارية:
                </span>{" "}
                <span className="font-semibold">
                  {selectedReq.fee_percentage}%
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs">
                  المبلغ النهائي:
                </span>{" "}
                <span className="font-semibold text-emerald-600">
                  {Number(selectedReq.final_amount).toLocaleString()} ج.م
                </span>
              </div>
            </div>

            <div className="mb-6 flex gap-4">
              <button
                onClick={() => openImage(selectedReq.id)}
                className="px-5 py-3 bg-[#073B3A] text-white rounded-xl text-sm font-medium hover:bg-[#0D5C5B] flex items-center gap-2"
              >
                <Eye size={18} />
                <span>عرض صورة البطاقة (للمسؤول)</span>
              </button>
            </div>

            {selectedReq.status === "PENDING" && (
              <div className="flex flex-col sm:flex-row gap-3 justify-end border-t pt-4">
                <button
                  onClick={() => handleReject(selectedReq.id)}
                  className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium text-sm"
                >
                  رفض الطلب
                </button>
                <button
                  onClick={() => handleApprove(selectedReq.id)}
                  className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm"
                >
                  تأكيد الدفع واعتماد الأسهم
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Modal */}
      {imageModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-xl w-full p-4 text-center">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800">
                صورة بطاقة الرقم القومي
              </h3>
              <button
                onClick={() => setImageModalOpen(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>
            <img
              src={imageUrl}
              alt="ID Card"
              className="max-h-[70vh] mx-auto rounded-xl shadow-md border object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// TRANSACTIONS VIEW
// ----------------------------------------------------------------------
function TransactionsView() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">
        سجل المعاملات والملكية
      </h3>
      <p className="text-sm text-gray-500">
        جميع المعاملات المالية وتعديلات الأسهم مسجلة تاريخياً ويتم حفظ سعر
        الشراء التاريخي بدقة دون تأثر بتغير سعر السهم الحالي.
      </p>
    </div>
  );
}

// ----------------------------------------------------------------------
// ID EXPIRATION MONITORING VIEW
// ----------------------------------------------------------------------
function ExpirationsView() {
  const [expirations, setExpirations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    fetchExpirations();
  }, [debouncedSearchTerm]);

  const fetchExpirations = async () => {
    try {
      const res = await axios.get(
        `/api/expirations?search=${debouncedSearchTerm}`,
      );
      setExpirations(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-12">جاري التحميل...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 flex justify-between items-center gap-4 flex-wrap">
        <h3 className="text-lg font-bold text-gray-900">
          مراقبة صلاحية بطاقات الهوية (العتبة: 30 يوم)
        </h3>
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="بحث في الهويات..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-xl"
          />
          <Search
            className="absolute right-3 top-2.5 text-gray-400"
            size={18}
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b">
              <th className="p-4">اسم المساهم</th>
              <th className="p-4">رقم الهاتف</th>
              <th className="p-4">الرقم القومي</th>
              <th className="p-4">تاريخ الانتهاء</th>
              <th className="p-4">الأيام المتبقية</th>
              <th className="p-4">الحالة</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {expirations.map((sh) => (
              <tr key={sh.id} className="hover:bg-gray-50/50">
                <td className="p-4 font-semibold">{sh.full_name}</td>
                <td className="p-4 text-gray-600">{sh.phone}</td>
                <td className="p-4 text-gray-600">{sh.national_id}</td>
                <td className="p-4 text-gray-600">
                  {sh.id_expiration_date?.split("T")[0]}
                </td>
                <td className="p-4 font-bold">{sh.days_remaining} يوم</td>
                <td className="p-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      sh.id_status === "VALID"
                        ? "bg-emerald-100 text-emerald-700"
                        : sh.id_status === "EXPIRING SOON"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {sh.id_status === "VALID"
                      ? "سارية"
                      : sh.id_status === "EXPIRING SOON"
                        ? "توشك على الانتهاء"
                        : "منتهية الصلاحية"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// EXCEL REPORT CENTER VIEW
// ----------------------------------------------------------------------
function ReportsView() {
  const [filters, setFilters] = useState({
    search_name: "",
    id_status_filter: "ALL",
    min_shares: "",
    max_shares: "",
    transaction_status: "ALL",
  });
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post("/api/reports/generate-excel", filters, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Shareholders_Report.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("فشل توليد التقرير");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200">
      <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Download size={20} className="text-[#0D5C5B]" />
        <span>مركز تقارير الإكسل الاحترافي</span>
      </h3>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            بحث بالاسم أو الهاتف أو الرقم القومي
          </label>
          <input
            type="text"
            value={filters.search_name}
            onChange={(e) =>
              setFilters({ ...filters, search_name: e.target.value })
            }
            className="w-full px-4 py-3 border rounded-xl text-base"
            placeholder="بحث..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            حالة البطاقة
          </label>
          <select
            value={filters.id_status_filter}
            onChange={(e) =>
              setFilters({ ...filters, id_status_filter: e.target.value })
            }
            className="w-full px-4 py-3 border rounded-xl text-base bg-white"
          >
            <option value="ALL">الكل</option>
            <option value="VALID">سارية</option>
            <option value="EXPIRING SOON">توشك على الانتهاء</option>
            <option value="EXPIRED">منتهية</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              الحد الأدنى للأسهم
            </label>
            <input
              type="number"
              value={filters.min_shares}
              onChange={(e) =>
                setFilters({ ...filters, min_shares: e.target.value })
              }
              className="w-full px-4 py-3 border rounded-xl text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              الحد الأقصى للأسهم
            </label>
            <input
              type="number"
              value={filters.max_shares}
              onChange={(e) =>
                setFilters({ ...filters, max_shares: e.target.value })
              }
              className="w-full px-4 py-3 border rounded-xl text-base"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-[#0D5C5B] hover:bg-[#073B3A] active:scale-[0.99] text-white font-semibold rounded-xl shadow transition text-base"
        >
          {loading ? "جاري توليد التقرير..." : "تحميل تقرير الإكسل (.xlsx)"}
        </button>
      </form>
    </div>
  );
}

// ----------------------------------------------------------------------
// USERS MANAGEMENT VIEW (Admin)
// ----------------------------------------------------------------------
function UsersManagementView() {
  const [users, setUsers] = useState([]);
  const [shareholders, setShareholders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    username: "",
    password: "",
    role: "USER",
    shareholder_id: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    fetchData();
  }, [debouncedSearchTerm]);

  const fetchData = async () => {
    try {
      const [uRes, shRes] = await Promise.all([
        axios.get(`/api/users?search=${debouncedSearchTerm}`),
        axios.get("/api/shareholders"),
      ]);
      setUsers(uRes.data);
      setShareholders(shRes.data);
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء تحميل المستخدمين");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post("/api/users", form);
      setForm({ username: "", password: "", role: "USER", shareholder_id: "" });
      fetchData();
      alert("تم إنشاء الحساب بنجاح");
    } catch (err) {
      alert(err.response?.data?.error || "فشل إنشاء الحساب");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("هل أنت متأكد من حذف هذا الحساب؟")) return;
    try {
      await axios.delete(`/api/users/${id}`);
      fetchData();
    } catch (err) {
      alert("فشل الحذف");
    }
  };

  if (loading) return <div className="text-center py-12">جاري التحميل...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200 lg:col-span-1">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          إنشاء حساب جديد
        </h3>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">
              اسم المستخدم
            </label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="w-full px-4 py-3 border rounded-xl text-base"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">
              كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-3 border rounded-xl text-base pl-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 p-2"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">الدور</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-4 py-3 border rounded-xl text-base bg-white"
            >
              <option value="ADMIN">ADMIN (مسؤول)</option>
              <option value="SALES">SALES (مبيعات)</option>
              <option value="USER">USER (مساهم)</option>
            </select>
          </div>
          {form.role === "USER" && (
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                ربط بمساهم
              </label>
              <ShareholderSearchField
                onSelect={(id) => setForm({ ...form, shareholder_id: id })}
                initialValue={
                  form.shareholder_id
                    ? shareholders.find((s) => s.id === form.shareholder_id)
                    : null
                }
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 bg-[#0D5C5B] text-white font-semibold rounded-xl text-base"
          >
            إنشاء الحساب
          </button>
        </form>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200 lg:col-span-2 overflow-x-auto">
        <div className="flex justify-between items-center mb-4 gap-4 flex-wrap">
          <h3 className="text-lg font-bold text-gray-900">حسابات النظام</h3>
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="بحث عن مساهم مرتبط..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-xl"
            />
            <Search
              className="absolute right-3 top-2.5 text-gray-400"
              size={18}
            />
          </div>
        </div>
        <table className="w-full text-right text-sm border-collapse min-w-[500px]">
          <thead>
            <tr className="bg-gray-50 border-b text-gray-600">
              <th className="p-3">اسم المستخدم</th>
              <th className="p-3">الدور</th>
              <th className="p-3">المساهم المرتبط</th>
              <th className="p-3 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50/50">
                <td className="p-3 font-semibold">{u.username}</td>
                <td className="p-3">
                  <span className="px-3 py-1 bg-[#E6F4F4] text-[#0D5C5B] rounded-full text-xs font-semibold">
                    {u.role}
                  </span>
                </td>
                <td className="p-3 text-gray-600">
                  {u.shareholder_name ? (
                    <div className="flex items-center gap-2">
                      <span>{u.shareholder_name}</span>
                      <button
                        onClick={() => setActiveTab("shareholders")}
                        className="text-xs bg-[#0D5C5B] text-white px-2 py-1 rounded"
                      >
                        عرض المساهم
                      </button>
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="p-3 text-center">
                  <button
                    onClick={() => handleDelete(u.id)}
                    className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-xs font-medium"
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// SALES CALCULATOR & CREATE PAYMENT REQUEST VIEW
// ----------------------------------------------------------------------
function ShareCalculator({ shares, setShares, calcResult }) {
  return (
    <div className="max-w-xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200">
      <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Calculator size={20} className="text-[#0D5C5B]" />
        <span>حاسبة الأسهم الفورية</span>
      </h3>
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            عدد الأسهم المطلوبة
          </label>
          <input
            type="number"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            className="w-full px-4 py-3.5 border rounded-xl text-lg font-bold"
          />
        </div>
      </div>

      {calcResult && (
        <div className="bg-gray-50 p-6 rounded-2xl space-y-3 text-sm border">
          <div className="flex justify-between">
            <span className="text-gray-500">سعر السهم الحالي:</span>{" "}
            <span className="font-bold">{calcResult.share_price} ج.م</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">قيمة الاسهم</span>{" "}
            <span className="font-bold">
              {Number(calcResult.amount_before_fee).toLocaleString()} ج.م
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">
              المصاريف الادارية ({calcResult.fee_percentage}%):
            </span>{" "}
            <span className="font-bold">
              {Number(calcResult.fee_amount).toLocaleString()} ج.م
            </span>
          </div>
          <div className="flex justify-between border-t pt-3 text-base">
            <span className="text-gray-800 font-bold">المبلغ النهائي:</span>{" "}
            <span className="font-bold text-emerald-600">
              {Number(calcResult.final_amount).toLocaleString()} ج.م
            </span>
          </div>
          {calcResult.ownership_percentage !== undefined && (
            <div className="flex justify-between">
              <span className="text-gray-500">نسبة الملكية:</span>{" "}
              <span className="font-bold text-[#0D5C5B]">
                {Number(calcResult.ownership_percentage).toFixed(4)}%
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SalesCalculatorView() {
  const [shares, setShares] = useState(100);
  const [calcResult, setCalcResult] = useState(null);

  useEffect(() => {
    calculate();
  }, [shares]);

  const calculate = async () => {
    try {
      const res = await axios.get(`/api/sales/calculator?shares=${shares}`);
      setCalcResult(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <ShareCalculator
      shares={shares}
      setShares={setShares}
      calcResult={calcResult}
    />
  );
}

function SalesCreateRequestView() {
  const [shareholders, setShareholders] = useState([]);
  const [isExisting, setIsExisting] = useState(true);
  const [form, setForm] = useState({
    existing_shareholder_id: "",
    customer_name: "",
    phone: "",
    national_id: "",
    id_expiration_date: "",
    requested_shares: "",
    id_card_image: null,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchShareholders();
  }, []);

  const fetchShareholders = async () => {
    try {
      const res = await axios.get("/api/shareholders");
      setShareholders(res.data);
    } catch (err) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    const formData = new FormData();
    formData.append("requested_shares", form.requested_shares);
    if (form.id_card_image)
      formData.append("id_card_image", form.id_card_image);

    if (isExisting) {
      formData.append("existing_shareholder_id", form.existing_shareholder_id);
    } else {
      formData.append("customer_name", form.customer_name);
      formData.append("phone", form.phone);
      formData.append("national_id", form.national_id);
      formData.append("id_expiration_date", form.id_expiration_date);
    }

    try {
      await axios.post("/api/sales/payment-requests", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage("تم إنشاء طلب الدفع بنجاح وهو قيد الانتظار لموافقة المسؤول");
      setForm({
        existing_shareholder_id: "",
        customer_name: "",
        phone: "",
        national_id: "",
        id_expiration_date: "",
        requested_shares: "",
        id_card_image: null,
      });
    } catch (err) {
      setError(err.response?.data?.error || "حدث خطأ أثناء رفع الطلب");
    }
  };

  return (
    <div className="max-w-xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200">
      <h3 className="text-lg font-bold text-gray-900 mb-6">
        إنشاء طلب دفع جديد
      </h3>

      {message && (
        <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-6 mb-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={isExisting}
              onChange={() => setIsExisting(true)}
              className="w-4 h-4 text-[#0D5C5B]"
            />
            <span className="text-sm font-medium">مساهم حالي</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={!isExisting}
              onChange={() => setIsExisting(false)}
              className="w-4 h-4 text-[#0D5C5B]"
            />
            <span className="text-sm font-medium">عميل جديد</span>
          </label>
        </div>

        {isExisting ? (
          <div>
            <label className="block text-sm text-gray-700 mb-1">
              اختر المساهم
            </label>
            <select
              required
              value={form.existing_shareholder_id}
              onChange={(e) =>
                setForm({ ...form, existing_shareholder_id: e.target.value })
              }
              className="w-full px-4 py-3.5 border rounded-xl text-base bg-white"
            >
              <option value="">اختر المساهم...</option>
              {shareholders.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.full_name} - {sh.national_id}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                اسم العميل الكامل
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) =>
                  setForm({ ...form, customer_name: e.target.value })
                }
                className="w-full px-4 py-3.5 border rounded-xl text-base"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                رقم الهاتف
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-3.5 border rounded-xl text-base"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                الرقم القومي
              </label>
              <input
                type="text"
                required
                value={form.national_id}
                onChange={(e) =>
                  setForm({ ...form, national_id: e.target.value })
                }
                className="w-full px-4 py-3.5 border rounded-xl text-base"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                تاريخ انتهاء البطاقة
              </label>
              <input
                type="date"
                required
                value={form.id_expiration_date}
                onChange={(e) =>
                  setForm({ ...form, id_expiration_date: e.target.value })
                }
                className="w-full px-4 py-3.5 border rounded-xl text-base"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm text-gray-700 mb-1">
            عدد الأسهم المطلوبة
          </label>
          <input
            type="number"
            required
            min="1"
            value={form.requested_shares}
            onChange={(e) =>
              setForm({ ...form, requested_shares: e.target.value })
            }
            className="w-full px-4 py-3.5 border rounded-xl text-base"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-700 mb-1">
            صورة بطاقة الرقم القومي (مطلوبة)
          </label>
          <input
            type="file"
            required
            accept="image/*"
            onChange={(e) =>
              setForm({ ...form, id_card_image: e.target.files[0] })
            }
            className="w-full px-4 py-3 border rounded-xl text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-[#E6F4F4] file:text-[#0D5C5B] hover:file:bg-[#0D5C5B]/20"
          />
        </div>

        <button
          type="submit"
          className="w-full py-4 bg-[#0D5C5B] hover:bg-[#073B3A] active:scale-[0.99] text-white font-semibold rounded-xl shadow transition text-base"
        >
          إرسال طلب الدفع
        </button>
      </form>
    </div>
  );
}

// ----------------------------------------------------------------------
// USER DASHBOARD VIEW (FULLY REDESIGNED WITH OFFICIAL LOGO & FINTECH UI)
// ----------------------------------------------------------------------
function UserDashboardView({ shareholderId, username }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (shareholderId) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [shareholderId]);

  const fetchData = async () => {
    try {
      const res = await axios.get(`/api/shareholders/${shareholderId}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className="text-center py-12 text-gray-500 font-medium">
        جاري التحميل...
      </div>
    );
  if (!shareholderId)
    return (
      <div className="bg-yellow-50 p-6 rounded-2xl text-yellow-800 border border-yellow-200">
        حسابك غير مرتبط بملف مساهم بعد. يرجى التواصل مع المسؤول.
      </div>
    );
  if (!data)
    return (
      <div className="text-center py-12 text-red-500 font-medium">
        فشل جلب بيانات المساهم
      </div>
    );

  const { shareholder, company_settings, transactions } = data;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 w-full">
      {/* 1. User Header with Official Logo */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-slate-50 border border-gray-100 rounded-2xl p-2 flex items-center justify-center shadow-sm flex-shrink-0">
            <img
              src="/logo_pure.png"
              alt="Pure Clinic Logo"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                {shareholder.full_name}
              </h2>
              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
                مساهم معتمد
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              أهلاً بك في بوابة المساهمين الرسمية لشركة بيور كلينك
            </p>
          </div>
        </div>
        <div className="text-right sm:text-left bg-gray-50 px-4 py-2.5 rounded-2xl border border-gray-100 w-full sm:w-auto">
          <span className="text-[11px] text-gray-400 block">رقم الهاتف</span>
          <span className="text-sm font-semibold text-gray-800">
            {shareholder.phone}
          </span>
        </div>
      </div>

      {/* 2. Main Investment Section (Visual Focus at the Top) */}
      <div className="bg-[#0D5C5B] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#14B8A6]/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex items-center justify-between mb-3">
          <span className="text-xs sm:text-sm font-medium text-[#E6F4F4] uppercase tracking-wider">
            إجمالي قيمة مساهمتك
          </span>
          <div className="p-2.5 bg-white/10 rounded-2xl">
            <DollarSign size={24} className="text-[#14B8A6]" />
          </div>
        </div>
        <div className="relative z-10 text-3xl sm:text-5xl font-black tracking-tight mb-4">
          {Number(shareholder.current_total_value).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}{" "}
          <span className="text-lg sm:text-2xl font-semibold text-[#14B8A6]">
            جنيه
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
          <div>
            <span className="text-xs text-[#E6F4F4] block mb-1">
              الأسهم المملوكة
            </span>
            <span className="text-xl sm:text-2xl font-bold">
              {Number(shareholder.current_shares).toLocaleString()} سهم
            </span>
          </div>
          <div>
            <span className="text-xs text-[#E6F4F4] block mb-1">
              نسبة الملكية
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[#14B8A6]">
              {Number(shareholder.ownership_percentage) < 0.0001
                ? Number(shareholder.ownership_percentage).toFixed(6)
                : Number(shareholder.ownership_percentage) < 0.01
                  ? Number(shareholder.ownership_percentage).toFixed(4)
                  : Number(shareholder.ownership_percentage).toFixed(2)}
              %
            </span>
          </div>
        </div>
      </div>

      {/* 3. Secondary Information Blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Current Share Price */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase">
              سعر السهم الحالي
            </span>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
              {Number(company_settings.share_price).toLocaleString()}{" "}
              <span className="text-sm font-medium text-gray-500">جنيه</span>
            </div>
          </div>
          <div className="p-4 bg-[#E6F4F4] text-[#0D5C5B] rounded-2xl">
            <DollarSign size={22} />
          </div>
        </div>

        {/* Total Company Shares */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase">
              عدد أسهم الشركة الإجمالي
            </span>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
              {Number(company_settings.total_shares).toLocaleString()}{" "}
              <span className="text-sm font-medium text-gray-500">سهم</span>
            </div>
          </div>
          <div className="p-4 bg-slate-100 text-slate-700 rounded-2xl">
            <Building2 size={22} />
          </div>
        </div>
      </div>

      {/* 4. Ownership History (Desktop Table & Mobile Transaction Cards) */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
          <History size={20} className="text-[#0D5C5B]" />
          <span>سجل المعاملات والملكية</span>
        </h3>

        {transactions.length === 0 ? (
          <p className="text-center py-8 text-gray-400 text-sm">
            لا توجد معاملات مسجلة بعد.
          </p>
        ) : (
          <>
            {/* Mobile Transaction Cards */}
            <div className="block md:hidden space-y-4">
              {transactions.map((tx) => (
                <MobileTransactionCard key={tx.id} tx={tx} />
              ))}
            </div>

            {/* Desktop Modern Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b text-gray-600 font-semibold">
                    <th className="p-4">التاريخ</th>
                    <th className="p-4">نوع العملية</th>
                    <th className="p-4">عدد الأسهم</th>
                    <th className="p-4">سعر السهم</th>
                    <th className="p-4">قبل المصاريف الادارية</th>
                    <th className="p-4">نسبة المصاريف الادارية</th>
                    <th className="p-4">المصاريف الادارية</th>
                    <th className="p-4">المبلغ النهائي</th>
                    <th className="p-4">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-50/50">
                      <td className="p-4 text-gray-500 text-xs">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                      <td className="p-4 font-semibold">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${tx.transaction_type === "PURCHASE" ? "bg-[#E6F4F4] text-[#0D5C5B]" : "bg-amber-100 text-amber-700"}`}
                        >
                          {tx.transaction_type === "PURCHASE"
                            ? "شراء أسهم"
                            : "أسهم اضافية"}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-[#0D5C5B]">
                        +{Number(tx.shares_added).toLocaleString()}
                      </td>
                      <td className="p-4">{tx.purchase_price} ج.م</td>
                      <td className="p-4">
                        {Number(tx.amount_before_fee).toLocaleString()} ج.م
                      </td>
                      <td className="p-4">{tx.fee_percentage}%</td>
                      <td className="p-4">
                        {Number(tx.fee_amount).toLocaleString()} ج.م
                      </td>
                      <td className="p-4 font-semibold text-emerald-600">
                        {Number(tx.final_amount).toLocaleString()} ج.م
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold">
                          مكتملة
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Mobile Transaction Card Component with Expandable Details
function MobileTransactionCard({ tx }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 transition-all shadow-sm">
      <div className="flex justify-between items-start mb-3">
        <div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${tx.transaction_type === "PURCHASE" ? "bg-[#E6F4F4] text-[#0D5C5B]" : "bg-amber-100 text-amber-700"}`}
          >
            {tx.transaction_type === "PURCHASE" ? "شراء أسهم" : "أسهم اضافية"}
          </span>
          <p className="text-xs text-gray-400 mt-1">
            {new Date(tx.created_at).toLocaleString()}
          </p>
        </div>
        <div className="text-left">
          <span className="text-xs text-gray-500 block">الأسهم</span>
          <span className="text-base font-black text-[#0D5C5B]">
            +{Number(tx.shares_added).toLocaleString()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 py-2 border-t border-gray-200 text-xs">
        <div>
          <span className="text-gray-500">سعر السهم:</span>
          <p className="font-semibold text-gray-800">{tx.purchase_price} ج.م</p>
        </div>
        <div>
          <span className="text-gray-500">المبلغ النهائي:</span>
          <p className="font-bold text-emerald-600">
            {Number(tx.final_amount).toLocaleString()} ج.م
          </p>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-200 space-y-2 text-xs bg-white p-3 rounded-xl">
          <div className="flex justify-between">
            <span className="text-gray-500">قبل المصاريف الادارية:</span>{" "}
            <span className="font-medium">
              {Number(tx.amount_before_fee).toLocaleString()} ج.م
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">نسبه المصاريف الادارية</span>{" "}
            <span className="font-medium">{tx.fee_percentage}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">المصاريف الادارية:</span>{" "}
            <span className="font-medium">
              {Number(tx.fee_amount).toLocaleString()} ج.م
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">سعر السهم الحالي حينها:</span>{" "}
            <span className="font-medium">
              {tx.current_price_at_transaction} ج.م
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">الحالة:</span>{" "}
            <span className="font-semibold text-emerald-600">مكتملة</span>
          </div>
        </div>
      )}

      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full mt-3 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold transition"
      >
        {expanded ? "إخفاء التفاصيل" : "عرض التفاصيل الكاملة"}
      </button>
    </div>
  );
}

// ----------------------------------------------------------------------
// SHAREHOLDER PURCHASE DASHBOARD VIEW
// ----------------------------------------------------------------------
function ShareholderPurchaseDashboardView() {
  const [shares, setShares] = useState(1);
  const [calcResult, setCalcResult] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (shares > 0) {
      calculate();
    } else {
      setCalcResult(null);
    }
  }, [shares]);

  const calculate = async () => {
    try {
      const res = await axios.get(`/api/sales/calculator?shares=${shares}`);
      setCalcResult(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const reqRes = await axios.get("/api/shareholder-purchases");
      setRequests(reqRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async () => {
    if (!confirm("هل أنت متأكد من إرسال طلب الشراء؟")) return;
    try {
      await axios.post("/api/shareholder-purchases", {
        requested_shares: shares,
      });
      alert("تم إرسال الطلب بنجاح");
      setShares(1);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || "فشل إرسال الطلب");
    }
  };

  return (
    <div className="space-y-8 pb-12 w-full">
      <ShareCalculator
        shares={shares}
        setShares={setShares}
        calcResult={calcResult}
      />

      <div className="max-w-xl">
        <button
          onClick={handleSubmit}
          className="w-full py-4 bg-[#0D5C5B] hover:bg-[#073B3A] text-white font-semibold rounded-xl shadow transition text-base"
        >
          إرسال طلب شراء
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
          <History size={20} className="text-[#0D5C5B]" />
          <span>طلبات الشراء السابقة</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b text-gray-600 font-semibold">
                <th className="p-3">التاريخ</th>
                <th className="p-3">الأسهم</th>
                <th className="p-3">السعر</th>
                <th className="p-3">الإجمالي</th>
                <th className="p-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {requests.map((req) => (
                <tr key={req.id}>
                  <td className="p-3 text-gray-500">
                    {new Date(req.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-3 font-bold">
                    {Number(req.requested_shares).toLocaleString()}
                  </td>
                  <td className="p-3">
                    {Number(req.share_price).toLocaleString()} ج.م
                  </td>
                  <td className="p-3 font-semibold text-emerald-600">
                    {Number(req.final_amount).toLocaleString()} ج.م
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        req.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-700"
                          : req.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {req.status === "APPROVED"
                        ? "مؤكد"
                        : req.status === "REJECTED"
                          ? "مرفوض"
                          : "قيد الانتظار"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// CHANGE PASSWORD VIEW (Mobile Optimized)
// ----------------------------------------------------------------------
function ChangePasswordView() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      await axios.put("/api/auth/change-password", form);
      setMessage("تم تغيير كلمة المرور بنجاح");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setError(err.response?.data?.error || "فشل تغيير كلمة المرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-200 w-full">
      <h3 className="text-lg font-bold text-gray-900 mb-6">
        تغيير كلمة المرور
      </h3>
      {message && (
        <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            كلمة المرور الحالية
          </label>
          <div className="relative">
            <input
              type={showCurrent ? "text" : "password"}
              required
              value={form.currentPassword}
              onChange={(e) =>
                setForm({ ...form, currentPassword: e.target.value })
              }
              className="w-full px-4 py-3.5 border rounded-xl text-base outline-none focus:ring-2 focus:ring-[#0D5C5B] pl-12"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 p-2"
            >
              {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            كلمة المرور الجديدة
          </label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              required
              value={form.newPassword}
              onChange={(e) =>
                setForm({ ...form, newPassword: e.target.value })
              }
              className="w-full px-4 py-3.5 border rounded-xl text-base outline-none focus:ring-2 focus:ring-[#0D5C5B] pl-12"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 p-2"
            >
              {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-[#0D5C5B] hover:bg-[#073B3A] active:scale-[0.99] text-white font-semibold rounded-xl text-base shadow transition disabled:opacity-50"
        >
          {loading ? "جاري التحديث..." : "تحديث كلمة المرور"}
        </button>
      </form>
    </div>
  );
}
