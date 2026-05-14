import React, { useState, useEffect, useRef } from 'react'; 
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

const API_KEY = 'ffb43d8e4380490e8f3180358252705';

const getWeatherEmoji = (condition) => {
  switch (condition) {
    case 'Sunny': return '☀️';
    case 'Clear': return '🌞';
    case 'Partly cloudy': return '⛅';
    case 'Cloudy':
    case 'Overcast': return '☁️';
    case 'Rain':
    case 'Patchy rain possible': return '🌧️';
    case 'Thunderstorm': return '⛈️';
    case 'Snow':
    case 'Patchy snow possible': return '❄️';
    case 'Mist':
    case 'Fog':
    case 'Haze': return '🌫️';
    default: return '🌡️';
  }
};

const showWeatherPopup = (condition) => {
  let message = '';
  switch (condition) {
    case 'Sunny':
    case 'Clear':
      message = "It's sunny! Don't forget your sunglasses 😎";
      break;
    case 'Cloudy':
    case 'Overcast':
    case 'Partly cloudy':
      message = "It's cloudy! Might not need sunscreen today.";
      break;
    case 'Rain':
    case 'Patchy rain possible':
      message = "It's rainy! Please carry an umbrella ☔";
      break;
    case 'Thunderstorm':
      message = "Thunderstorm alert! Stay indoors and safe ⛈️";
      break;
    case 'Snow':
    case 'Patchy snow possible':
      message = "It's snowing! Bundle up warmly ❄️";
      break;
    case 'Mist':
    case 'Haze':
    case 'Fog':
      message = "It's foggy! Drive carefully 🌫️";
      break;
    default:
      message = "Stay updated on today's weather!";
  }
  Alert.alert("Weather Tip", message);
};

