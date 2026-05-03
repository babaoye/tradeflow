import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';

export default function TeamScreen() {
  const [team, setTeam] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    axios.get('/team').then(res => setTeam(res.data.data));
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={team}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card}
            onPress={() => router.push({ pathname: '/chat', params: { recipientId: item.id, recipientName: item.firstName || item.email } })}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.firstName?.[0] ?? '?'}</Text>
            </View>
            <View>
              <Text style={styles.name}>{item.firstName} {item.lastName}</Text>
              <Text style={styles.role}>{item.role}</Text>
            </View>
            <Text style={styles.chatIcon}>💬</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  card: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: '#fff', fontWeight: 'bold' },
  name: { fontSize: 16, fontWeight: '600' },
  role: { fontSize: 13, color: '#666' },
  chatIcon: { marginLeft: 'auto', fontSize: 20 }
});
