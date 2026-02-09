const multer = require('multer');
const sharp = require('sharp');
const cloudinary = require('../config/cloudinary');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer storage (memory storage for Cloudinary)
const storage = multer.memoryStorage();

// File filter for images
const imageFilter = (req, file, cb) => {
  const allowedMimes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only JPEG, JPG, PNG, GIF, WEBP, and SVG images are allowed.'
      ),
      false
    );
  }
};

// File filter for documents
const documentFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only PDF, DOC, DOCX, XLS, XLSX, and CSV files are allowed.'
      ),
      false
    );
  }
};

// Configure multer for images
const uploadImage = multer({
  storage: storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

// Configure multer for documents
const uploadDocument = multer({
  storage: storage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max file size
  },
});

// Image compression function
const compressImage = async (buffer, options = {}) => {
  const {
    width = 1920,
    height = 1920,
    quality = 85,
    format = 'jpeg',
  } = options;

  try {
    const compressed = await sharp(buffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: format === 'jpeg' ? quality : undefined })
      .png({ quality: format === 'png' ? quality : undefined })
      .webp({ quality: format === 'webp' ? quality : undefined })
      .toFormat(format === 'png' ? 'png' : format === 'webp' ? 'webp' : 'jpeg')
      .toBuffer();

    return compressed;
  } catch (error) {
    throw new Error(`Image compression failed: ${error.message}`);
  }
};

// Upload to Cloudinary function
const uploadToCloudinary = async (buffer, folder, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder || 'uploads',
      resource_type: options.resourceType || 'image',
      ...options,
    };

    cloudinary.uploader
      .upload_stream(uploadOptions, (error, result) => {
        if (error) {
          reject(new Error(`Cloudinary upload failed: ${error.message}`));
        } else {
          resolve({
            publicId: result.public_id,
            url: result.secure_url,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        }
      })
      .end(buffer);
  });
};

// Delete from Cloudinary function
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, { resource_type: resourceType }, (error, result) => {
      if (error) {
        reject(new Error(`Cloudinary deletion failed: ${error.message}`));
      } else {
        resolve(result);
      }
    });
  });
};

// Middleware for single image upload
const uploadSingleImage = (req, res, next) => {
  uploadImage.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided',
      });
    }

    try {
      // Compress image
      const compressedBuffer = await compressImage(req.file.buffer, {
        width: 1920,
        height: 1920,
        quality: 85,
      });

      // Upload to Cloudinary
      const uploadResult = await uploadToCloudinary(compressedBuffer, 'images', {
        resourceType: 'image',
      });

      req.uploadedFile = uploadResult;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Image processing failed',
        error: error.message,
      });
    }
  });
};

// Middleware for multiple image upload
const uploadMultipleImages = (req, res, next) => {
  uploadImage.array('images', 10)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No image files provided',
      });
    }

    try {
      const uploadPromises = req.files.map(async (file) => {
        // Compress image
        const compressedBuffer = await compressImage(file.buffer, {
          width: 1920,
          height: 1920,
          quality: 85,
        });

        // Upload to Cloudinary
        return await uploadToCloudinary(compressedBuffer, 'images', {
          resourceType: 'image',
        });
      });

      const uploadResults = await Promise.all(uploadPromises);
      req.uploadedFiles = uploadResults;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Image processing failed',
        error: error.message,
      });
    }
  });
};

// Middleware for document upload
const uploadSingleDocument = (req, res, next) => {
  uploadDocument.single('document')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No document file provided',
      });
    }

    try {
      // Upload to Cloudinary (no compression for documents)
      const uploadResult = await uploadToCloudinary(req.file.buffer, 'documents', {
        resourceType: 'raw',
      });

      req.uploadedFile = uploadResult;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Document upload failed',
        error: error.message,
      });
    }
  });
};

module.exports = {
  uploadSingleImage,
  uploadMultipleImages,
  uploadSingleDocument,
  uploadToCloudinary,
  deleteFromCloudinary,
  compressImage,
};

