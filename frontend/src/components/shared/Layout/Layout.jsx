import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();

  const isAuthPage = [
    "/login",
    "/register",
    "/verify-email",
    "/reset-password",
    "/forgot-password",
  ].includes(location.pathname);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <>
      {!isAuthPage && (
        <Header toggleSidebar={toggleSidebar} isMobile={isMobile} />
      )}

      <div className="row g-0">
        {!isAuthPage && (
          <Sidebar
            isOpen={sidebarOpen}
            isMobile={isMobile}
            onClose={closeSidebar}
          />
        )}

        <div
          className={`${
            isAuthPage ? "col-12" : "col-md-10"
          } responsive-container ${isMobile ? "mobile-content" : ""}`}
        >
          {children}
        </div>
      </div>
    </>
  );
};

export default Layout;
