import { useContext, useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import UserDashboardNavbar from "../../../components/client/userDashboard/userDashboardNavbar";
import { LanguageContext } from "../../../context/LanguageContext";
import axiosInstance from "../../../utils/axiosInstance";
import { useTranslation } from "../../../utils/translations";

export default function UserDashboardLayout() {
  const { language, setLanguage } = useContext(LanguageContext);
  const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProfile = async () => {
      try {
        const response = await axiosInstance.get("/api/user/profile", {
          signal: controller.signal,
        });
        const user = response.data.user;
        setProfile({
          id: user.id,
          name: user.fullname,
          email: user.email,
          phone: user.phone || "",
        });
        setProfileError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error fetching profile:", error);
          setProfileError("Could not load your profile.");
        }
      } finally {
        if (!controller.signal.aborted) setProfileLoading(false);
      }
    };

    fetchProfile();
    return () => controller.abort();
  }, []);

  return (
    <div className="relative mx-auto flex min-h-[calc(100vh-108px)] w-full max-w-none flex-col sm:flex-row md:min-h-[calc(100vh-120px)] lg:min-h-[calc(100vh-124px)]">
      {/* Sidebar Navigation */}
      <UserDashboardNavbar
        isExpanded={isExpanded}
        setIsExpanded={setIsExpanded}
      />

      {/* Mobile Overlay (সাইডবার খোলা থাকলে ব্যাকগ্রাউন্ডে ক্লিক করে বন্ধ করার জন্য) */}
      {isExpanded && (
        <div
          onClick={() => setIsExpanded(false)}
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 p-2 pb-20 sm:pb-2 md:p-3 lg:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-[#1D4568] px-3 py-2 text-xs text-white sm:px-4">
          <span className="hidden items-center gap-1.5 font-medium md:flex">
            {t("Free delivery over ৳2000")}
          </span>
          <nav aria-label="Support links" className="flex items-center gap-2">
            <Link to="/help" className="transition-colors hover:text-[#F2A4CB]">
              {t("Help")}
            </Link>
            <span className="text-white/50">|</span>
            <Link to="/support" className="transition-colors hover:text-[#F2A4CB]">
              {t("Support")}
            </Link>
            <span className="text-white/50">|</span>
            <Link to="/contact" className="transition-colors hover:text-[#F2A4CB]">
              {t("Contact")}
            </Link>
          </nav>
          <label className="flex items-center gap-1.5">
            <span className="sr-only">Language</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="cursor-pointer bg-transparent text-xs text-white outline-none"
            >
              <option value="EN" className="text-black">{t("English (EN)")}</option>
              <option value="BN" className="text-black">{t("বাংলা (BN)")}</option>
            </select>
          </label>
        </div>
        {/* Dashboard Pages Render Here */}
        <Outlet
          context={{
            profile,
            setProfile,
            profileLoading,
            profileError,
          }}
        />
      </main>
    </div>
  );
}