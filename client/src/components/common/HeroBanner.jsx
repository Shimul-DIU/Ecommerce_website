import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import { useTranslation } from "../../utils/translations";

const HeroBanner = () => {
  const { t } = useTranslation();
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState("");
  const touchStartX = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const loadBanners = async () => {
      try {
        const response = await axiosInstance.get("/api/banners", {
          signal: controller.signal,
        });
        if (!Array.isArray(response.data?.data)) {
          throw new Error("Banner list could not be loaded.");
        }
        setBanners(response.data.data);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          console.error("Failed to load hero banners:", loadError);
          setError(
            loadError.response?.data?.message ||
              loadError.message ||
              "Failed to load banners."
          );
        }
      }
    };

    loadBanners();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    setCurrentIndex(0);
  }, [banners.length]);

  useEffect(() => {
    if (isPaused || banners.length < 2) return undefined;

    const interval = setInterval(() => {
      setCurrentIndex((index) => (index + 1) % banners.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isPaused, banners.length]);

  const goToPrevious = () => {
    if (banners.length < 2) return;
    setCurrentIndex((index) =>
      index === 0 ? banners.length - 1 : index - 1
    );
  };

  const goToNext = () => {
    if (banners.length < 2) return;
    setCurrentIndex((index) => (index + 1) % banners.length);
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const difference = touchStartX.current - event.changedTouches[0].clientX;
    if (Math.abs(difference) > 50) {
      if (difference > 0) goToNext();
      else goToPrevious();
    }
    touchStartX.current = null;
  };

  if (banners.length === 0) {
    return error ? (
      <p role="alert" className="mx-auto mt-4 max-w-7xl px-4 text-sm text-red-600">
        {error}
      </p>
    ) : null;
  }

  return (
    <div
      className="mx-auto mt-2 w-full px-2"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative h-[300px] w-full overflow-hidden rounded-2xl bg-[#16241F] shadow-2xl sm:h-[380px] md:h-[440px] lg:h-[480px]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#16241F] via-[#1B2E27] to-[#0F1A16]" />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#B08946]/20 blur-3xl" />
        <div className="absolute -bottom-24 right-1/3 h-72 w-72 rounded-full bg-[#B08946]/10 blur-3xl" />

        {banners.map((banner, index) => {
          const isActive = index === currentIndex;
          const isExternal = /^https?:\/\//i.test(banner.ctaLink || "");
          const Cta = isExternal ? "a" : Link;
          const ctaProps = isExternal
            ? { href: banner.ctaLink, target: "_blank", rel: "noreferrer" }
            : { to: banner.ctaLink || "/" };

          return (
            <div
              key={banner._id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive
                  ? "z-10 pointer-events-auto opacity-100"
                  : "pointer-events-none z-0 opacity-0"
              }`}
            >
              <div className="relative grid h-full grid-cols-2 items-center gap-2 px-5 sm:gap-6 sm:px-12 md:px-16">
                <div className="flex flex-col justify-center text-left">
                  <h2 className="mb-2 line-clamp-3 text-lg font-extrabold leading-tight text-white sm:mb-3 sm:text-3xl md:text-4xl lg:text-5xl">
                    {t(banner.title)}
                  </h2>
                  {banner.description && (
                    <p className="mb-4 hidden max-w-md line-clamp-3 text-sm font-medium text-white/70 sm:block md:text-base">
                      {t(banner.description)}
                    </p>
                  )}
                  {banner.ctaText && (
                    <div>
                      <Cta
                        {...ctaProps}
                        className="inline-flex items-center justify-center rounded-full bg-[#B08946] px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-lg transition-all duration-300 hover:scale-105 hover:bg-[#c29a52] sm:px-8 sm:py-3.5 sm:text-sm"
                      >
                        {t(banner.ctaText)}
                      </Cta>
                    </div>
                  )}
                </div>

                <div className="relative flex h-full items-center justify-center py-6 sm:py-8">
                  <div className="relative aspect-square w-full max-w-[200px] sm:max-w-[300px] md:max-w-[380px]">
                    <div className="absolute inset-0 rotate-6 rounded-[2rem] border-2 border-[#B08946]/40" />
                    <div
                      className="relative h-full w-full overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl transition-transform duration-[6000ms] ease-out"
                      style={{ transform: isActive ? "scale(1.04)" : "scale(1)" }}
                    >
                      <img
                        src={banner.image}
                        alt={banner.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrevious}
              className="absolute left-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white shadow-md backdrop-blur-md transition-all hover:bg-[#B08946] sm:left-4 sm:h-11 sm:w-11"
              aria-label={t("Previous Slide")}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={goToNext}
              className="absolute right-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white shadow-md backdrop-blur-md transition-all hover:bg-[#B08946] sm:right-4 sm:h-11 sm:w-11"
              aria-label={t("Next Slide")}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <div className="absolute inset-x-0 bottom-3 z-20 flex items-center justify-center sm:bottom-5">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 backdrop-blur-md">
                {banners.map((banner, index) => (
                  <button
                    key={banner._id}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index === currentIndex
                        ? "w-7 bg-[#B08946]"
                        : "w-2 bg-white/50 hover:bg-white"
                    }`}
                    aria-label={`${t("Go to slide")} ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default HeroBanner;
