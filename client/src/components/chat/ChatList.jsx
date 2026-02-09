import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HiChat, HiUser, HiX } from 'react-icons/hi';
import socketService from '../../services/socketService';
import ChatWindow from './ChatWindow';

const ChatList = () => {
  const [conversations, setConversations] = useState([]);
  const [openChats, setOpenChats] = useState({});

  useEffect(() => {
    // Listen for new messages to update conversation list
    const handleNewMessage = (messageData) => {
      setConversations((prev) => {
        const existing = prev.find(
          (c) => c._id === messageData.conversationId
        );
        if (existing) {
          return prev.map((c) =>
            c._id === messageData.conversationId
              ? { ...c, lastMessage: messageData, unreadCount: (c.unreadCount || 0) + 1 }
              : c
          );
        }
        return [...prev, { _id: messageData.conversationId, ...messageData }];
      });
    };

    socketService.on('chat:new-message', handleNewMessage);

    // Load conversations (you would fetch from API)
    // fetchConversations().then(setConversations);

    return () => {
      socketService.off('chat:new-message', handleNewMessage);
    };
  }, []);

  const openChat = (conversationId, recipient) => {
    setOpenChats((prev) => ({
      ...prev,
      [conversationId]: recipient,
    }));
  };

  const closeChat = (conversationId) => {
    setOpenChats((prev) => {
      const newChats = { ...prev };
      delete newChats[conversationId];
      return newChats;
    });
  };

  return (
    <>
      {/* Chat List Button */}
      <div className="fixed bottom-4 right-4 z-40">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {}}
          className="w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
          aria-label="Open chat"
        >
          <HiChat size={24} />
        </motion.button>
      </div>

      {/* Open Chat Windows */}
      {Object.entries(openChats).map(([conversationId, recipient], index) => (
        <div
          key={conversationId}
          style={{
            right: `${20 + index * 420}px`,
            bottom: '20px',
          }}
          className="fixed"
        >
          <ChatWindow
            conversationId={conversationId}
            recipient={recipient}
            onClose={() => closeChat(conversationId)}
          />
        </div>
      ))}
    </>
  );
};

export default ChatList;