export default function App() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const inputRef = useRef(null);

  const fetchSuggestions = async (query) => {
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const res = await fetch(`https://api.weatherapi.com/v1/search.json?key=${API_KEY}&q=${query}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSuggestions(data);
        setShowSuggestions(true);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error(error);
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const fetchWeather = async (locationQuery) => {
    if (!locationQuery) return;
    setLoading(true);
    setShowSuggestions(false);
    try {
      const res = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${locationQuery}&days=7&aqi=yes&alerts=no`);
      const data = await res.json();
      if (data && data.location) {
        setWeather(data);
        setTimeout(() => showWeatherPopup(data.current.condition.text), 2000);
      } else {
        setWeather(null);
        Alert.alert("City not found", "Try another city name.");
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to fetch weather data.");
    } finally {
      setLoading(false);
    }
  };

  const onChangeCity = (text) => {
    setCity(text);
    fetchSuggestions(text);
  };

  const onSelectSuggestion = (name) => {
    setCity(name);
    setShowSuggestions(false);
    fetchWeather(name);
    Keyboard.dismiss();
  };

  const fetchWeatherByCity = () => {
    if (!city.trim()) {
      Alert.alert("Input required", "Please enter a city name.");
      return;
    }
    fetchWeather(city.trim());
    Keyboard.dismiss();
  };

  const fetchWeatherByLocation = async () => {
    setLoading(true);
    setShowSuggestions(false);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Allow location access to use this feature.');
        setLoading(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      fetchWeather(`${latitude},${longitude}`);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to get your location.");
      setLoading(false);
    }
  };

  const renderSuggestionItem = ({ item }) => (
    <TouchableOpacity style={styles.suggestionItem} onPress={() => onSelectSuggestion(item.name)}>
      <Text style={styles.suggestionText}>
        {item.name}, {item.region ? item.region + ', ' : ''}{item.country}
      </Text>
    </TouchableOpacity>
  );

  const forecastData = weather?.forecast?.forecastday || [];

  return (
    <LinearGradient colors={['#4facfe', '#00f2fe']} style={styles.container}>
      <FlatList
        data={forecastData}
        keyExtractor={(item) => item.date}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.logoText}>🌤️ WeatherWise</Text>
            </View>

            <View style={styles.searchRow}>
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="Enter city name"
                value={city}
                onChangeText={onChangeCity}
                placeholderTextColor="#888"
                returnKeyType="search"
                onSubmitEditing={fetchWeatherByCity}
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.searchButton} onPress={fetchWeatherByCity}>
                <Text style={styles.searchButtonText}>Search</Text>
              </TouchableOpacity>
            </View>

            {showSuggestions && suggestions.length > 0 && (
              <FlatList
                data={suggestions}
                keyExtractor={(item, index) => item.id?.toString() || index.toString()}
                renderItem={renderSuggestionItem}
                keyboardShouldPersistTaps="handled"
                style={styles.suggestionsContainer}
              />
            )}

            <TouchableOpacity style={styles.locationButton} onPress={fetchWeatherByLocation} activeOpacity={0.7}>
              <Image
                source={{ uri: 'https://img.icons8.com/ios-filled/50/ffffff/marker.png' }}
                style={styles.locationIcon}
              />
              <Text style={styles.locationButtonText}>Use My Location</Text>
            </TouchableOpacity>

            {loading && <ActivityIndicator size="large" color="#fff" style={{ marginTop: 30 }} />}

            {!loading && weather && (
              <View style={styles.resultCard}>
                <Text style={styles.city}>{weather.location.name}, {weather.location.country}</Text>
                <Text style={styles.temp}>{weather.current.temp_c}°C</Text>
                <Text style={styles.condition}>
                  {getWeatherEmoji(weather.current.condition.text)} {weather.current.condition.text}
                </Text>
                <Text style={styles.detail}>Feels like: {weather.current.feelslike_c}°C</Text>
                <Text style={styles.detail}>Humidity: {weather.current.humidity}%</Text>
                <Text style={styles.detail}>
                  AQI: <Text style={{
                    color:
                      weather.current.air_quality?.['us-epa-index'] === 1 ? 'green' :
                      weather.current.air_quality?.['us-epa-index'] === 2 ? 'green' :
                      weather.current.air_quality?.['us-epa-index'] === 3 ? 'orange' :
                      weather.current.air_quality?.['us-epa-index'] === 4 ? 'red' :
                      weather.current.air_quality?.['us-epa-index'] === 5 ? 'purple' :
                      weather.current.air_quality?.['us-epa-index'] === 6 ? 'maroon' : 'black',
                    fontWeight: 'bold',
                  }}>
                    {weather.current.air_quality?.['us-epa-index'] || 'N/A'} ({[
                      'Good',
                      'Moderate',
                      'Unhealthy for Sensitive Groups',
                      'Unhealthy',
                      'Very Unhealthy',
                      'Hazardous'
                    ][weather.current.air_quality?.['us-epa-index'] - 1] || 'Unknown'})
                  </Text>
                </Text>
                <Text style={styles.subheading}>📅 7-Day Forecast:</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.forecastCard}>
            <Text style={styles.forecastDate}>{item.date}</Text>
            <Text style={styles.forecastText}>
              {getWeatherEmoji(item.day.condition.text)} {item.day.condition.text}
            </Text>
            <Text style={styles.forecastText}>
              🌡️ {item.day.maxtemp_c}°C / {item.day.mintemp_c}°C
            </Text>
          </View>
        )}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={!loading && weather && (
          <Text style={{ textAlign: 'center', color: '#fff', marginTop: 20 }}>No forecast data available.</Text>
        )}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { padding: 20 },
  header: { paddingTop: 40, paddingBottom: 15, alignItems: 'center' },
  logoText: { fontSize: 36, fontWeight: 'bold', color: '#fff' },
  searchRow: { flexDirection: 'row', marginBottom: 5, alignItems: 'center' },
  input: {
    flex: 1, height: 45, backgroundColor: '#fff', borderRadius: 8,
    paddingHorizontal: 15, fontSize: 16, color: '#000',
  },
  searchButton: {
    marginLeft: 10, backgroundColor: '#007AFF',
    paddingHorizontal: 18, paddingVertical: 12, borderRadius: 8,
  },
  searchButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  suggestionsContainer: {
    backgroundColor: '#fff', borderRadius: 8,
    maxHeight: 150, marginBottom: 10,
  },
  suggestionItem: {
    paddingVertical: 10, paddingHorizontal: 15,
    borderBottomColor: '#ddd', borderBottomWidth: 1,
  },
  suggestionText: { fontSize: 16, color: '#333' },
  locationButton: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0066cc', paddingVertical: 12,
    paddingHorizontal: 20, borderRadius: 8,
    marginBottom: 20, justifyContent: 'center',
  },
  locationIcon: { width: 24, height: 24, marginRight: 10, tintColor: '#fff' },
  locationButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resultCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)', padding: 20,
    borderRadius: 16, alignItems: 'center', marginBottom: 10,
  },
  city: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  temp: { fontSize: 48, fontWeight: 'bold', color: '#0072ff', marginVertical: 6 },
  condition: { fontSize: 28, marginVertical: 8, color: '#555' },
  detail: { fontSize: 18, color: '#444', marginTop: 8 },
  subheading: { fontSize: 20, marginTop: 20, fontWeight: 'bold', color: '#007AFF' },
  forecastCard: {
    marginTop: 10, backgroundColor: '#e0f7ff',
    padding: 12, borderRadius: 12,
  },
  forecastDate: { fontWeight: 'bold', fontSize: 16, color: 'a333' },
  forecastText: { fontSize: 16, color: '#444', marginTop: 2 },
});
