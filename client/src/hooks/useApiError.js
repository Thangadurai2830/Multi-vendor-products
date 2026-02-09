import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { selectNotifications } from '../store/slices/uiSlice';
import toast from 'react-hot-toast';

/**
 * Hook to handle API errors from Redux notifications
 * Automatically displays toast notifications for errors
 */
export const useApiError = () => {
  const notifications = useSelector(selectNotifications);

  useEffect(() => {
    notifications.forEach((notification) => {
      if (notification.type === 'error' && notification.message) {
        toast.error(notification.message, {
          id: notification.id,
          duration: notification.duration || 5000,
        });
      } else if (notification.type === 'success' && notification.message) {
        toast.success(notification.message, {
          id: notification.id,
          duration: notification.duration || 3000,
        });
      }
    });
  }, [notifications]);
};

export default useApiError;

