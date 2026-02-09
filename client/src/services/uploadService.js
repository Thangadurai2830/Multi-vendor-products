import api from './api';

const uploadService = {
  // Upload single image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/upload/image/single', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      showLoading: true,
      timeout: 60000, // 60 seconds for file upload
    });
    return response.data;
  },

  // Upload multiple images
  uploadImages: async (files) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    const response = await api.post('/upload/image/multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      showLoading: true,
      timeout: 60000,
    });
    return response.data;
  },

  // Upload document
  uploadDocument: async (file) => {
    const formData = new FormData();
    formData.append('document', file);
    const response = await api.post('/upload/document', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      showLoading: true,
      timeout: 60000,
    });
    return response.data;
  },

  // Delete file from Cloudinary
  deleteFile: async (publicId) => {
    const response = await api.delete(`/upload/${publicId}`, {
      showLoading: true,
    });
    return response.data;
  },
};

export default uploadService;

