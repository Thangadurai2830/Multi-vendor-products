import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSelector } from 'react-redux';
import {
  HiX,
  HiPaperAirplane,
  HiUser,
  HiDotsVertical,
} from 'react-icons/hi';
import socketService from '../../services/socketService';
import Button from '../common/Button';
import Input from '../common/Input';

const ChatWindow = ({ conversationId, recipient, onClose }) => {
  const { user } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    if (!conversationId) return;

    // Join conversation room
    socketService.joinConversation(conversationId);

    // Listen for new messages
    const handleNewMessage = (messageData) => {
      if (messageData.conversationId === conversationId) {
        setMessages((prev) => [...prev, messageData]);
        scrollToBottom();
      }
    };

    // Listen for typing indicators
    const handleTyping = (data) => {
      if (data.conversationId === conversationId && data.userId !== user._id) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    };

    socketService.on('newMessage', handleNewMessage);
    socketService.on('typing', handleTyping);

    // Load message history (you would fetch from API)
    // fetchMessages(conversationId).then(setMessages);

    return () => {
      socketService.off('chat:new-message', handleNewMessage);
      socketService.off('chat:typing', handleTyping);
      socketService.leaveConversation(conversationId);
    };
  }, [conversationId, user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !conversationId) return;

    const messageData = {
      conversationId,
      message: newMessage.trim(),
      senderId: user._id,
      senderName: user.name,
      timestamp: new Date().toISOString(),
    };

    // Send message via socket
    socketService.sendMessage(conversationId, newMessage.trim());

    // Optimistically add message to UI
    setMessages((prev) => [...prev, { ...messageData, _id: Date.now() }]);
    setNewMessage('');
    scrollToBottom();
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isMyMessage = (message) => {
    const userId = user._id || user.id;
    return message.senderId === userId || message.senderId?.toString() === userId?.toString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-4 right-4 w-96 h-[600px] bg-white dark:bg-gray-800 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
            {recipient?.avatar ? (
              <img
                src={recipient.avatar}
                alt={recipient.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <HiUser className="text-white" size={20} />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {recipient?.name || 'Chat'}
            </h3>
            {isTyping && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Typing...
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {}}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <HiDotsVertical size={18} className="text-gray-500" />
          </button>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <HiX size={18} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500 dark:text-gray-400">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <motion.div
              key={message._id || message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${isMyMessage(message) ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-4 py-2 ${
                  isMyMessage(message)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                }`}
              >
                {!isMyMessage(message) && (
                  <p className="text-xs font-medium mb-1 opacity-75">
                    {message.senderName}
                  </p>
                )}
                <p className="text-sm">{message.message}</p>
                <p
                  className={`text-xs mt-1 ${
                    isMyMessage(message) ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {formatTime(message.timestamp)}
                </p>
              </div>
            </motion.div>
          ))
        )}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: '0.1s' }}
                />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: '0.2s' }}
                />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-gray-200 dark:border-gray-700"
      >
        <div className="flex items-center space-x-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!newMessage.trim()}
            icon={<HiPaperAirplane />}
            className="min-w-[44px] min-h-[44px]"
          />
        </div>
      </form>
    </motion.div>
  );
};

export default ChatWindow;

