import DevBypass from "./pages/DevBypass.jsx";
import {Navigate, Outlet, Route, Routes, useLocation} from "react-router-dom";
import {AppProvider, useApp} from "./context/AppContext.jsx";
import Shell from "./components/Shell.jsx";

import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import FarmerDashboard from "./pages/FarmerDashboard.jsx";
import ProviderDashboard from "./pages/ProviderDashboard.jsx";
import BuyerDashboard from "./pages/BuyerDashboard.jsx";
import CarbonCreditsPage from "./pages/CarbonCreditsPage.jsx"; //farmer contain s after credits
import UserManagement from "./pages/UserManagement.jsx";
import CarbonCreditPage from "./pages/CarbonCreditPage.jsx"; //buyer no s credits

import {AnimatePresence} from "framer-motion";

function ProtectedRole({allow, redirect = "/login"}) {
    const {user} = useApp();
    if (!user) return <Navigate to={redirect} replace/>;
    if (Array.isArray(allow) ? !allow.includes(user.role) : user.role !== allow) {
        return <Navigate to={`/${user.role}-dashboard`} replace/>;
    }
    return <Outlet/>;
}

function Layout() {
    return (
        <Shell>
            <Outlet/>
        </Shell>
    );
}


export default function App() {
    const location = useLocation();
    return (
        <AppProvider>
            <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                    <Route element={<Layout/>}>
                        <Route path="/" element={<LandingPage/>}/>
                        <Route path="/login" element={<LoginPage/>}/>
                        <Route path="/register" element={<RegisterPage/>}/>

                        {/* Developer Bypass */}
                        <Route path="/dev-bypass" element={<DevBypass/>}/>

                        {/* User Management */}
                        <Route path="/user-management" element={<UserManagement/>}/>

                        {/* Dashboards & pages (role protected) */}
                        <Route element={<ProtectedRole allow="farmer"/>}>
                            <Route path="/farmer-dashboard" element={<FarmerDashboard/>}/>
                            <Route path="/carbon-credits" element={<CarbonCreditsPage/>}/>
                        </Route>

                        <Route element={<ProtectedRole allow="provider"/>}>
                            <Route path="/provider-dashboard" element={<ProviderDashboard/>}/>
                        </Route>

                        <Route element={<ProtectedRole allow="buyer"/>}>
                            <Route path="/buyer-dashboard" element={<BuyerDashboard/>}/>
                            <Route path="/carboncreditpage" element={<CarbonCreditPage/>}/>
                        </Route>

                        <Route
                            path="*"
                            element={
                                <div className="w-full min-h-screen grid place-items-center">
                                    <div>ไม่พบหน้านี้</div>
                                </div>
                            }
                        />
                    </Route>
                </Routes>
            </AnimatePresence>
        </AppProvider>
    );
}