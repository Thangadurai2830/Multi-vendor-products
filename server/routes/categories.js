const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const { Category, Product } = require('../models');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { cache, clearCache } = require('../middleware/cache');

// Helper function to build hierarchical category tree
const buildCategoryTree = async (parentId = null) => {
  const categories = await Category.find({
    parentCategory: parentId,
    isActive: true,
  })
    .sort({ order: 1, name: 1 })
    .lean();

  const tree = await Promise.all(
    categories.map(async (category) => {
      const subcategories = await buildCategoryTree(category._id);
      return {
        ...category,
        subcategories: subcategories.length > 0 ? subcategories : undefined,
      };
    })
  );

  return tree;
};

// Helper function to check for circular reference
const checkCircularReference = async (categoryId, parentId) => {
  if (!parentId) return false;

  let currentParentId = parentId;
  const visited = new Set();

  while (currentParentId) {
    if (currentParentId.toString() === categoryId.toString()) {
      return true; // Circular reference detected
    }

    if (visited.has(currentParentId.toString())) {
      break; // Prevent infinite loop
    }

    visited.add(currentParentId.toString());

    const parent = await Category.findById(currentParentId);
    if (!parent || !parent.parentCategory) {
      break;
    }

    currentParentId = parent.parentCategory;
  }

  return false;
};

