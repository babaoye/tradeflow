import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import RNMapView, { Marker, Region } from 'react-native-maps';

interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  description?: string;
}

interface MapViewProps {
  markers?: MapMarker[];
  initialRegion?: Region;
  style?: ViewStyle;
}

const DEFAULT_REGION: Region = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

export function MapView({ markers = [], initialRegion, style }: MapViewProps) {
  if (markers.length === 0 && !initialRegion) {
    return (
      <View style={[styles.placeholder, style]}>
        <Text style={styles.placeholderIcon}>🗺️</Text>
        <Text style={styles.placeholderText}>No locations to display</Text>
      </View>
    );
  }

  const region: Region = initialRegion ?? {
    latitude: markers[0].lat,
    longitude: markers[0].lng,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  return (
    <RNMapView
      style={[styles.map, style]}
      initialRegion={region}
      showsUserLocation
      showsMyLocationButton
    >
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          coordinate={{ latitude: marker.lat, longitude: marker.lng }}
          title={marker.title}
          description={marker.description}
        />
      ))}
    </RNMapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 24,
  },
  placeholderIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
});
