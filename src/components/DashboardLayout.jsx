import { useApp } from "../context/AppContext.jsx";
import RatingModal from "./RatingModal.jsx";
import CreditPopup from "./CreditPopup.jsx";
import ProfileModal from "./ProfileModal.jsx";

export default function DashboardLayout({ title, children }){
    const { ui } = useApp();
    return (
        <section className="w-full min-h-screen bg-white px-4 py-6 max-w-6xl mx-auto">
            <h1 className="text-2xl font-semibold mb-4">{title}</h1>
            {children}
            {ui.profileModal && <ProfileModal/>}
            {ui.ratingModal && <RatingModal/>}
            {ui.creditPopup && <CreditPopup/>}
        </section>
    );
}