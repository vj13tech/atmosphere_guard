/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from "react";
import { 
  Search, 
  MapPin, 
  Sun, 
  Cloud, 
  CloudSun, 
  CloudRain, 
  CloudLightning, 
  CloudSnow, 
  CloudFog, 
  CloudDrizzle,
  Pin,
  PinOff,
  X,
  Loader2,
  Navigation,
  Palette,
  Shield,
  Info,
  Wind,
  Droplets,
  Thermometer,
  Activity
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { format, parseISO } from "date-fns";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { 
  searchCities, 
  getWeatherData, 
  getWeatherInfo, 
  type City, 
  type WeatherData 
} from "./services/weatherService";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ICON_MAP: Record<string, any> = {
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  CloudDrizzle,
};

interface Theme {
  id: string;
  name: string;
  colors: string;
}

const THEMES: Theme[] = [
  { id: "midnight", name: "Midnight Sky", colors: "from-slate-900 to-indigo-950" },
  { id: "ocean", name: "Ocean Breeze", colors: "from-cyan-500 to-blue-600" },
  { id: "sunrise", name: "Sunrise", colors: "from-rose-400 to-orange-400" },
  { id: "forest", name: "Forest Edge", colors: "from-emerald-500 to-teal-700" },
  { id: "atmosphere", name: "Atmosphere", colors: "from-teal-300 via-cyan-400 to-blue-500" },
];

interface RecentSearch {
  city: City;
  temp: number;
  aqi: number;
}

export default function App() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [pinnedCities, setPinnedCities] = useState<City[]>([]);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState("atmosphere");
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Load state from localStorage
  useEffect(() => {
    const savedCities = localStorage.getItem("pinnedCities");
    if (savedCities) {
      try { setPinnedCities(JSON.parse(savedCities)); } catch (e) { console.error(e); }
    }

    const savedRecent = localStorage.getItem("recentSearches");
    if (savedRecent) {
      try { setRecentSearches(JSON.parse(savedRecent)); } catch (e) { console.error(e); }
    }

    const savedTheme = localStorage.getItem("selectedTheme");
    if (savedTheme && THEMES.some(t => t.id === savedTheme)) {
      setSelectedThemeId(savedTheme);
    } else {
      setSelectedThemeId("atmosphere");
    }
  }, []);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem("pinnedCities", JSON.stringify(pinnedCities));
  }, [pinnedCities]);

  useEffect(() => {
    localStorage.setItem("recentSearches", JSON.stringify(recentSearches));
  }, [recentSearches]);

  useEffect(() => {
    localStorage.setItem("selectedTheme", selectedThemeId);
  }, [selectedThemeId]);

  // Fetch weather for selected city
  const fetchWeather = useCallback(async (city: City) => {
    setLoading(true);
    try {
      const data = await getWeatherData(city.latitude, city.longitude);
      setWeather(data);
      setSelectedCity(city);

      // Add to recent searches
      setRecentSearches(prev => {
        const filtered = prev.filter(s => s.city.id !== city.id);
        const newItem = { city, temp: Math.round(data.current.temp), aqi: data.airQuality.aqi };
        return [newItem, ...filtered].slice(0, 4);
      });
    } catch (e) {
      console.error("Failed to fetch weather", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (!selectedCity) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const city: City = {
              id: 0,
              name: "Current Location",
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              country: "",
            };
            fetchWeather(city);
          },
          () => {
            fetchWeather({
              id: 2643743,
              name: "London",
              latitude: 51.5085,
              longitude: -0.1257,
              country: "United Kingdom",
            });
          }
        );
      }
    }
  }, [selectedCity, fetchWeather]);

  // Handle search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length >= 2) {
        setIsSearching(true);
        const results = await searchCities(query);
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const togglePin = (city: City) => {
    setPinnedCities((prev) => {
      const isPinned = prev.some((c) => c.id === city.id);
      if (isPinned) return prev.filter((c) => c.id !== city.id);
      return [...prev, city];
    });
  };

  const isPinned = selectedCity && pinnedCities.some((c) => c.id === selectedCity.id);
  const weatherInfo = weather ? getWeatherInfo(weather.current.weatherCode) : null;
  const WeatherIcon = weatherInfo ? ICON_MAP[weatherInfo.icon] : Cloud;

  const currentTheme = THEMES.find(t => t.id === selectedThemeId) || THEMES[0];
  const backgroundGradient = `bg-gradient-to-br ${currentTheme.colors}`;

  const getSafetyTip = (aqi: number) => {
    if (aqi <= 50) return { text: "Air quality is good. Enjoy your outdoor activities!", icon: "😊" };
    if (aqi <= 100) return { text: "Air quality is moderate. Sensitive individuals should limit prolonged outdoor exertion.", icon: "😐" };
    if (aqi <= 150) return { text: "Air quality is unhealthy for sensitive groups. Wear a mask outdoors.", icon: "😷" };
    return { text: "Air quality is poor. Avoid outdoor activities and wear a mask.", icon: "🚫" };
  };

  return (
    <div className={cn(
      "min-h-screen transition-all duration-700 p-4 md:p-8 flex flex-col items-center font-sans",
      backgroundGradient
    )}>
      <div className="w-full max-w-5xl space-y-8">
        {/* Atmosphere Guard Header */}
        <header className="text-center space-y-4">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-1"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-slate-800 drop-shadow-sm">Atmosphere Guard</h1>
            <p className="text-slate-700 font-medium opacity-80">
              Real-time Weather & Safety {selectedCity ? `- ${selectedCity.name}` : ""}
            </p>
          </motion.div>

          <div className="flex items-center justify-center gap-3 max-w-2xl mx-auto">
            <div className="relative flex-1">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search city (e.g. Coimbatore)"
                  className="w-full pl-12 pr-24 py-4 bg-white/80 backdrop-blur-md border-none rounded-2xl shadow-xl focus:ring-2 focus:ring-cyan-400 outline-none transition-all text-slate-800 placeholder:text-slate-400"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button 
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-slate-800 text-white rounded-xl font-semibold hover:bg-slate-700 transition-colors"
                  onClick={() => query.length >= 2 && searchCities(query).then(res => res[0] && fetchWeather(res[0]))}
                >
                  Search
                </button>
                {isSearching && (
                  <Loader2 className="absolute right-24 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 animate-spin" />
                )}
              </div>

              <AnimatePresence>
                {searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-2 w-full bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden z-50 border border-white/20"
                  >
                    {searchResults.map((city) => (
                      <button
                        key={city.id}
                        onClick={() => { fetchWeather(city); setQuery(""); setSearchResults([]); }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-100 flex items-center justify-between group transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{city.name}</p>
                          <p className="text-sm text-slate-500">{city.admin1}, {city.country}</p>
                        </div>
                        <MapPin className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => setShowThemePicker(!showThemePicker)}
              className="p-4 bg-white/40 hover:bg-white/60 text-slate-800 rounded-2xl transition-all shadow-lg backdrop-blur-md border border-white/20"
            >
              <Palette className="w-6 h-6" />
            </button>
          </div>
        </header>

        {/* Theme Picker Popover */}
        <AnimatePresence>
          {showThemePicker && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm"
              onClick={() => setShowThemePicker(false)}
            >
              <motion.div 
                className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-xs space-y-4"
                onClick={e => e.stopPropagation()}
              >
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Palette className="w-5 h-5" /> Select Theme
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      onClick={() => { setSelectedThemeId(theme.id); setShowThemePicker(false); }}
                      className={cn(
                        "w-full px-4 py-3 text-left rounded-xl flex items-center gap-3 transition-all",
                        selectedThemeId === theme.id ? "bg-slate-100 ring-2 ring-cyan-400" : "hover:bg-slate-50"
                      )}
                    >
                      <div className={cn("w-6 h-6 rounded-full shadow-inner", `bg-gradient-to-br ${theme.colors}`)} />
                      <span className="font-medium text-slate-700">{theme.name}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Grid */}
        <main className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-full h-96 flex items-center justify-center">
              <Loader2 className="w-12 h-12 text-slate-800 animate-spin" />
            </div>
          ) : weather && selectedCity ? (
            <>
              {/* Temperature & Basic Info Card */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/60 backdrop-blur-xl rounded-[2rem] p-8 shadow-xl border border-white/40 relative group"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-slate-500 font-semibold uppercase text-xs tracking-widest">Temperature</p>
                    <div className="text-7xl font-bold text-slate-800 flex items-start">
                      {Math.round(weather.current.temp)}<span className="text-3xl mt-2">°C</span>
                    </div>
                  </div>
                  <Thermometer className="w-10 h-10 text-rose-400 opacity-50" />
                </div>

                <div className="mt-12 grid grid-cols-3 gap-4">
                  <div className="text-center space-y-1">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Rain</p>
                    <p className="text-lg font-bold text-slate-700">{weather.current.rain} mm</p>
                  </div>
                  <div className="text-center space-y-1 border-x border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Humidity</p>
                    <p className="text-lg font-bold text-slate-700">{weather.current.humidity}%</p>
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Wind</p>
                    <p className="text-lg font-bold text-slate-700">{weather.current.windSpeed} km/h</p>
                  </div>
                </div>
              </motion.div>

              {/* Air Quality Card */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/60 backdrop-blur-xl rounded-[2rem] p-8 shadow-xl border border-white/40 relative"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-slate-500 font-semibold uppercase text-xs tracking-widest">Air Quality</p>
                    <div className="text-7xl font-bold text-orange-400">
                      {weather.airQuality.aqi}
                    </div>
                  </div>
                  <Activity className="w-10 h-10 text-emerald-400 opacity-50" />
                </div>

                <div className="mt-12 grid grid-cols-2 gap-4">
                  <div className="text-center space-y-1 border-r border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">PM 2.5</p>
                    <p className="text-lg font-bold text-slate-700">{weather.airQuality.pm25}</p>
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Status</p>
                    <p className="text-lg font-bold text-slate-700 truncate px-2">{weather.airQuality.status}</p>
                  </div>
                </div>
              </motion.div>

              {/* Safety Tips Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="col-span-full bg-white/60 backdrop-blur-xl rounded-[2rem] p-8 shadow-xl border border-white/40 space-y-4"
              >
                <h3 className="text-slate-800 font-bold flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-500" /> Personalized Safety Tips
                </h3>
                <div className="flex items-center gap-4 bg-white/40 p-6 rounded-2xl border border-white/40">
                  <span className="text-4xl">{getSafetyTip(weather.airQuality.aqi).icon}</span>
                  <p className="text-slate-700 font-medium leading-relaxed">
                    {getSafetyTip(weather.airQuality.aqi).text}
                  </p>
                </div>
              </motion.div>

              {/* Recent Searches Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="col-span-full bg-white/60 backdrop-blur-xl rounded-[2rem] p-8 shadow-xl border border-white/40 space-y-4"
              >
                <h3 className="text-slate-800 font-bold flex items-center gap-2">
                  <Activity className="w-5 h-5 text-slate-400" /> Recent Searches
                </h3>
                <div className="flex flex-wrap gap-3">
                  {recentSearches.length > 0 ? recentSearches.map((item, idx) => (
                    <button
                      key={`${item.city.id}-${idx}`}
                      onClick={() => fetchWeather(item.city)}
                      className="px-4 py-2 bg-white/40 hover:bg-white/60 rounded-xl border border-white/40 flex items-center gap-2 transition-all shadow-sm group"
                    >
                      <MapPin className="w-3 h-3 text-slate-400 group-hover:text-cyan-500" />
                      <span className="text-sm font-semibold text-slate-700">{item.city.name}</span>
                      <span className="text-xs text-slate-400 font-bold">{item.temp}°C | AQI: {item.aqi}</span>
                    </button>
                  )) : (
                    <p className="text-slate-400 text-sm italic">No recent searches yet.</p>
                  )}
                </div>
              </motion.div>
            </>
          ) : (
            <div className="col-span-full h-96 flex flex-col items-center justify-center text-slate-500/60 space-y-4">
              <Cloud className="w-24 h-24 opacity-20" />
              <p className="text-xl font-medium">Search for a city to see Atmosphere Guard data</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
