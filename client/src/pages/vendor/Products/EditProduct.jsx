import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { HiArrowLeft, HiUpload } from 'react-icons/hi';
import MainLayout from '../../../components/layout/MainLayout';
import Breadcrumb from '../../../components/layout/Breadcrumb';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import Loader from '../../../components/common/Loader';
import { fetchProductById, updateProduct } from '../../../store/slices/productSlice';
import toast from 'react-hot-toast';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const productSchema = yup.object({
  name: yup.string().required('Product name is required'),
  description: yup.string().required('Description is required'),
  category: yup.string().required('Category is required'),
  price: yup.number().positive('Price must be positive').required('Price is required'),
  quantity: yup.number().min(0, 'Quantity cannot be negative').required('Quantity is required'),
});

const EditProduct = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentProduct, isLoading } = useSelector((state) => state.products);

  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
  } = useForm({
    resolver: yupResolver(productSchema),
  });

  useEffect(() => {
    if (id) {
      dispatch(fetchProductById(id));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (currentProduct) {
      reset({
        name: currentProduct.name,
        description: currentProduct.description,
        category: currentProduct.category?._id || currentProduct.category,
        price: currentProduct.price,
        compareAtPrice: currentProduct.compareAtPrice,
        quantity: currentProduct.quantity,
        sku: currentProduct.sku,
        weight: currentProduct.weight,
      });
      setImages(currentProduct.images || []);
    }
  }, [currentProduct, reset]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_URL}/categories?flat=true&includeInactive=false`);
        setCategories(response.data.data.categories || []);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };
    fetchCategories();
  }, []);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/upload/image/multiple`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      const uploadedImages = response.data.data.images || [];
      setImages([...images, ...uploadedImages]);
      toast.success('Images uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const onSubmit = async (data) => {
    try {
      const productData = {
        ...data,
        images,
      };

      await dispatch(updateProduct({ productId: id, productData })).unwrap();
      toast.success('Product updated successfully!');
      navigate('/vendor/products');
    } catch (error) {
      toast.error(error || 'Failed to update product');
    }
  };

  if (isLoading || !currentProduct) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading product..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: 'Dashboard', path: '/vendor/dashboard' },
            { label: 'Products', path: '/vendor/products' },
            { label: 'Edit Product', path: `/vendor/products/${id}/edit` },
          ]}
        />

        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          icon={<HiArrowLeft />}
          className="mb-4"
        >
          Back
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Edit Product
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Update product information
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-4">
            <Input
              label="Product Name"
              {...register('name')}
              error={errors.name?.message}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                {...register('description')}
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category
                </label>
                <select
                  {...register('category')}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="SKU"
                {...register('sku')}
                error={errors.sku?.message}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Input
                label="Price ($)"
                type="number"
                step="0.01"
                {...register('price', { valueAsNumber: true })}
                error={errors.price?.message}
                required
              />
              <Input
                label="Compare At Price ($)"
                type="number"
                step="0.01"
                {...register('compareAtPrice', { valueAsNumber: true })}
              />
              <Input
                label="Quantity"
                type="number"
                {...register('quantity', { valueAsNumber: true })}
                error={errors.quantity?.message}
                required
              />
            </div>

            <Input
              label="Weight (kg)"
              type="number"
              step="0.01"
              {...register('weight', { valueAsNumber: true })}
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Product Images
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Upload Images
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <HiUpload className="w-10 h-10 mb-3 text-gray-400" />
                      <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-4">
                  {images.map((image, index) => (
                    <div key={index} className="relative">
                      <img
                        src={image}
                        alt={`Product ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isLoading || uploading}>
              {isLoading ? 'Updating...' : 'Update Product'}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
};

export default EditProduct;

