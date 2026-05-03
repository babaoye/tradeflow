import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { Feather } from '@expo/vector-icons';

const menuItems = [
  { icon: 'file-text', label: 'Quotes', route: '/(tabs)/quotes' },
  { icon: 'credit-card', label: 'Invoices', route: '/(tabs)/invoices' },
  { icon: 'users', label: 'Team & Chat', route: '/team' },
  { icon: 'bell', label: 'Notifications', route: '/notifications' },
  { icon: 'toggle-right', label: 'Notification Settings', route: '/settings/notification-settings' },
  { icon: 'briefcase', label: 'Business Profile', route: '/settings/profile' },
  { icon: 'map-pin', label: 'Locations', route: '/settings/locations' },
  { icon: 'settings', label: 'Trade Configuration', route: '/settings/trade-config' },
  { icon: 'calendar', label: 'Booking Widget', route: '/settings/booking-config' },
  { icon: 'clock', label: 'Time Tracking', route: '' },
  { icon: 'bar-chart-2', label: 'Reports', route: '' },
];

export default function MoreScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.firstName?.[0] ?? '?'}
            {user?.lastName?.[0] ?? ''}
          </Text>
        </View>
        <View>
          <Text style={styles.profileName}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
        </View>
      </View>

      <View style={styles.menu}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.menuItem}
            onPress={() => {
              if (item.route) {
                router.push(item.route as any);
              } else {
                Alert.alert('Coming Soon', 'This feature is under construction.');
              }
            }}
          >
            <Feather name={item.icon as any} size={20} color="#374151" style={styles.menuIcon} />
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuChevron}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 16,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  profileEmail: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  menu: {
    marginTop: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    gap: 14,
  },
  menuIcon: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
  },
  menuChevron: {
    fontSize: 20,
    color: '#9ca3af',
  },
  logoutButton: {
    margin: 24,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ef4444',
    alignItems: 'center',
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '600',
  },
});
