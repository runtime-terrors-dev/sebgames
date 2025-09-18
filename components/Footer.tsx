import { FaFacebook, FaInstagram, FaWhatsapp, FaEnvelope } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
          {/* Company Info */}
          <div className="lg:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                <div className="w-4 h-4 bg-white rounded-sm"></div>
              </div>
              <span className="text-2xl font-bold">SEB GAMES</span>
            </div>
            <p className="text-gray-400 mb-4 text-sm">
              The most affordable top-up platform with 1M+ money-back guarantee
            </p>
            <p className="text-gray-400 text-sm">
              123 Business Street<br />
              Metro Manila, Philippines 1000
            </p>
          </div>

          {/* Region & Language */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Region & Language</h4>
            <select className="bg-gray-800 text-white px-3 py-2 rounded border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500">
              <option value="ph">Philippines</option>
              <option value="sg">Singapore</option>
              <option value="my">Malaysia</option>
              <option value="th">Thailand</option>
            </select>
          </div>

          {/* Secure Payment */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Secure Payment</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-800 p-2 rounded text-center text-xs">GCash</div>
              <div className="bg-gray-800 p-2 rounded text-center text-xs">GrabPay</div>
              <div className="bg-gray-800 p-2 rounded text-center text-xs">ShopeePay</div>
              <div className="bg-gray-800 p-2 rounded text-center text-xs">PayMaya</div>
            </div>
          </div>

          {/* Contact Us */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact Us</h4>
            <div className="space-y-2">
              <a href="mailto:support@sebgames.com" className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors">
                <FaEnvelope className="w-4 h-4" />
                <span className="text-sm">support@sebgames.com</span>
              </a>
              <a href="https://wa.me/1234567890" className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors">
                <FaWhatsapp className="w-4 h-4" />
                <span className="text-sm">WhatsApp Chat</span>
              </a>
            </div>
          </div>

          {/* Reseller */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Reseller</h4>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors text-sm">
                Login Reseller
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors text-sm">
                Become Reseller
              </a>
            </div>
          </div>

          {/* Information */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Information</h4>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors text-sm">
                Terms & Conditions
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors text-sm">
                Privacy Policy
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors text-sm">
                Blog
              </a>
            </div>
          </div>
        </div>

        {/* Follow Us */}
        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <h4 className="text-lg font-semibold mb-2">Follow Us</h4>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <FaFacebook className="w-6 h-6" />
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <FaInstagram className="w-6 h-6" />
                </a>
              </div>
            </div>
            <div className="text-gray-400 text-sm text-center md:text-right">
              <p>&copy; 2024 SEB GAMES. All rights reserved.</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
