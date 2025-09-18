import { FaGamepad, FaNewspaper, FaChevronRight } from 'react-icons/fa';

export default function AdditionalSections() {
  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-8 sm:py-12">
        {/* Didn't find what you're looking for? */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-4 sm:p-6 md:p-8 mb-8 sm:mb-12">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex-1 mb-4 sm:mb-6 md:mb-0">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">
                Didn't find what you're looking for?
              </h2>
              <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">
                Share us games or products you wish are available on SEB GAMES.
              </p>
              <button className="bg-purple-600 text-white px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center space-x-2 text-sm sm:text-base">
                <span>Suggest games or product</span>
                <FaChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
              </button>
            </div>
            <div className="flex-shrink-0">
              <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-200 rounded-lg flex items-center justify-center">
                <FaGamepad className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400" />
              </div>
            </div>
          </div>
        </div>

        {/* News & Updates */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <FaNewspaper className="w-6 h-6 text-blue-500" />
              <h2 className="text-2xl font-bold text-gray-900">News & Updates</h2>
            </div>
            <button className="text-purple-600 hover:text-purple-700 font-semibold flex items-center space-x-1">
              <span>See more</span>
              <FaChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: "Roblox: All Active Legend of Speed Codes (September 2023) - Joytify Blog...",
                image: "/api/placeholder/300/200",
                category: "Gaming"
              },
              {
                title: "Garena Free Fire Max Redeem Codes Today",
                image: "/api/placeholder/300/200",
                category: "Gaming"
              },
              {
                title: "MLBB Continental Championships Season 6 Guide",
                image: "/api/placeholder/300/200",
                category: "Esports"
              }
            ].map((article, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                <div className="h-48 bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-500">Article Image</span>
                </div>
                <div className="p-4">
                  <span className="text-xs text-purple-600 font-semibold uppercase tracking-wide">
                    {article.category}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 mt-2 line-clamp-2">
                    {article.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Descriptive Text Section */}
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
            Top Up Online Games and Buy the Most Affordable Vouchers at SEB GAMES
          </h2>
          <p className="text-gray-600 mb-8 max-w-4xl mx-auto leading-relaxed">
            SEB GAMES is your one-stop destination for all gaming top-ups and digital vouchers. 
            We offer the most competitive prices, instant delivery, and 24/7 customer support. 
            Whether you're looking to top up your favorite mobile games, buy gift cards, or 
            purchase digital entertainment vouchers, we've got you covered with secure payment 
            methods and guaranteed satisfaction.
          </p>
          <button className="bg-purple-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors">
            Read more
          </button>
        </div>
      </div>
    </div>
  );
}
