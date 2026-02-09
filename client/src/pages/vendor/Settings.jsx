import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion } from 'framer-motion';
import { HiUpload } from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Breadcrumb from '../../components/layout/Breadcrumb';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Loader from '../../components/common/Loader';
import { updateVendorProfile, setCurrentVendor } from '../../store/slices/vendorSlice';
import toast from 'react-hot-toast';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const settingsSchema = yup.object({
  businessName: yup.string().required('Business name is required'),
  businessDescription: yup.string(),
  businessEmail: yup.string().email('Invalid email'),
  phone: yup.string(),
  address: yup.string(),
  city: yup.string(),
  state: yup.string(),
  country: yup.string(),
  postalCode: yup.string(),
});

const Settings = () => {
  const dispatch = useDispatch();
  const { vendorProfile, currentVendor, isLoading } = useSelector((state) => state.vendors);

  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(settingsSchema),
  });

  useEffect(() => {
    const fetchVendorProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        // Fetch vendor profile - we'll get it from orders endpoint which includes vendor info
        // Or we can fetch it from a vendor list filtered by current user
        // For now, if vendorProfile or currentVendor is not set, we'll try to get it
        if (!vendorProfile && !currentVendor) {
          // Try fetching from orders to get vendor ID, then fetch vendor
          const ordersResponse = await axios.get(
            `${API_URL}/orders/vendor/my-vendor-orders?limit=1`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          if (ordersResponse.data.data.orders?.[0]?.vendorId) {
            const vendorId = ordersResponse.data.data.orders[0].vendorId._id || ordersResponse.data.data.orders[0].vendorId;
            const vendorResponse = await axios.get(`${API_URL}/vendors/${vendorId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (vendorResponse.data.data.vendor) {
              dispatch(setCurrentVendor(vendorResponse.data.data.vendor));
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch vendor profile:', error);
        // If that fails, the user can still edit if vendorProfile is loaded from elsewhere
      }
    };
    fetchVendorProfile();
  }, [dispatch, vendorProfile, currentVendor]);

  useEffect(() => {
    const vendor = vendorProfile || currentVendor;
    if (vendor) {
      reset({
        businessName: vendor.businessName,
        businessDescription: vendor.businessDescription,
        businessEmail: vendor.businessEmail,
        phone: vendor.phone,
        address: vendor.address,
        city: vendor.city,
        state: vendor.state,
        country: vendor.country,
        postalCode: vendor.postalCode,
      });
      setLogo(vendor.logo || '');
      setBanner(vendor.banner || '');
    }
  }, [vendorProfile, currentVendor, reset]);

  const handleImageUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/upload/image/single`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      const imageUrl = response.data.data.image;
      if (type === 'logo') {
        setLogo(imageUrl);
      } else {
        setBanner(imageUrl);
      }
      toast.success('Image uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      const vendorData = {
        ...data,
        logo,
        banner,
      };

      await dispatch(updateVendorProfile(vendorData)).unwrap();
      toast.success('Settings updated successfully!');
    } catch (error) {
      toast.error(error || 'Failed to update settings');
    }
  };

  if (isLoading) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading settings..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: 'Dashboard', path: '/vendor/dashboard' },
            { label: 'Settings', path: '/vendor/settings' },
          ]}
        />

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your vendor profile and preferences
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Business Information */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Business Information
            </h2>

            <Input
              label="Business Name"
              {...register('businessName')}
              error={errors.businessName?.message}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Business Description
              </label>
              <textarea
                {...register('businessDescription')}
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Business Email"
                type="email"
                {...register('businessEmail')}
                error={errors.businessEmail?.message}
              />
              <Input
                label="Phone"
                {...register('phone')}
                error={errors.phone?.message}
              />
            </div>
          </div>

          {/* Address */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Address
            </h2>

            <Input
              label="Address"
              {...register('address')}
              error={errors.address?.message}
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="City"
                {...register('city')}
                error={errors.city?.message}
              />
              <Input
                label="State"
                {...register('state')}
                error={errors.state?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Country"
                {...register('country')}
                error={errors.country?.message}
              />
              <Input
                label="Postal Code"
                {...register('postalCode')}
                error={errors.postalCode?.message}
              />
            </div>
          </div>

          {/* Images */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Images
            </h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Logo
              </label>
              {logo && (
                <img src={logo} alt="Logo" className="w-32 h-32 object-cover rounded-lg mb-2" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'logo')}
                disabled={uploading}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <HiUpload className="mr-2" />
                {logo ? 'Change Logo' : 'Upload Logo'}
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Banner
              </label>
              {banner && (
                <img src={banner} alt="Banner" className="w-full h-48 object-cover rounded-lg mb-2" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'banner')}
                disabled={uploading}
                className="hidden"
                id="banner-upload"
              />
              <label
                htmlFor="banner-upload"
                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <HiUpload className="mr-2" />
                {banner ? 'Change Banner' : 'Upload Banner'}
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="primary" type="submit" disabled={uploading}>
              {uploading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
};

export default Settings;

