import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { 
  WiDaySunny, WiRain, WiCloudy, WiThunderstorm,
  WiDayCloudy, WiFog, WiHumidity, WiStrongWind,
  WiSnow, WiNightClear, WiDust, WiBarometer
} from 'react-icons/wi';
import { FiRefreshCw, FiChevronDown, FiChevronUp, FiX } from 'react-icons/fi';
import { IoLocationSharp } from 'react-icons/io5';
import { BsThermometer, BsDroplet, BsSpeedometer2 } from 'react-icons/bs';

interface WeatherAPIResponse {
  location: {
    name: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
    localtime: string;
  };
  current: {
    temp_c: number;
    temp_f: number;
    condition: {
      text: string;
      icon: string;
      code: number;
    };
    humidity: number;
    wind_kph: number;
    wind_dir: string;
    feelslike_c: number;
    feelslike_f: number;
    uv: number;
    pressure_mb: number;
    precip_mm: number;
    vis_km: number;
    gust_kph: number;
    air_quality?: {
      'us-epa-index'?: number;
      pm2_5?: number;
      pm10?: number;
      o3?: number;
    };
    last_updated: string;
  };
  forecast?: {
    forecastday: Array<{
      day: {
        maxtemp_c: number;
        maxtemp_f: number;
        mintemp_c: number;
        mintemp_f: number;
        avgtemp_c: number;
        avgtemp_f: number;
        maxwind_kph: number;
        totalprecip_mm: number;
        totalsnow_cm: number;
        avgvis_km: number;
        avghumidity: number;
        daily_will_it_rain: number;
        daily_chance_of_rain: number;
        daily_will_it_snow: number;
        daily_chance_of_snow: number;
        condition: {
          text: string;
          icon: string;
          code: number;
        };
        uv: number;
        air_quality?: {
          'us-epa-index'?: number;
        };
      };
    }>;
  };
}

interface WeatherData {
  temp: number;
  tempF: number;
  condition: string;
  conditionCode: number;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  localTime: string;
  humidity: number;
  wind: number;
  windDir: string;
  gust: number;
  feelsLike: number;
  feelsLikeF: number;
  uvIndex: number;
  pressure: number;
  precipitation: number;
  visibility: number;
  airQuality?: number;
  pm2_5?: number;
  pm10?: number;
  ozone?: number;
  icon: string;
  lastUpdated: string;
  forecast?: {
    high: number;
    highF: number;
    low: number;
    lowF: number;
    chanceOfRain: number;
    condition: string;
    icon: string;
  };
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

const WEATHER_CODES = {
  SUNNY: [1000],
  PARTLY_CLOUDY: [1003],
  CLOUDY: [1006, 1009],
  FOG: [1030, 1135, 1147],
  RAIN: [
    1063, 1069, 1072, 1150, 1153, 1168, 1171, 
    1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201,
    1240, 1243, 1246
  ],
  SNOW: [
    1066, 1114, 1117, 1204, 1207, 1210, 1213,
    1216, 1219, 1222, 1225, 1237, 1249, 1252,
    1255, 1258, 1261, 1264
  ],
  THUNDERSTORM: [1087, 1273, 1276, 1279, 1282],
  DUST: [1110, 1111, 1112, 1113, 1114, 1115, 1116, 1117]
};

const WeatherWidget = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState<'c' | 'f'>('c');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [locationAccess, setLocationAccess] = useState<boolean | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

