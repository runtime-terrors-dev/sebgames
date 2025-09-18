'use client';

import { useState, useEffect } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

interface Slide {
  id: number;
  title: string;
  subtitle: string;
  buttonText: string;
  backgroundImage: string;
  discount?: string;
  isLimited?: boolean;
}

const slides: Slide[] = [
  {
    id: 1,
    title: "LAPAKGAMING IS NOW SEB GAMES",
    subtitle: "FLASH DEAL 10% OFF",
    buttonText: "Shop Now! Limited Quota",
    backgroundImage: "bg-gradient-to-r from-blue-900 via-purple-800 to-pink-600",
    discount: "10%",
    isLimited: true
  },
  {
    id: 2,
    title: "Mobile Legends",
    subtitle: "Double Diamond Event",
    buttonText: "Top Up Now",
    backgroundImage: "bg-gradient-to-r from-orange-500 via-red-500 to-pink-500",
    discount: "15%"
  },
  {
    id: 3,
    title: "Genshin Impact",
    subtitle: "Genesis Crystals Sale",
    buttonText: "Get Crystals",
    backgroundImage: "bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600",
    discount: "20%"
  }
];

export default function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setIsAutoPlaying(false);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setIsAutoPlaying(false);
  };

  return (
    <div className="relative w-full h-[180px] sm:h-[220px] md:h-[300px] lg:h-[350px] overflow-hidden rounded-xl">
      {/* Slides */}
      <div 
        className="flex transition-transform duration-500 ease-in-out h-full"
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
      >
        {slides.map((slide) => (
          <div
            key={slide.id}
            className={`w-full h-full flex-shrink-0 relative ${slide.backgroundImage}`}
          >
            {/* Content */}
            <div className="relative z-10 flex items-center justify-between h-full p-4 sm:p-6 md:p-8">
              <div className="flex-1 text-white">
                <div className="mb-2 sm:mb-4">
                  {slide.discount && (
                    <span className="inline-block bg-yellow-400 text-yellow-900 px-2 py-1 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold">
                      {slide.discount} OFF
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-bold mb-1 sm:mb-2 text-white">
                  {slide.title}
                </h2>
                <p className="text-sm sm:text-base md:text-lg mb-3 sm:mb-4 text-white">
                  {slide.subtitle}
                </p>
                <button className="bg-orange-500 text-white px-4 py-1.5 sm:px-6 sm:py-2 rounded-lg font-semibold hover:bg-orange-600 transition-colors text-sm sm:text-base">
                  {slide.buttonText}
                </button>
              </div>
              
              {/* Decorative Elements */}
              <div className="hidden sm:block flex-1 relative">
                <div className="absolute right-0 top-1/2 transform -translate-y-1/2">
                  {/* Coins */}
                  <div className="relative">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-yellow-400 rounded-full flex items-center justify-center text-yellow-900 font-bold text-lg sm:text-xl">
                      $
                    </div>
                    <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 w-8 h-8 sm:w-12 sm:h-12 bg-yellow-300 rounded-full flex items-center justify-center text-yellow-800 font-bold text-xs sm:text-sm">
                      $
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
        aria-label="Previous slide"
      >
        <FaChevronLeft />
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
        aria-label="Next slide"
      >
        <FaChevronRight />
      </button>

      {/* Dots Indicator - Hidden on mobile */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 hidden sm:flex">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-3 h-3 rounded-full transition-colors ${
              index === currentSlide ? 'bg-white' : 'bg-white/50'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
