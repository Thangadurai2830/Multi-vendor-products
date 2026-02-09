const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const {
  uploadSingleImage,
  uploadMultipleImages,
  uploadSingleDocument,
  deleteFromCloudinary,
} = require('../middleware/upload');
const { authenticate } = require('../middleware/auth');

// @route   POST /api/upload/image
// @desc    Upload single or multiple images (form-data: field 'image' for single, 'images' for multiple)
// @access  Private (Authenticated users)
// Note: For multipart/form-data, use POST /api/upload/image/single (field: image) or POST /api/upload/image/multiple (field: images) so the correct middleware runs.
router.post('/image', authenticate, (req, res) => {
    const isMultiple = req.body.multiple === 'true' || req.body.multiple === true;

    if (isMultiple) {
      // Handle multiple images
      uploadMultipleImages(req, res, (err) => {
        if (err) {
          return res.status(400).json({
            success: false,
            message: err.message || 'Image upload failed',
          });
        }

        res.json({
          success: true,
          message: `${req.uploadedFiles.length} image(s) uploaded successfully`,
          data: {
            images: req.uploadedFiles,
            count: req.uploadedFiles.length,
          },
        });
      });
    } else {
      // Handle single image
      uploadSingleImage(req, res, (err) => {
        if (err) {
          return res.status(400).json({
            success: false,
            message: err.message || 'Image upload failed',
          });
        }

        res.json({
          success: true,
          message: 'Image uploaded successfully',
          data: {
            image: req.uploadedFile,
          },
        });
      });
    }
  }
);

// Alternative route for single image upload
// @route   POST /api/upload/image/single
// @desc    Upload single image
// @access  Private (Authenticated users)
router.post('/image/single', authenticate, (req, res) => {
    uploadSingleImage(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'Image upload failed',
        });
      }

      res.json({
        success: true,
        message: 'Image uploaded successfully',
        data: {
          image: req.uploadedFile,
        },
      });
    });
  }
);

// Alternative route for multiple image upload
// @route   POST /api/upload/image/multiple
// @desc    Upload multiple images
// @access  Private (Authenticated users)
router.post('/image/multiple', authenticate, (req, res) => {
    uploadMultipleImages(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'Image upload failed',
        });
      }

      res.json({
        success: true,
        message: `${req.uploadedFiles.length} image(s) uploaded successfully`,
        data: {
          images: req.uploadedFiles,
          count: req.uploadedFiles.length,
        },
      });
    });
  }
);

// @route   POST /api/upload/document
// @desc    Upload document
// @access  Private (Authenticated users)
router.post('/document', authenticate, (req, res) => {
    uploadSingleDocument(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'Document upload failed',
        });
      }

      res.json({
        success: true,
        message: 'Document uploaded successfully',
        data: {
          document: req.uploadedFile,
        },
      });
    });
  }
);

// @route   DELETE /api/upload/:publicId
// @desc    Delete file from Cloudinary
// @access  Private (Authenticated users)
router.delete(
  '/:publicId',
  authenticate,
  [
    query('resourceType')
      .optional()
      .isIn(['image', 'raw', 'video'])
      .withMessage('Resource type must be image, raw, or video'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { publicId } = req.params;
      const resourceType = req.query.resourceType || 'image';

      if (!publicId) {
        return res.status(400).json({
          success: false,
          message: 'Public ID is required',
        });
      }

      try {
        const result = await deleteFromCloudinary(publicId, resourceType);

        if (result.result === 'ok' || result.result === 'not found') {
          res.json({
            success: true,
            message: 'File deleted successfully',
            data: {
              publicId,
              result: result.result,
            },
          });
        } else {
          res.status(400).json({
            success: false,
            message: 'Failed to delete file',
            data: result,
          });
        }
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Error deleting file from Cloudinary',
          error: error.message,
        });
      }
    } catch (error) {
      console.error('Delete file error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

module.exports = router;

