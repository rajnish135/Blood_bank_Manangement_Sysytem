import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import "../../../styles/Layout.css";

const Sidebar = ({ isOpen, isMobile, onClose }) => {
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  const handleLinkClick = () => {
    if (isMobile && onClose) onClose();
  };

  return (
    <>
      {/* Overlay - only on mobile */}
      {isMobile && isOpen && (
        <div className="overlay show" onClick={onClose}></div>
      )}

      <div
        className={`sidebar ${isMobile ? "mobile-sidebar" : ""} ${
          isOpen ? "open" : ""
        }`}
      >
        <div className="menu">
          {/* Organisation */}
          {user?.role === "organisation" && (
            <>
              <MenuItem
                to="/inventory"
                icon="fa-solid fa-cubes"
                active={location.pathname === "/inventory"}
                onClick={handleLinkClick}
              >
                Inventory
              </MenuItem>
              <MenuItem
                to="/donors-list"
                icon="fa-solid fa-hand-holding-medical"
                active={location.pathname === "/donors-list"}
                onClick={handleLinkClick}
              >
                Donors
              </MenuItem>
              <MenuItem
                to="/hospital"
                icon="fa-solid fa-truck-medical"
                active={location.pathname === "/hospital"}
                onClick={handleLinkClick}
              >
                Hospitals
              </MenuItem>
              <MenuItem
                to="/camps"
                icon="fa-solid fa-calendar-check"
                active={location.pathname === "/camps"}
                onClick={handleLinkClick}
              >
                Blood Camps
              </MenuItem>
              <MenuItem
                to="/emergency"
                icon="fa-solid fa-exclamation-triangle"
                active={location.pathname === "/emergency"}
                onClick={handleLinkClick}
              >
                Emergency Requests
              </MenuItem>
              <MenuItem
                to="/organisation-dashboard"
                icon="fa-solid fa-hand-holding-heart"
                active={location.pathname === "/organisation-dashboard"}
                onClick={handleLinkClick}
              >
                Donation Requests
              </MenuItem>
            </>
          )}

          {/* Admin */}
          {user?.role === "admin" && (
            <>
              <MenuItem
                to="/donor-list"
                icon="fa-solid fa-hand-holding-medical"
                active={location.pathname === "/donor-list"}
                onClick={handleLinkClick}
              >
                Donor List
              </MenuItem>
              <MenuItem
                to="/hospital-list"
                icon="fa-solid fa-truck-medical"
                active={location.pathname === "/hospital-list"}
                onClick={handleLinkClick}
              >
                Hospital List
              </MenuItem>
              <MenuItem
                to="/org-list"
                icon="fa-solid fa-hospital"
                active={location.pathname === "/org-list"}
                onClick={handleLinkClick}
              >
                Organisation List
              </MenuItem>
              <MenuItem
                to="/camp-approval"
                icon="fa-solid fa-calendar-check"
                active={location.pathname === "/camp-approval"}
                onClick={handleLinkClick}
              >
                Camp Approval
              </MenuItem>
              <MenuItem
                to="/emergency-management"
                icon="fa-solid fa-exclamation-triangle"
                active={location.pathname === "/emergency-management"}
                onClick={handleLinkClick}
              >
                Emergency Management
              </MenuItem>
              <MenuItem
                to="/camps-history"
                icon="fa-solid fa-history"
                active={location.pathname === "/camps-history"}
                onClick={handleLinkClick}
              >
                Camps History
              </MenuItem>
            </>
          )}

          {/* Donor & Hospital */}
          {(user?.role === "donor" || user?.role === "hospital") && (
            <MenuItem
              to="/organisations"
              icon="fa-solid fa-building-ngo"
              active={location.pathname === "/organisations"}
              onClick={handleLinkClick}
            >
              Organisations
            </MenuItem>
          )}

          {/* Donor-specific */}
          {user?.role === "donor" && (
            <MenuItem
              to="/donation"
              icon="fa-solid fa-book-medical"
              active={location.pathname === "/donation"}
              onClick={handleLinkClick}
            >
              Donations Log
            </MenuItem>
          )}
        </div>
      </div>
    </>
  );
};

const MenuItem = ({ to, icon, active, onClick, children }) => (
  <div className={`menu-item ${active ? "active" : ""}`}>
    <i className={icon}></i>
    <Link to={to} onClick={onClick}>
      {children}
    </Link>
  </div>
  
);

export default Sidebar;