// @route   POST /api/categories
// @desc    Create a new category
// @access  Private (Admin only)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Category name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Category name must be between 2 and 100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description cannot exceed 500 characters'),
    body('parentCategory')
      .optional()
      .isMongoId()
      .withMessage('Invalid parent category ID'),
    body('image')
      .optional()
      .isURL()
      .withMessage('Image must be a valid URL'),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a non-negative integer'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean'),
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

      const { name, description, parentCategory, image, order, isActive } = req.body;

      // Check if category name already exists
      const existingCategory = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name already exists',
        });
      }

      // Validate parent category if provided
      if (parentCategory) {
        const parent = await Category.findById(parentCategory);
        if (!parent) {
          return res.status(400).json({
            success: false,
            message: 'Parent category not found',
          });
        }

        // Note: For new categories, we don't need to check circular reference
        // as the category doesn't exist yet. Circular reference check is only
        // needed when updating existing categories.
      }

      // Create category
      const category = await Category.create({
        name,
        description,
        parentCategory: parentCategory || null,
        image,
        order: order || 0,
        isActive: isActive !== undefined ? isActive : true,
      });

      // Populate parent category if exists
      if (category.parentCategory) {
        await category.populate('parentCategory', 'name slug');
      }

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: {
          category,
        },
      });
    } catch (error) {
      console.error('Create category error:', error);
      
      // Handle duplicate key error (unique constraint)
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name or slug already exists',
        });
      }

      res.status(500).json({
        success: false,
        message: 'Server error during category creation',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/categories
// @desc    Get all categories (hierarchical structure)
// @access  Public
router.get(
  '/',
  optionalAuth,
  [
    query('includeInactive')
      .optional()
      .isBoolean()
      .withMessage('includeInactive must be a boolean'),
    query('flat')
      .optional()
      .isBoolean()
      .withMessage('flat must be a boolean'),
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

      const includeInactive = req.query.includeInactive === 'true';
      const flat = req.query.flat === 'true';

      if (flat) {
        // Return flat list of categories
        const filter = includeInactive ? {} : { isActive: true };
        const categories = await Category.find(filter)
          .populate('parentCategory', 'name slug')
          .sort({ order: 1, name: 1 });

        res.json({
          success: true,
          data: {
            categories,
          },
        });
      } else {
        // Return hierarchical tree structure
        let tree;
        
        if (includeInactive) {
          // Build tree including inactive categories
          const allCategories = await Category.find().sort({ order: 1, name: 1 }).lean();
          
          const buildTree = (parentId = null) => {
            return allCategories
              .filter((cat) => {
                const parent = cat.parentCategory ? cat.parentCategory.toString() : null;
                return parent === (parentId ? parentId.toString() : null);
              })
              .map((category) => {
                const subcategories = buildTree(category._id);
                return {
                  ...category,
                  subcategories: subcategories.length > 0 ? subcategories : undefined,
                };
              });
          };
          
          tree = buildTree();
        } else {
          // Build tree with only active categories
          tree = await buildCategoryTree();
        }

        // Get product counts for each category
        const categoryIds = await Category.find({ isActive: true }).distinct('_id');
        const productCounts = await Product.aggregate([
          {
            $match: {
              category: { $in: categoryIds },
              isActive: true,
            },
          },
          {
            $group: {
              _id: '$category',
              count: { $sum: 1 },
            },
          },
        ]);

        const countMap = {};
        productCounts.forEach((item) => {
          countMap[item._id.toString()] = item.count;
        });

        // Add product counts to tree
        const addProductCounts = (categories) => {
          return categories.map((category) => {
            const count = countMap[category._id.toString()] || 0;
            return {
              ...category,
              productCount: count,
              subcategories: category.subcategories
                ? addProductCounts(category.subcategories)
                : undefined,
            };
          });
        };

        const treeWithCounts = addProductCounts(tree);

        res.json({
          success: true,
          data: {
            categories: treeWithCounts,
          },
        });
      }
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/categories/:id
// @desc    Get category by ID with subcategories
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate('parentCategory', 'name slug image description')
      .lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Get subcategories
    const subcategories = await Category.find({
      parentCategory: category._id,
      isActive: true,
    })
      .sort({ order: 1, name: 1 })
      .lean();

    // Get product count
    const productCount = await Product.countDocuments({
      category: category._id,
      isActive: true,
    });

    // Get subcategory product counts
    const subcategoryIds = subcategories.map((sub) => sub._id);
    const subcategoryProductCounts = await Product.aggregate([
      {
        $match: {
          category: { $in: subcategoryIds },
          isActive: true,
        },
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
    ]);

    const subcategoryCountMap = {};
    subcategoryProductCounts.forEach((item) => {
      subcategoryCountMap[item._id.toString()] = item.count;
    });

    const subcategoriesWithCounts = subcategories.map((sub) => ({
      ...sub,
      productCount: subcategoryCountMap[sub._id.toString()] || 0,
    }));

    res.json({
      success: true,
      data: {
        category: {
          ...category,
          subcategories: subcategoriesWithCounts,
          productCount,
        },
      },
    });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   PUT /api/categories/:id
// @desc    Update category
// @access  Private (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Category name must be between 2 and 100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description cannot exceed 500 characters'),
    body('parentCategory')
      .optional()
      .isMongoId()
      .withMessage('Invalid parent category ID'),
    body('image')
      .optional()
      .isURL()
      .withMessage('Image must be a valid URL'),
    body('order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Order must be a non-negative integer'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean'),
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

      // Find category
      const category = await Category.findById(req.params.id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found',
        });
      }

      // Check for name uniqueness if name is being updated
      if (req.body.name && req.body.name !== category.name) {
        const existingCategory = await Category.findOne({
          name: { $regex: new RegExp(`^${req.body.name}$`, 'i') },
          _id: { $ne: category._id },
        });
        if (existingCategory) {
          return res.status(400).json({
            success: false,
            message: 'Category with this name already exists',
          });
        }
      }

      // Validate parent category if being updated
      if (req.body.parentCategory !== undefined) {
        const newParentId = req.body.parentCategory;

        // Check if trying to set itself as parent
        if (newParentId && newParentId.toString() === category._id.toString()) {
          return res.status(400).json({
            success: false,
            message: 'Category cannot be its own parent',
          });
        }

        // Validate parent exists if provided
        if (newParentId) {
          const parent = await Category.findById(newParentId);
          if (!parent) {
            return res.status(400).json({
              success: false,
              message: 'Parent category not found',
            });
          }

          // Check for circular reference
          const isCircular = await checkCircularReference(category._id, newParentId);
          if (isCircular) {
            return res.status(400).json({
              success: false,
              message: 'Cannot create circular reference in category hierarchy',
            });
          }
        }
      }

      // Update allowed fields
      const allowedFields = ['name', 'description', 'parentCategory', 'image', 'order', 'isActive'];
      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          if (field === 'parentCategory' && req.body[field] === '') {
            category[field] = null;
          } else {
            category[field] = req.body[field];
          }
        }
      });

      await category.save();

      // Populate parent category if exists
      if (category.parentCategory) {
        await category.populate('parentCategory', 'name slug');
      }

      res.json({
        success: true,
        message: 'Category updated successfully',
        data: {
          category,
        },
      });
    } catch (error) {
      console.error('Update category error:', error);

      // Handle duplicate key error
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name or slug already exists',
        });
      }

      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   DELETE /api/categories/:id
// @desc    Delete category
// @access  Private (Admin only)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    // Find category
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Check if category has subcategories
    const subcategoryCount = await Category.countDocuments({
      parentCategory: category._id,
    });

    if (subcategoryCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${subcategoryCount} subcategory(ies). Please delete or move subcategories first.`,
        data: {
          subcategoryCount,
        },
      });
    }

    // Check if category has products
    const productCount = await Product.countDocuments({
      $or: [
        { category: category._id },
        { subCategory: category._id },
      ],
    });

    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${productCount} product(s) associated with it. Please remove or reassign products first.`,
        data: {
          productCount,
        },
      });
    }

    // Delete category
    await Category.findByIdAndDelete(category._id);

    res.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

module.exports = router;

