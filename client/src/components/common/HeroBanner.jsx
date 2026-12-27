
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import banner2 from "../../assets/images/bImg2.png";
import banner3 from "../../assets/images/bImg3.png";
import banner4 from "../../assets/images/bImg4.png";
import banner5 from "../../assets/images/bImg5.png";

const BANNERS = [
  { image: banner2, link: "/products" },
  { image: banner3, link: "/products" },
  { image: banner4, link: "/products" },
  { image: banner5, link: "/products" },
];

const HeroBanner = () => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const total = BANNERS.length;

  const next = () => {
    setCurrent((prev) => (prev + 1) % total);
  };

  const prev = () => {
    setCurrent((prev) => (prev - 1 + total) % total);
  };

  // Auto Slide
  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % total);
    }, 4000);

    return () => clearInterval(timer);
  }, [paused, total]);

  // Touch Swipe
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;

    const diff =
      touchStartX.current - e.changedTouches[0].clientX;

    if (Math.abs(diff) > 50) {
      diff > 0 ? next() : prev();
    }

    touchStartX.current = null;
  };

  return (
    <section className="w-full px-2 mt-3">
      <div
        className="relative overflow-hidden rounded-2xl bg-gray-100 shadow-md"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Slides */}
        <div
          className="flex transition-transform duration-700 ease-in-out"
          style={{
            transform: `translateX(-${current * 100}%)`,
          }}
        >
          {BANNERS.map((banner, index) => (
            <Link
              key={banner.image}
              to={banner.link}
              tabIndex={index === current ? 0 : -1}
              aria-hidden={index !== current}
              className="relative flex h-[min(98vh,700px)] w-full shrink-0 items-center justify-center overflow-hidden bg-[#F8FAFC]"
            >
              {index === current && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 scale-110 bg-cover bg-center opacity-20 blur-2xl"
                  style={{ backgroundImage: `url("${banner.image}")` }}
                />
              )}
              <img
                src={banner.image}
                alt={`Banner ${index + 1}`}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="relative z-10 block h-full w-full object-contain"
              />
            </Link>
          ))}
        </div>

        {/* Previous Button */}
        <button
          type="button"
          onClick={prev}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2
          flex h-10 w-10 items-center justify-center rounded-full
          bg-white/90 text-2xl text-black shadow-lg
          transition hover:bg-black hover:text-white"
        >
          &#8249;
        </button>

        {/* Next Button */}
        <button
          type="button"
          onClick={next}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2
          flex h-10 w-10 items-center justify-center rounded-full
          bg-white/90 text-2xl text-black shadow-lg
          transition hover:bg-black hover:text-white"
        >
          &#8250;
        </button>

        {/* Dot Navigation */}
        <div className="absolute bottom-3 left-1/2
          flex -translate-x-1/2 gap-2 rounded-full
          bg-black/40 px-3 py-2"
        >
          {BANNERS.map((banner, index) => (
            <button
              key={banner.image}
              type="button"
              onClick={() => setCurrent(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === current ? "true" : undefined}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === current
                  ? "w-7 bg-white"
                  : "w-2 bg-white/50 hover:bg-white"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
