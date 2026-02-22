/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface City {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

export interface WeatherData {
  current: {
    temp: number;
    humidity: number;
    weatherCode: number;
    windSpeed: number;
    rain: number;
  };
  airQuality: {
    aqi: number;
    pm25: number;
    status: string;
  };
  daily: Array<{
    date: string;
    tempMax: number;
    tempMin: number;
    weatherCode: number;
  }>;
}

export async function searchCities(query: string): Promise<City[]> {
  if (!query || query.length < 2) return [];
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=5&language=en&format=json`
  );
  const data = await response.json();
  return data.results || [];
}

export async function getWeatherData(lat: number, lon: number): Promise<WeatherData> {
  const [weatherRes, airQualityRes] = await Promise.all([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
    ),
    fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`
    )
  ]);

  const weatherData = await weatherRes.json();
  const airQualityData = await airQualityRes.json();

  const aqi = airQualityData.current.us_aqi;
  let status = "Good";
  if (aqi > 300) status = "Hazardous";
  else if (aqi > 200) status = "Very Unhealthy";
  else if (aqi > 150) status = "Unhealthy";
  else if (aqi > 100) status = "Unhealthy for SG";
  else if (aqi > 50) status = "Moderate";

  return {
    current: {
      temp: weatherData.current.temperature_2m,
      humidity: weatherData.current.relative_humidity_2m,
      weatherCode: weatherData.current.weather_code,
      windSpeed: weatherData.current.wind_speed_10m,
      rain: weatherData.current.precipitation,
    },
    airQuality: {
      aqi: aqi,
      pm25: airQualityData.current.pm2_5,
      status: status,
    },
    daily: weatherData.daily.time.map((time: string, index: number) => ({
      date: time,
      tempMax: weatherData.daily.temperature_2m_max[index],
      tempMin: weatherData.daily.temperature_2m_min[index],
      weatherCode: weatherData.daily.weather_code[index],
    })),
  };
}

export function getWeatherInfo(code: number) {
  const weatherMap: Record<number, { label: string; icon: string; color: string }> = {
    0: { label: "Clear sky", icon: "Sun", color: "from-orange-400 to-yellow-400" },
    1: { label: "Mainly clear", icon: "Sun", color: "from-orange-300 to-yellow-300" },
    2: { label: "Partly cloudy", icon: "CloudSun", color: "from-blue-400 to-yellow-200" },
    3: { label: "Overcast", icon: "Cloud", color: "from-gray-400 to-gray-500" },
    45: { label: "Fog", icon: "CloudFog", color: "from-zinc-300 to-zinc-500" },
    48: { label: "Depositing rime fog", icon: "CloudFog", color: "from-zinc-400 to-zinc-600" },
    51: { label: "Light drizzle", icon: "CloudDrizzle", color: "from-blue-300 to-blue-500" },
    53: { label: "Moderate drizzle", icon: "CloudDrizzle", color: "from-blue-400 to-blue-600" },
    55: { label: "Dense drizzle", icon: "CloudDrizzle", color: "from-blue-500 to-blue-700" },
    61: { label: "Slight rain", icon: "CloudRain", color: "from-blue-400 to-indigo-500" },
    63: { label: "Moderate rain", icon: "CloudRain", color: "from-blue-500 to-indigo-600" },
    65: { label: "Heavy rain", icon: "CloudRain", color: "from-blue-600 to-indigo-700" },
    71: { label: "Slight snow", icon: "CloudSnow", color: "from-blue-100 to-blue-300" },
    73: { label: "Moderate snow", icon: "CloudSnow", color: "from-blue-200 to-blue-400" },
    75: { label: "Heavy snow", icon: "CloudSnow", color: "from-blue-300 to-blue-500" },
    77: { label: "Snow grains", icon: "CloudSnow", color: "from-blue-100 to-blue-200" },
    80: { label: "Slight rain showers", icon: "CloudRain", color: "from-blue-400 to-indigo-400" },
    81: { label: "Moderate rain showers", icon: "CloudRain", color: "from-blue-500 to-indigo-500" },
    82: { label: "Violent rain showers", icon: "CloudRain", color: "from-blue-600 to-indigo-600" },
    85: { label: "Slight snow showers", icon: "CloudSnow", color: "from-blue-200 to-indigo-200" },
    86: { label: "Heavy snow showers", icon: "CloudSnow", color: "from-blue-300 to-indigo-300" },
    95: { label: "Thunderstorm", icon: "CloudLightning", color: "from-purple-600 to-indigo-900" },
    96: { label: "Thunderstorm with slight hail", icon: "CloudLightning", color: "from-purple-700 to-indigo-950" },
    99: { label: "Thunderstorm with heavy hail", icon: "CloudLightning", color: "from-purple-800 to-black" },
  };

  return weatherMap[code] || { label: "Unknown", icon: "Cloud", color: "from-gray-400 to-gray-600" };
}
