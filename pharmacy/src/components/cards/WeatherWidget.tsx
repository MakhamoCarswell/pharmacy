import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  WiDaySunny, WiRain, WiCloudy, WiThunderstorm,
  WiDayCloudy, WiFog, WiHumidity, WiStrongWind,
  WiSnow, WiNightClear, WiDust
} from 'react-icons/wi';
import { FiRefreshCw } from 'react-icons/fi';

// Type definitions for WeatherAPI.com response
interface WeatherAPIResponse {
  location: {
    name: string;
    region: string;
    country: string;
  };
  current: {
    temp_c: number;
    temp_f: number;
    condition: {
      text: string;
      icon: string;
    };
    humidity: number;
    wind_kph: number;
    wind_dir: string;
    feelslike_c: number;
    uv: number;
    air_quality?: {
      'us-epa-index'?: number;
    };
  };
}

interface WeatherData {
  temp: number;
  tempF: number;
  condition: string;
  city: string;
  region: string;
  country: string;
  humidity: number;
  wind: number;
  windDir: string;
  feelsLike: number;
  uvIndex: number;
  airQuality?: number;
  icon: string;
  lastUpdated: string;
}

const SA_CITIES = [
  'Johannesburg', 
  'Pretoria',
  'Cape Town',
  'Durban',
  'Bloemfontein',
  'Polokwane',
  'Tzaneen',
  'Nelspruit',
  'Port Elizabeth',
  'East London'
] as const;

const AIR_QUALITY_LABELS = [
  'Good',
  'Moderate',
  'Unhealthy for sensitive groups',
  'Unhealthy',
  'Very Unhealthy',
  'Hazardous'
];

