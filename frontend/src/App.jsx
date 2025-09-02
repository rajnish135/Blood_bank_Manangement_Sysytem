import './App.css';
import {Routes, Route, useNavigate} from 'react-router-dom' 
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getCurrentUser } from './redux/features/auth/authActions';
import HomePage from './pages/HomePage';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import {Toaster} from 'react-hot-toast'
import ProtectedRoute from './components/routes/ProtectedRoute';
import PublicRoute from './components/routes/PublicRoute';
import Donar from './pages/Dashboard/Donar';
import Hospital from './pages/Dashboard/Hospital';
import Inventory from './pages/Dashboard/Inventory';
import OrganisationPage from './pages/Dashboard/OrganisationPage';
import Consumer from './pages/Dashboard/Consumer';
import Donation from './pages/Donation';
import Analytics from './pages/Dashboard/Analytics';
import DonarList from './pages/admin/DonarList';
import HospitalList from './pages/admin/HospitalList';
import OrgList from './pages/admin/OrgList';
import AdminHome from './pages/admin/AdminHome';

function App() {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const navigate = useNavigate();

  // Check authentication status on app initialization
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !user) {
      dispatch(getCurrentUser());
    }
  }, [dispatch, user]);

  // Handle role-based navigation after authentication
  useEffect(() => {
    if (user && user.role) {
      const currentPath = window.location.pathname;
      
      if (currentPath === '/') {
        // Only redirect if we're on the root path
        switch (user.role) {
          case "admin":
            navigate("/admin");
            break;
          case "donar":
            navigate("/donar");
            break;
          case "hospital":
            navigate("/hospital");
            break;
          case "organisation":
            navigate("/organisation");
            break;
          default:
            break;
        }
      }
    }
  }, [user, navigate]);

  return (
    <>
    <div><Toaster position="top-left" /></div>
      <Routes>

        <Route path="/" element={
            <ProtectedRoute>
              <HomePage/>
            </ProtectedRoute>
        } />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute roles={["organisation"]}>
              <Inventory />
            </ProtectedRoute>
          }
        />

          <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminHome />
            </ProtectedRoute>
          }
        />  


        <Route
          path="/donar-list"
          element={
            <ProtectedRoute>
              <DonarList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hospital-list"
          element={
            <ProtectedRoute>
              <HospitalList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org-list"
          element={
            <ProtectedRoute>
              <OrgList />
            </ProtectedRoute>
          }/>

         <Route
          path="/donar"
          element={
            <ProtectedRoute roles={["donar","organisation"]}>
              <Donar />
            </ProtectedRoute>
          }
        />

       <Route
  path="/hospital"
  element={
    <ProtectedRoute roles={["hospital","organisation"]}>
      <Hospital />
    </ProtectedRoute>
  }
/>

        <Route path="/analytics" element={
            <ProtectedRoute>
              <Analytics/>
            </ProtectedRoute>
        } />

        <Route path="/consumer" element={
            <ProtectedRoute>
              <Consumer/>
            </ProtectedRoute>
        } />

        <Route path="/donation" element={
            <ProtectedRoute>
              <Donation/>
            </ProtectedRoute>
        } />

           <Route
          path="/organisation"
          element={
            <ProtectedRoute>
              <OrganisationPage />
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={
          <PublicRoute>
            <Login/>
          </PublicRoute>
        } />

        <Route path="/register" element={
            <PublicRoute>
              <Register/>
            </PublicRoute>
        } />

      </Routes>
    </>
  );
}

export default App;