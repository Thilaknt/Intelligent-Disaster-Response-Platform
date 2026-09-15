const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export interface WeatherTelemetry {
  latitude: number;
  longitude: number;
  location_name: string;
  temperature: number;
  temperature_unit: string;
  wind_speed: number;
  wind_speed_unit: string;
  precipitation: number;
  precipitation_unit: string;
  weather_code: number;
  weather_condition: string;
  is_day: number;
  humidity: number;
  risk_level: 'LOW' | 'ELEVATED' | 'HIGH';
  risk_advisory: string;
  source: string;
  timestamp: string;
}

export async function getCurrentWeather(lat: number = 13.2650, lon: number = 76.4760): Promise<WeatherTelemetry> {
  const res = await fetch(`${API_BASE}/weather/current?lat=${lat}&lon=${lon}`);
  if (!res.ok) {
    throw new Error('Failed to fetch live weather intelligence');
  }
  return res.json();
}
