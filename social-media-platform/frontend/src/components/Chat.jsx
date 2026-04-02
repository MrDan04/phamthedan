import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useSocket } from '../context/AuthContext';
import { messageService, userService } from '../services/index';
import { formatDistanceToNow } from 'timeago.js';

const Chat = () => {
  const { user } = useAuth();
  const { socket, isConnected, isUserOnline } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    if (user && showChat) {
      fetchConversations();
    }
  }, [user, showChat]);

  useEffect(() => {
    if (socket && selectedUser) {
      socket.on('receive_message', handleReceiveMessage);
      socket.on('message_sent', handleMessageSent);

      return () => {
        socket.off('receive_message');
        socket.off('message_sent');
      };
    }
  }, [socket, selectedUser]);

  const fetchConversations = async () => {
    try {
      const data = await messageService.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const data = await messageService.getMessages(userId);
      setMessages(data);
      
      // Mark messages as read
      await messageService.markMessagesAsRead(userId);
      
      if (socket) {
        socket.emit('mark_messages_read', { userId: user._id, senderId: userId });
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSelectUser = (conversation) => {
    const otherUser = conversation.participants.find(p => p !== user._id);
    setSelectedUser(otherUser);
    fetchMessages(otherUser);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!messageText.trim() || !selectedUser || !socket) return;

    socket.emit('send_message', {
      senderId: user._id,
      receiverId: selectedUser,
      content: messageText
    });

    setMessageText('');
  };

  const handleReceiveMessage = (message) => {
    if (message.sender._id === selectedUser || message.receiver._id === selectedUser) {
      setMessages(prev => [...prev, message]);
    }
    
    // Refresh conversations to update last message
    fetchConversations();
  };

  const handleMessageSent = (message) => {
    setMessages(prev => [...prev, message]);
    fetchConversations();
  };

  if (!showChat) {
    return (
      <button
        onClick={() => setShowChat(true)}
        className="fixed bottom-4 right-4 bg-blue-500 text-white p-4 rounded-full shadow-lg hover:bg-blue-600 transition-colors"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-80 bg-white rounded-lg shadow-xl z-50 overflow-hidden">
      {/* Header */}
      <div className="bg-blue-500 text-white p-3 flex justify-between items-center">
        <h3 className="font-semibold">Messages</h3>
        <div className="flex items-center space-x-2">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          <button onClick={() => setShowChat(false)} className="hover:bg-blue-600 p-1 rounded">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="h-96 flex">
        {/* Conversations list */}
        {!selectedUser ? (
          <div className="w-full overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">No conversations yet</div>
            ) : (
              conversations.map((conv) => {
                const otherUserId = conv.participants.find(p => p !== user._id);
                return (
                  <div
                    key={otherUserId}
                    onClick={() => handleSelectUser(conv)}
                    className="p-3 hover:bg-gray-100 cursor-pointer border-b flex items-center space-x-3"
                  >
                    <div className="relative">
                      <img
                        src={`https://ui-avatars.com/api/?name=${otherUserId}&background=random`}
                        alt="User"
                        className="w-10 h-10 rounded-full"
                      />
                      {isUserOnline(otherUserId) && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{otherUserId}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {conv.lastMessage?.content}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Chat window */
          <div className="w-full flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {messages.map((msg) => {
                const isOwn = msg.sender._id === user._id;
                return (
                  <div
                    key={msg._id}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-3 py-2 rounded-lg ${
                        isOwn ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <p className={`text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
                        {formatDistanceToNow(new Date(msg.createdAt))} ago
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="border-t p-2 flex space-x-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
