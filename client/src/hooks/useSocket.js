import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';

/**
 * Hook to initialize and manage Socket.io connection
 */
export const useSocket = () => {
  const { isAuthenticated, token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated && token && user) {
      // Connect to socket
      socketService.connect(token, user.role);

      // Join user-specific room
      if (user._id || user.id) {
        socketService.joinUserRoom(user._id || user.id);
      }

      // Cleanup on unmount
      return () => {
        socketService.disconnect();
      };
    } else {
      // Disconnect if not authenticated
      socketService.disconnect();
    }
  }, [isAuthenticated, token, user]);

  return {
    socket: socketService.socket,
    isConnected: socketService.isConnected,
    connectionStatus: socketService.getConnectionStatus(),
  };
};

export default useSocket;