const WeatherWidget = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState<'c' | 'f'>('c');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const fetchWeather = useCallback(async (query: string) => {
    try {
      const response = await axios.get<WeatherAPIResponse>(
        `https://api.weatherapi.com/v1/current.json?key=${
          import.meta.env.VITE_WEATHERAPI_KEY || '776b3deadbc943b7bc5183957250607'
        }&q=${query}&aqi=yes`
      );

      const data = response.data;
      setWeather({
        temp: data.current.temp_c,
        tempF: data.current.temp_f,
        condition: data.current.condition.text,
        city: data.location.name,
        region: data.location.region,
        country: data.location.country,
        humidity: data.current.humidity,
        wind: data.current.wind_kph,
        windDir: data.current.wind_dir,
        feelsLike: data.current.feelslike_c,
        uvIndex: data.current.uv,
        airQuality: data.current.air_quality?.['us-epa-index'],
        icon: data.current.condition.icon,
        lastUpdated: new Date().toISOString()
      });
      setError('');
      setLastRefresh(new Date());
    } catch (err) {
      console.error(`Weather fetch failed for ${query}:`, err);
      throw err;
    }
  }, []);

  const refreshWeather = useCallback(async () => {
    setLoading(true);
    try {
      if (weather) {
        await fetchWeather(`${weather.city},${weather.country}`);
      } else {
        await tryCitiesSequentially();
      }
    } catch {
      setError('Failed to refresh weather data');
    } finally {
      setLoading(false);
    }
  }, [weather, fetchWeather]);

  const tryCitiesSequentially = useCallback(async () => {
    for (const city of SA_CITIES) {
      try {
        await fetchWeather(`${city},South Africa`);
        return; // Exit on success
      } catch {
        continue; // Try next city
      }
    }
    setError('Weather unavailable for South African cities');
  }, [fetchWeather]);

  useEffect(() => {
    const getWeather = async () => {
      try {
        if (navigator.geolocation) {
          await new Promise<void>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              async (position) => {
                try {
                  await fetchWeather(
                    `${position.coords.latitude},${position.coords.longitude}`
                  );
                  resolve();
                } catch {
                  reject();
                }
              },
              () => reject() // Geolocation denied
            );
          });
        } else {
          throw new Error('Geolocation not supported');
        }
      } catch {
        await tryCitiesSequentially();
      } finally {
        setLoading(false);
      }
    };

    getWeather();

    // Set up refresh interval (every 30 minutes)
    const interval = setInterval(refreshWeather, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchWeather, tryCitiesSequentially, refreshWeather]);

  const getWeatherIcon = () => {
    if (!weather) return <WiDaySunny size={24} className="text-yellow-500" />;
    
    const condition = weather.condition.toLowerCase();
    const isDay = !weather.icon.includes('n');

    if (condition.includes('sunny') || condition.includes('clear')) {
      return isDay ? <WiDaySunny size={24} className="text-yellow-500" /> : <WiNightClear size={24} className="text-blue-300" />;
    }
    if (condition.includes('rain') || condition.includes('drizzle')) {
      return <WiRain size={24} className="text-blue-400" />;
    }
    if (condition.includes('thunder') || condition.includes('storm')) {
      return <WiThunderstorm size={24} className="text-purple-500" />;
    }
    if (condition.includes('snow') || condition.includes('sleet') || condition.includes('ice')) {
      return <WiSnow size={24} className="text-blue-200" />;
    }
    if (condition.includes('cloud')) {
      return isDay ? <WiDayCloudy size={24} className="text-gray-400" /> : <WiCloudy size={24} className="text-gray-300" />;
    }
    if (condition.includes('fog') || condition.includes('mist')) {
      return <WiFog size={24} className="text-gray-300" />;
    }
    if (condition.includes('sand') || condition.includes('dust')) {
      return <WiDust size={24} className="text-yellow-300" />;
    }
    return <WiDayCloudy size={24} className="text-gray-400" />;
  };

  const toggleUnit = () => {
    setUnit(unit === 'c' ? 'f' : 'c');
  };

  const formatTimeSinceUpdate = () => {
    if (!lastRefresh) return '';
    const seconds = Math.floor((new Date().getTime() - lastRefresh.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds} seconds ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    return `${Math.floor(seconds / 3600)} hours ago`;
  };

  if (loading) return (
    <div className="flex items-center gap-2 text-sm text-gray-600 animate-pulse">
      <WiDaySunny size={20} className="animate-spin text-yellow-500" />
      Loading weather...
    </div>
  );

  return (
    <div className="relative">
      <div 
        className="flex items-center gap-3 bg-white/90 rounded-full px-3 py-1 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => setShowDetails(!showDetails)}
      >
        {weather ? (
          <>
            <div className="text-yellow-500">
              {getWeatherIcon()}
              {/* Alternative URL icon implementation: */}
              {/* <img src={`https:${weather.icon}`} alt="Weather icon" className="w-6 h-6" /> */}
            </div>
            <div className="text-sm min-w-[80px]">
              <div className="font-medium flex items-center gap-1">
                <span 
                  onClick={(e) => { e.stopPropagation(); toggleUnit(); }} 
                  className="cursor-pointer hover:text-blue-600 transition-colors"
                >
                  {unit === 'c' ? weather.temp : weather.tempF}°{unit.toUpperCase()}
                </span>
                <WiHumidity size={16} className="text-blue-500" />
                <span className="text-xs">{weather.humidity}%</span>
              </div>
              <div className="flex justify-between text-xs text-gray-600">
                <span>{weather.city.split(',')[0]}</span>
                <span className="flex items-center">
                  <WiStrongWind size={14} className="mr-0.5" />
                  {weather.wind}km/h
                </span>
              </div>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); refreshWeather(); }}
              className={`text-gray-500 hover:text-gray-700 transition-colors ${loading ? 'animate-spin' : ''}`}
              disabled={loading}
              aria-label="Refresh weather"
            >
              <FiRefreshCw size={14} />
            </button>
          </>
        ) : (
          <span className="text-red-500 text-xs">{error}</span>
        )}
      </div>

      {showDetails && weather && (
        <div className="absolute z-10 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 p-3">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-bold text-lg">
                {weather.city}, {weather.region}
              </h3>
              <p className="text-gray-600 text-sm">{weather.condition}</p>
            </div>
            <button 
              onClick={() => setShowDetails(false)}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Close details"
            >
              ×
            </button>
          </div>
          
          <div className="my-3 flex justify-center">
            <div className="text-4xl">
              {getWeatherIcon()}
              {/* Alternative URL icon for details view: */}
              {/* <img src={`https:${weather.icon}`} alt="Weather icon" className="w-16 h-16" /> */}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center">
              <WiHumidity size={20} className="text-blue-500 mr-1" />
              Humidity: {weather.humidity}%
            </div>
            <div className="flex items-center">
              <WiStrongWind size={20} className="text-gray-500 mr-1" />
              Wind: {weather.wind} km/h {weather.windDir}
            </div>
            <div className="flex items-center">
              <WiDaySunny size={20} className="text-yellow-500 mr-1" />
              Feels like: {unit === 'c' ? weather.feelsLike : Math.round(weather.feelsLike * 9/5 + 32)}°{unit.toUpperCase()}
            </div>
            <div className="flex items-center">
              <WiDaySunny size={20} className="text-orange-500 mr-1" />
              UV Index: {weather.uvIndex}
            </div>
            {weather.airQuality && (
              <div className="col-span-2 flex items-center">
                <div className="w-4 h-4 rounded-full mr-2" style={{
                  backgroundColor: getAirQualityColor(weather.airQuality)
                }}></div>
                Air Quality: {AIR_QUALITY_LABELS[weather.airQuality - 1] || 'Unknown'}
              </div>
            )}
          </div>

          <div className="mt-3 text-xs text-gray-500 text-right">
            Last updated: {formatTimeSinceUpdate()}
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function for air quality color
const getAirQualityColor = (index?: number) => {
  if (!index) return '#cccccc';
  const colors = [
    '#00e400', // Good - Green
    '#ffff00', // Moderate - Yellow
    '#ff7e00', // Unhealthy for sensitive - Orange
    '#ff0000', // Unhealthy - Red
    '#8f3f97', // Very Unhealthy - Purple
    '#7e0023'  // Hazardous - Maroon
  ];
  return colors[index - 1] || '#cccccc';
};

export default WeatherWidget;