   // check screen size
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth <= 768); // 768px is a common breakpoint for mobile
    };
    
    // Initial check
    checkIfMobile();
    
    // Add event listener for window resize
    window.addEventListener('resize', checkIfMobile);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const fetchWeather = useCallback(async (query: string, includeForecast = false) => {
    try {
      const response = await axios.get<WeatherAPIResponse>(
        `https://api.weatherapi.com/v1/${includeForecast ? 'forecast' : 'current'}.json?key=${
          import.meta.env.VITE_WEATHERAPI_KEY || '776b3deadbc943b7bc5183957250607'
        }&q=${query}&aqi=yes${includeForecast ? '&days=1' : ''}`
      );

      const data = response.data;
      const weatherData: WeatherData = {
        temp: data.current.temp_c,
        tempF: data.current.temp_f,
        condition: data.current.condition.text,
        conditionCode: data.current.condition.code,
        city: data.location.name,
        region: data.location.region,
        country: data.location.country,
        latitude: data.location.lat,
        longitude: data.location.lon,
        localTime: data.location.localtime,
        humidity: data.current.humidity,
        wind: data.current.wind_kph,
        windDir: data.current.wind_dir,
        gust: data.current.gust_kph || 0,
        feelsLike: data.current.feelslike_c,
        feelsLikeF: data.current.feelslike_f,
        uvIndex: data.current.uv,
        pressure: data.current.pressure_mb,
        precipitation: data.current.precip_mm,
        visibility: data.current.vis_km,
        airQuality: data.current.air_quality?.['us-epa-index'],
        pm2_5: data.current.air_quality?.pm2_5,
        pm10: data.current.air_quality?.pm10,
        ozone: data.current.air_quality?.o3,
        icon: data.current.condition.icon,
        lastUpdated: data.current.last_updated || new Date().toISOString()
      };

      if (includeForecast && data.forecast?.forecastday?.[0]) {
        const forecast = data.forecast.forecastday[0].day;
        weatherData.forecast = {
          high: forecast.maxtemp_c,
          highF: forecast.maxtemp_f,
          low: forecast.mintemp_c,
          lowF: forecast.mintemp_f,
          chanceOfRain: forecast.daily_chance_of_rain,
          condition: forecast.condition.text,
          icon: forecast.condition.icon
        };
      }

      setWeather(weatherData);
      setError('');
      setLastRefresh(new Date());
      return weatherData;
    } catch (err) {
      console.error(`Weather fetch failed for ${query}:`, err);
      throw err;
    }
  }, []);

  const refreshWeather = useCallback(async (includeForecast = false) => {
    setLoading(true);
    try {
      if (weather) {
        const updatedWeather = await fetchWeather(`${weather.city},${weather.country}`, includeForecast);
        if (includeForecast) {
          setForecastLoading(false);
        }
        return updatedWeather;
      } else {
        await tryCitiesSequentially();
      }
    } catch {
      setError('Failed to refresh weather data');
    } finally {
      setLoading(false);
    }
  }, [weather]);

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

  const loadForecast = useCallback(async () => {
    if (!weather) return;
    
    setForecastLoading(true);
    try {
      await refreshWeather(true);
    } catch {
      setError('Failed to load forecast data');
    }
  }, [weather, refreshWeather]);

  const getLocation = useCallback(async () => {
    try {
      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        
        setLocationAccess(true);
        return position;
      }
      throw new Error('Geolocation not supported');
    } catch (err) {
      setLocationAccess(false);
      throw err;
    }
  }, []);

  useEffect(() => {
    const initWeather = async () => {
      try {
        const position = await getLocation();
        await fetchWeather(
          `${position.coords.latitude},${position.coords.longitude}`
        );
      } catch {
        await tryCitiesSequentially();
      } finally {
        setLoading(false);
      }
    };

    initWeather();

    // Set up refresh interval (every 30 minutes)
    const interval = setInterval(() => refreshWeather(), 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchWeather, tryCitiesSequentially, refreshWeather, getLocation]);

  const getWeatherIcon = useCallback(() => {
    if (!weather) return <WiDaySunny size={24} className="text-yellow-500" />;
    
    const isDay = !weather.icon.includes('n');
    const conditionCode = weather.conditionCode;

    if (WEATHER_CODES.SUNNY.includes(conditionCode)) {
      return isDay ? <WiDaySunny size={24} className="text-yellow-500" /> : <WiNightClear size={24} className="text-blue-300" />;
    }
    if (WEATHER_CODES.PARTLY_CLOUDY.includes(conditionCode)) {
      return isDay ? <WiDayCloudy size={24} className="text-gray-400" /> : <WiCloudy size={24} className="text-gray-300" />;
    }
    if (WEATHER_CODES.CLOUDY.includes(conditionCode)) {
      return <WiCloudy size={24} className="text-gray-400" />;
    }
    if (WEATHER_CODES.RAIN.includes(conditionCode)) {
      return <WiRain size={24} className="text-blue-400" />;
    }
    if (WEATHER_CODES.THUNDERSTORM.includes(conditionCode)) {
      return <WiThunderstorm size={24} className="text-purple-500" />;
    }
    if (WEATHER_CODES.SNOW.includes(conditionCode)) {
      return <WiSnow size={24} className="text-blue-200" />;
    }
    if (WEATHER_CODES.FOG.includes(conditionCode)) {
      return <WiFog size={24} className="text-gray-300" />;
    }
    if (WEATHER_CODES.DUST.includes(conditionCode)) {
      return <WiDust size={24} className="text-yellow-300" />;
    }
    return <WiDayCloudy size={24} className="text-gray-400" />;
  }, [weather]);

  const toggleUnit = useCallback(() => {
    setUnit(prev => prev === 'c' ? 'f' : 'c');
  }, []);

  const formatTimeSinceUpdate = useCallback(() => {
    if (!lastRefresh) return '';
    const seconds = Math.floor((new Date().getTime() - lastRefresh.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds} seconds ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    return `${Math.floor(seconds / 3600)} hours ago`;
  }, [lastRefresh]);

  const airQualityColor = useMemo(() => {
    if (!weather?.airQuality) return '#cccccc';
    return getAirQualityColor(weather.airQuality);
  }, [weather?.airQuality]);

  const toggleDetails = useCallback(() => {
    if (!showDetails && weather && !weather.forecast) {
      loadForecast();
    }
    setShowDetails(prev => !prev);
  }, [showDetails, weather, loadForecast]);

  if (loading) return (
    <div className="flex items-center gap-2 text-sm text-gray-600 animate-pulse">
      <WiDaySunny size={20} className="animate-spin text-yellow-500" />
      Loading weather...
    </div>
  );

 return (
    <div className="relative">
      <div 
        className={`flex items-center gap-3 bg-white/90 rounded-full px-3 py-1 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer ${
          isMobile && showDetails ? 'rounded-b-none' : ''
        }`}
        onClick={toggleDetails}
      >
        {weather ? (
          <>
            <div className="text-yellow-500">
              {getWeatherIcon()}
            </div>
            <div className="text-sm min-w-[80px]">
              <div className="font-medium flex items-center gap-1">
                <span 
                  onClick={(e) => { e.stopPropagation(); toggleUnit(); }} 
                  className="cursor-pointer hover:text-blue-600 transition-colors"
                >
                  {unit === 'c' ? Math.round(weather.temp) : Math.round(weather.tempF)}°{unit.toUpperCase()}
                </span>
                <WiHumidity size={16} className="text-blue-500" />
                <span className="text-xs">{weather.humidity}%</span>
              </div>
              <div className="flex justify-between text-xs text-gray-600">
                <span>{weather.city.split(',')[0]}</span>
                <span className="flex items-center">
                  <WiStrongWind size={14} className="mr-0.5" />
                  {Math.round(weather.wind)}km/h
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
            <div className="text-gray-400">
              {showDetails ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
            </div>
          </>
        ) : (
          <span className="text-red-500 text-xs">{error}</span>
        )}
      </div>

      {showDetails && weather && (
        <div className={`
          ${isMobile ? 
            'fixed inset-0 bg-white z-50 p-4 mt-0 overflow-y-auto' : 
            'absolute z-10 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 p-4 right-0'
          }
        `}>
          {isMobile && (
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Weather Details</h2>
              <button 
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700 p-2 -mr-2"
                aria-label="Close details"
              >
                <FiX size={24} />
              </button>
            </div>
          )}
          
          <div className={isMobile ? '' : 'flex justify-between items-start mb-2'}>
            <div className={isMobile ? 'mb-4' : ''}>
              <h3 className={`${isMobile ? 'text-lg' : 'font-bold text-lg'} flex items-center`}>
                <IoLocationSharp className="mr-1 text-red-500" />
                {weather.city}, {weather.region}
              </h3>
              <p className="text-gray-600 text-sm">{weather.condition}</p>
              <p className="text-xs text-gray-500">
                Local time: {new Date(weather.localTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            {!isMobile && (
              <button 
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700 p-1 -mt-2 -mr-2"
                aria-label="Close details"
              >
                <FiX size={18} />
              </button>
            )}
          </div>
          
          <div className={`my-3 flex justify-between items-center ${isMobile ? 'py-4' : ''}`}>
            <div className={isMobile ? 'text-6xl' : 'text-5xl'}>
              {getWeatherIcon()}
            </div>
            <div className="text-right">
              <div className={isMobile ? 'text-5xl font-bold' : 'text-3xl font-bold'}>
                {unit === 'c' ? Math.round(weather.temp) : Math.round(weather.tempF)}°{unit.toUpperCase()}
              </div>
              <div className="text-sm text-gray-600">
                Feels like {unit === 'c' ? Math.round(weather.feelsLike) : Math.round(weather.feelsLikeF)}°
              </div>
            </div>
          </div>

          {forecastLoading ? (
            <div className="text-center py-2 text-sm text-gray-500">
              Loading forecast...
            </div>
          ) : weather.forecast && (
            <div className="bg-gray-50 rounded-lg p-2 mb-3">
              <div className="flex justify-between text-sm">
                <span>High: {unit === 'c' ? Math.round(weather.forecast.high) : Math.round(weather.forecast.highF)}°</span>
                <span>Low: {unit === 'c' ? Math.round(weather.forecast.low) : Math.round(weather.forecast.lowF)}°</span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-gray-600">
                  {weather.forecast.condition}
                </span>
                {weather.forecast.chanceOfRain > 0 && (
                  <span className="flex items-center text-xs text-blue-500">
                    <WiRain size={16} className="mr-1" />
                    {weather.forecast.chanceOfRain}%
                  </span>
                )}
              </div>
            </div>
          )}

          <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-2 gap-3'} text-sm`}>
            <div className="flex items-center">
              <BsThermometer className="text-red-400 mr-2" size={isMobile ? 24 : 16} />
              <div>
                <div className="text-gray-500 text-xs">Feels Like</div>
                <div>{unit === 'c' ? Math.round(weather.feelsLike) : Math.round(weather.feelsLikeF)}°</div>
              </div>
            </div>
            <div className="flex items-center">
              <WiHumidity size={isMobile ? 24 : 20} className="text-blue-500 mr-2" />
              <div>
                <div className="text-gray-500 text-xs">Humidity</div>
                <div>{weather.humidity}%</div>
              </div>
            </div>
            <div className="flex items-center">
              <WiStrongWind size={isMobile ? 24 : 20} className="text-gray-500 mr-2" />
              <div>
                <div className="text-gray-500 text-xs">Wind</div>
                <div>{Math.round(weather.wind)} km/h {weather.windDir}</div>
                {weather.gust > 0 && (
                  <div className="text-xs text-gray-500">Gusts: {Math.round(weather.gust)} km/h</div>
                )}
              </div>
            </div>
            <div className="flex items-center">
              <WiBarometer size={isMobile ? 24 : 20} className="text-purple-500 mr-2" />
              <div>
                <div className="text-gray-500 text-xs">Pressure</div>
                <div>{weather.pressure} mb</div>
              </div>
            </div>
            <div className="flex items-center">
              <BsDroplet className="text-blue-300 mr-2" size={isMobile ? 24 : 16} />
              <div>
                <div className="text-gray-500 text-xs">Precipitation</div>
                <div>{weather.precipitation} mm</div>
              </div>
            </div>
            <div className="flex items-center">
              <BsSpeedometer2 className="text-gray-400 mr-2" size={isMobile ? 24 : 16} />
              <div>
                <div className="text-gray-500 text-xs">Visibility</div>
                <div>{weather.visibility} km</div>
              </div>
            </div>
            <div className="flex items-center">
              <WiDaySunny size={isMobile ? 24 : 20} className="text-orange-500 mr-2" />
              <div>
                <div className="text-gray-500 text-xs">UV Index</div>
                <div>{weather.uvIndex} {getUvIndexLevel(weather.uvIndex)}</div>
              </div>
            </div>
            {weather.airQuality && (
              <div className={`flex items-center ${isMobile ? '' : 'col-span-2'}`}>
                <div className="w-4 h-4 rounded-full mr-2 flex-shrink-0" style={{
                  backgroundColor: airQualityColor
                }}></div>
                <div>
                  <div className="text-gray-500 text-xs">Air Quality</div>
                  <div>
                    {AIR_QUALITY_LABELS[weather.airQuality - 1] || 'Unknown'}
                    {weather.pm2_5 && (
                      <span className="text-xs text-gray-500 ml-2">PM2.5: {weather.pm2_5.toFixed(1)}</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className={`mt-3 text-xs text-gray-500 flex justify-between items-center ${isMobile ? 'mt-6' : ''}`}>
            <div>
              {locationAccess === false && (
                <span className="text-yellow-600">Using approximate location</span>
              )}
            </div>
            <div>
              Last updated: {formatTimeSinceUpdate()}
            </div>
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

// Helper function for UV index level
const getUvIndexLevel = (index: number) => {
  if (index <= 2) return '(Low)';
  if (index <= 5) return '(Moderate)';
  if (index <= 7) return '(High)';
  if (index <= 10) return '(Very High)';
  return '(Extreme)';
};

export default WeatherWidget;