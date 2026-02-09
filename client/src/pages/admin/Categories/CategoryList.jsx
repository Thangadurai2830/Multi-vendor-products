import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiPlus,
  HiPencil,
  HiTrash,
  HiChevronRight,
  HiChevronDown,
} from 'react-icons/hi';
import MainLayout from '../../../components/layout/MainLayout';
import Breadcrumb from '../../../components/layout/Breadcrumb';
import Button from '../../../components/common/Button';
import Loader from '../../../components/common/Loader';
import Modal from '../../../components/common/Modal';
import toast from 'react-hot-toast';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CategoryList = () => {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, categoryId: null });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCategories(response.data.data.categories || []);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (deleteModal.categoryId) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`${API_URL}/categories/${deleteModal.categoryId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Category deleted successfully');
        setDeleteModal({ isOpen: false, categoryId: null });
        fetchCategories();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete category');
      }
    }
  };

  const toggleCategory = (categoryId) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const renderCategory = (category, level = 0) => {
    const hasChildren = category.subcategories && category.subcategories.length > 0;
    const isExpanded = expandedCategories.has(category._id);

    return (
      <div key={category._id} className="border-b border-gray-200 dark:border-gray-700">
        <div
          className={`flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
            level > 0 ? 'pl-8' : ''
          }`}
        >
          <div className="flex items-center space-x-3 flex-1">
            {hasChildren && (
              <button
                onClick={() => toggleCategory(category._id)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
              >
                {isExpanded ? (
                  <HiChevronDown size={20} />
                ) : (
                  <HiChevronRight size={20} />
                )}
              </button>
            )}
            {!hasChildren && <div className="w-6" />}
            {category.image && (
              <img
                src={category.image}
                alt={category.name}
                className="w-12 h-12 object-cover rounded"
              />
            )}
            <div>
              <p className="font-medium text-gray-900 dark:text-white">{category.name}</p>
              {category.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {category.description}
                </p>
              )}
              {category.productCount !== undefined && (
                <p className="text-xs text-gray-400">{category.productCount} products</p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                category.isActive
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              {category.isActive ? 'Active' : 'Inactive'}
            </span>
            <Link to={`/admin/categories/${category._id}/edit`}>
              <Button variant="ghost" size="sm" icon={<HiPencil />} />
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteModal({ isOpen: true, categoryId: category._id })}
              className="text-red-600 dark:text-red-400"
              icon={<HiTrash />}
            />
          </div>
        </div>
        {hasChildren && isExpanded && (
          <div className="ml-4">
            {category.subcategories.map((sub) => renderCategory(sub, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <MainLayout showSidebar>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: 'Dashboard', path: '/admin/dashboard' },
            { label: 'Categories', path: '/admin/categories' },
          ]}
        />

        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Category Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage product categories and subcategories
            </p>
          </div>
          <Link to="/admin/categories/add">
            <Button variant="primary" icon={<HiPlus />}>
              Add Category
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <Loader />
        ) : categories.length > 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            {categories.map((category) => renderCategory(category))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              No categories found. Start by adding your first category!
            </p>
            <Link to="/admin/categories/add">
              <Button variant="primary" icon={<HiPlus />}>
                Add Category
              </Button>
            </Link>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={deleteModal.isOpen}
          onClose={() => setDeleteModal({ isOpen: false, categoryId: null })}
        >
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Delete Category
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete this category? This action cannot be undone.
              Products in this category will need to be reassigned.
            </p>
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => setDeleteModal({ isOpen: false, categoryId: null })}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </MainLayout>
  );
};

export default CategoryList;

