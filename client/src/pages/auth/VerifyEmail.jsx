import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  HiCheckCircle,
  HiXCircle,
  HiMail,
  HiArrowRight,
} from 'react-icons/hi';
import MainLayout from '../../components/layout/MainLayout';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { verifyEmail } from '../../store/slices/authSlice';

const VerifyEmail = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token } = useParams();
  const { isLoading, error } = useSelector((state) => state.auth);

  const [verificationStatus, setVerificationStatus] = useState('verifying'); // verifying, success, error

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setVerificationStatus('error');
        toast.error('Invalid verification token');
        return;
      }

      try {
        await dispatch(verifyEmail(token)).unwrap();
        setVerificationStatus('success');
        toast.success('Email verified successfully!');
      } catch (err) {
        setVerificationStatus('error');
        toast.error(err || 'Email verification failed');
      }
    };

    verify();
  }, [token, dispatch]);

  if (verificationStatus === 'verifying') {
    return (
      <MainLayout>
        <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4">
            <Loader size="lg" message="Verifying your email..." />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (verificationStatus === 'success') {
    return (
      <MainLayout>
        <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full text-center space-y-6 p-8 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="mx-auto w-20 h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center"
            >
              <HiCheckCircle
                className="text-green-600 dark:text-green-400"
                size={48}
              />
            </motion.div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Email Verified!
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Your email has been successfully verified. You can now access
                all features of the platform.
              </p>
            </div>
            <Link to="/login">
              <Button variant="primary" size="lg" fullWidth>
                Continue to Login
                <HiArrowRight className="ml-2" size={20} />
              </Button>
            </Link>
          </motion.div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6 p-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="mx-auto w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center"
          >
            <HiXCircle className="text-red-600 dark:text-red-400" size={48} />
          </motion.div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Verification Failed
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {error ||
                'The verification link is invalid or has expired. Please request a new verification email.'}
            </p>
          </div>
          <div className="space-y-3">
            <Link to="/login">
              <Button variant="outline" fullWidth>
                Go to Login
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" fullWidth>
                Create New Account
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default VerifyEmail;

