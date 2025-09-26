import Header from "components/Header";
import Hero from "components/Hero";
import Sidebar from "components/Sidebar";
import AdditionalSections from "components/AdditionalSections";
import ManagedHomepageSections from "components/ManagedHomepageSections";
import Footer from "components/Footer";
import StickyUserInfo from "components/StickyUserInfo";
import { MobileMenuProvider } from "components/MobileMenuContext";
import { CustomerAuthProvider } from "components/CustomerAuthContext";

export default function Page() {
  return (
    <CustomerAuthProvider>
      <MobileMenuProvider>
        <div className="min-h-screen bg-white">
          <Header />
          <div className="flex">
            {/* Desktop Sidebar */}
            <div className="hidden lg:block w-20 bg-white border-r border-gray-200 sticky top-0 h-screen">
              <Sidebar />
            </div>
            
            {/* Main Content */}
            <div className="flex-1 w-full pb-20 lg:pb-0">
              <main>
                <Hero />
                <ManagedHomepageSections />
                <AdditionalSections />
              </main>
              <Footer />
            </div>
          </div>
          
          {/* Sticky User Info for Mobile */}
          <StickyUserInfo />
        </div>
      </MobileMenuProvider>
    </CustomerAuthProvider>
  );
}
