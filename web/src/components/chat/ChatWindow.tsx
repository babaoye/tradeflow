import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Button, Input, Card } from '@/components/ui';

interface Message {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export default function ChatWindow({ recipientId, recipientName }: { recipientId: string, recipientName: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize socket
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
      auth: { token: localStorage.getItem('token') },
    });
    socketRef.current = socket;

    socket.on('chat:receive', (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('chat:sent', (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    // Load history
    fetch(`/api/v1/messages/history/${recipientId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(res => setMessages(res.data));

    return () => {
      socket.disconnect();
    };
  }, [recipientId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim() || !socketRef.current) return;
    socketRef.current.emit('chat:message', { recipientId, body: input });
    setInput('');
  };

  return (
    <Card title={`Chat with ${recipientName}`} className="h-[500px] flex flex-col">
      <div className="flex-1 overflow-y-auto mb-4 p-2 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.senderId === recipientId ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[70%] p-3 rounded-lg ${msg.senderId === recipientId ? 'bg-gray-100' : 'bg-blue-600 text-white'}`}>
              <p className="text-sm">{msg.body}</p>
              <span className="text-[10px] opacity-70 mt-1 block">
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>
      <div className="flex gap-2">
        <Input 
          placeholder="Type a message..." 
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
        />
        <Button onClick={sendMessage}>Send</Button>
      </div>
    </Card>
  );
}
