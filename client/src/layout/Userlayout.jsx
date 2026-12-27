import { Outlet, useLocation } from "react-router-dom";
import ScrollToTop from "../components/common/ScrollToTop";
import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";
import Footer from "../components/client/footer/Footer";
import { useState } from "react";

const Userlayout = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();
  const isUserDashboard = pathname.startsWith("/userDashboard");

  const handleMenuOpen = () => {
    setIsOpen(true);
  };

  const handleMenuClose = () => {
    setIsOpen(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip">
      <ScrollToTop />

      <Sidebar
        isOpen={isOpen}
        onClose={handleMenuClose}
      />

      <Navbar
        onMenuClick={handleMenuOpen}
        alwaysExpanded={isUserDashboard}
      />

      {/* Main Content */}
      <main
        className={`w-full min-w-0 overflow-x-clip ${
          isUserDashboard
            ? "pt-[132px] pb-20 md:pt-[144px] md:pb-0 lg:pt-[148px]"
            : "pt-24 pb-20 md:pt-32 md:pb-0"
        }`}
      >
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Userlayout;