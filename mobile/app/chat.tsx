import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';

export default function ChatScreen({ route }: any) {
  const { recipientId, recipientName } = route.params || { recipientId: '', recipientName: 'Support' };
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Socket setup
    const socket = io('http://localhost:3000', {
      auth: { token: 'MOBILE_TOKEN' }
    });
    socketRef.current = socket;

    socket.on('chat:receive', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    socket.on('chat:sent', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    // Load history
    axios.get(`/messages/history/${recipientId}`).then(res => setMessages(res.data.data));

    return () => { socket.disconnect(); };
  }, [recipientId]);

  const sendMessage = () => {
    if (!input.trim()) return;
    socketRef.current?.emit('chat:message', { recipientId, body: input });
    setInput('');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.msgBubble, item.senderId === recipientId ? styles.msgIncoming : styles.msgOutgoing]}>
            <Text style={styles.msgText}>{item.body}</Text>
          </View>
        )}
      />
      <View style={styles.inputArea}>
        <TextInput style={styles.input} value={input} onChangeText={setInput} placeholder="Type a message..." />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  msgBubble: { padding: 12, margin: 8, borderRadius: 12, maxWidth: '80%' },
  msgIncoming: { backgroundColor: '#f0f0f0', alignSelf: 'flex-start' },
  msgOutgoing: { backgroundColor: '#2563eb', alignSelf: 'flex-end' },
  msgText: { fontSize: 16, color: '#333' },
  inputArea: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderColor: '#eee' },
  input: { flex: 1, backgroundColor: '#f9f9f9', padding: 10, borderRadius: 20 },
  sendBtn: { marginLeft: 12, justifyContent: 'center' },
  sendText: { color: '#2563eb', fontWeight: 'bold' }
});
