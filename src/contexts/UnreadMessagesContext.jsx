// src/contexts/UnreadMessagesContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import { eventEmitter } from '../utils/eventEmitter'; // Importa el eventEmitter

const UnreadMessagesContext = createContext();

export const useUnreadMessages = () => {
  const context = useContext(UnreadMessagesContext);
  if (!context) {
    throw new Error('useUnreadMessages debe usarse dentro de UnreadMessagesProvider');
  }
  return context;
};

export const UnreadMessagesProvider = ({ children }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const fetchUnreadMessages = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUnreadCount(0);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/chat/rooms/my_chats/', {
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const chatRooms = await response.json();
        let totalUnread = 0;
        
        chatRooms.forEach(room => {
          totalUnread += room.unread_count || 0;
        });
        
        setUnreadCount(totalUnread);
        console.log('Mensajes no leídos actualizados:', totalUnread);
      }
    } catch (error) {
      console.error('Error fetching unread messages:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const incrementUnreadCount = () => {
    console.log('Incrementando contador de mensajes no leídos');
    setUnreadCount(prev => prev + 1);
  };

  const resetUnreadCount = () => {
    console.log('Reseteando contador de mensajes no leídos');
    setUnreadCount(0);
  };

  // Polling automático
  useEffect(() => {
    let intervalId;
    
    if (localStorage.getItem("token")) {
      fetchUnreadMessages();
      
      intervalId = setInterval(() => {
        fetchUnreadMessages();
      }, 30000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  // ESCUCHAR EVENTOS DEL EVENT EMITTER
  useEffect(() => {
    console.log('Contexto: Configurando listeners del eventEmitter');

    const handleMessageReceived = () => {
      console.log('Contexto: Evento message-received capturado');
      incrementUnreadCount();
    };

    const handleMessagesRead = () => {
      console.log('Contexto: Evento messages-read capturado');
      resetUnreadCount();
    };

    const handleChatRoomsUpdated = () => {
      console.log('Contexto: Evento chat-rooms-updated capturado');
      fetchUnreadMessages();
    };

    // Usar eventEmitter en lugar de window.addEventListener
    eventEmitter.on('message-received', handleMessageReceived);
    eventEmitter.on('messages-read', handleMessagesRead);
    eventEmitter.on('chat-rooms-updated', handleChatRoomsUpdated);

    return () => {
      eventEmitter.off('message-received', handleMessageReceived);
      eventEmitter.off('messages-read', handleMessagesRead);
      eventEmitter.off('chat-rooms-updated', handleChatRoomsUpdated);
    };
  }, []);

  const value = {
    unreadCount,
    isLoading,
    fetchUnreadMessages,
    incrementUnreadCount,
    resetUnreadCount
  };

  return (
    <UnreadMessagesContext.Provider value={value}>
      {children}
    </UnreadMessagesContext.Provider>
  );
};