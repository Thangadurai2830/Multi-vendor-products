import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiArrowLeft,
  HiCheckCircle,
  HiXCircle,
  HiLocationMarker,
  HiMail,
  HiPhone,
  HiDocumentText,
} from 'react-icons/hi';
import MainLayout from '../../../components/layout/MainLayout';
import Breadcrumb from '../../../components/layout/Breadcrumb';
import Button from '../../../components/common/Button';
import Loader from '../../../components/common/Loader';
import toast from 'react-hot-toast';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const VendorApproval = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchVendor();
  }, [id]);

  const fetchVendor = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/vendors/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVendor(response.data.data.vendor);
    } catch (error) {
      console.error('Failed to fetch vendor:', error);
      toast.error('Failed to load vendor details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_URL}/vendors/${id}/approve`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success('Vendor approved successfully');
      navigate('/admin/vendors');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to approve vendor');
    } finally {
      setProcessing(false);
    }
  };

  const handleSuspend = async () => {
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_URL}/vendors/${id}/suspend`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success('Vendor suspended successfully');
      navigate('/admin/vendors');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to suspend vendor');
    } finally {
      setProcessing(false);
    }
  };

  if (isLoading || !vendor) {
    return (
      <MainLayout showSidebar>
        <Loader fullScreen message="Loading vendor details..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb
          items={[
            { label: 'Dashboard', path: '/admin/dashboard' },
            { label: 'Vendors', path: '/admin/vendors' },
            { label: vendor.businessName, path: `/admin/vendors/${id}` },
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                {vendor.businessName}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Vendor Application Review
              </p>
            </div>
            <span
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                vendor.status === 'approved'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  : vendor.status === 'pending'
                  ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                  : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
              }`}
            >
              {vendor.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Business Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Business Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Business Name
                  </label>
                  <p className="text-gray-900 dark:text-white">{vendor.businessName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Business Description
                  </label>
                  <p className="text-gray-900 dark:text-white">
                    {vendor.businessDescription || 'N/A'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Business Email
                    </label>
                    <p className="text-gray-900 dark:text-white flex items-center">
                      <HiMail className="mr-2" size={16} />
                      {vendor.businessEmail}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Phone
                    </label>
                    <p className="text-gray-900 dark:text-white flex items-center">
                      <HiPhone className="mr-2" size={16} />
                      {vendor.phone || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Address
              </h2>
              <div className="space-y-2 text-gray-900 dark:text-white">
                <p>{vendor.address || 'N/A'}</p>
                <p>
                  {vendor.city}, {vendor.state} {vendor.postalCode}
                </p>
                <p className="flex items-center">
                  <HiLocationMarker className="mr-2" size={16} />
                  {vendor.country}
                </p>
              </div>
            </div>

            {/* Business Documents */}
            {(vendor.taxId || vendor.businessRegistrationNumber) && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Business Documents
                </h2>
                <div className="space-y-2">
                  {vendor.taxId && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Tax ID
                      </label>
                      <p className="text-gray-900 dark:text-white">{vendor.taxId}</p>
                    </div>
                  )}
                  {vendor.businessRegistrationNumber && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Registration Number
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {vendor.businessRegistrationNumber}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Images */}
            {(vendor.logo || vendor.banner) && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Business Images
                </h2>
                <div className="space-y-4">
                  {vendor.logo && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Logo
                      </label>
                      <img
                        src={vendor.logo}
                        alt="Logo"
                        className="w-32 h-32 object-cover rounded-lg"
                      />
                    </div>
                  )}
                  {vendor.banner && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Banner
                      </label>
                      <img
                        src={vendor.banner}
                        alt="Banner"
                        className="w-full h-64 object-cover rounded-lg"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions Sidebar */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Actions
              </h2>
              <div className="space-y-3">
                {vendor.status === 'pending' && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleApprove}
                    disabled={processing}
                    icon={<HiCheckCircle />}
                  >
                    Approve Vendor
                  </Button>
                )}
                {vendor.status === 'approved' && (
                  <Button
                    variant="danger"
                    fullWidth
                    onClick={handleSuspend}
                    disabled={processing}
                    icon={<HiXCircle />}
                  >
                    Suspend Vendor
                  </Button>
                )}
                <Link to={`/vendors/${vendor._id}`}>
                  <Button variant="outline" fullWidth>
                    View Public Profile
                  </Button>
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Vendor Stats
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Rating</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {vendor.rating > 0 ? vendor.rating.toFixed(1) : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Total Sales</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {vendor.totalSales || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Joined</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {new Date(vendor.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default VendorApproval;

