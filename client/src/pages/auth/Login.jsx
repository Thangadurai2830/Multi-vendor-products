import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiMail, HiLockClosed, HiEye, HiEyeOff } from "react-icons/hi";
import { FaGoogle, FaFacebook } from "react-icons/fa";
import MainLayout from "../../components/layout/MainLayout";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import {
  loginUser,
  mfaVerifyLogin,
  clearError,
} from "../../store/slices/authSlice";
import { getDefaultRedirectPath } from "../../utils/authRedirect";

const loginSchema = yup.object({
  email: yup
    .string()
    .email("Please enter a valid email")
    .required("Email is required"),
  password: yup.string().required("Password is required"),
});

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isLoading,
    error,
    isAuthenticated,
    role,
    mfaRequired,
    mfaToken,
    mfaMethod,
  } = useSelector((state) => state.auth);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [mfaCode, setMfaCode] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
  });

  // Redirect if already authenticated (by role: admin → admin dashboard, vendor → vendor dashboard, customer → home or "from")
  useEffect(() => {
    if (isAuthenticated && role) {
      const from = location.state?.from?.pathname;
      const path = getDefaultRedirectPath(role, from);
      navigate(path, { replace: true });
    }
  }, [isAuthenticated, role, navigate, location]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const onSubmit = async (data) => {
    try {
      const result = await dispatch(
        loginUser({ ...data, rememberMe }),
      ).unwrap();
      if (result.requiresMfa) {
        toast.success(
          "Enter the verification code sent to your " +
            (mfaMethod === "email" ? "email" : "phone"),
        );
        return;
      }
      toast.success("Login successful!");
      const from = location.state?.from?.pathname;
      const path = getDefaultRedirectPath(result.user?.role, from);
      navigate(path, { replace: true });
    } catch (err) {
      toast.error(err || "Login failed. Please check your credentials.");
    }
  };

  const onMfaSubmit = async (e) => {
    e.preventDefault();
    if (!mfaToken || !mfaCode.trim()) {
      toast.error("Please enter the verification code.");
      return;
    }
    try {
      const result = await dispatch(
        mfaVerifyLogin({ mfaToken, code: mfaCode.trim() }),
      ).unwrap();
      toast.success("Login successful!");
      const from = location.state?.from?.pathname;
      const path = getDefaultRedirectPath(result.user?.role, from);
      navigate(path, { replace: true });
    } catch (err) {
      toast.error(err || "Invalid verification code.");
    }
  };

  const handleSocialLogin = (provider) => {
    toast.info(`${provider} login coming soon!`);
    // Implement social login here
  };

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-md w-full space-y-8"
        >
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Or{" "}
              <Link
                to="/register"
                className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                create a new account
              </Link>
              {" · "}
              <Link
                to="/vendor/register"
                className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                Vendor register
              </Link>
            </p>
          </div>

          {/* Multi-Factor Authentication step (when MFA required after password) */}
          {mfaRequired ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Multi-Factor Authentication
                </h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Enter the verification code sent via{" "}
                  {mfaMethod === "email"
                    ? "email"
                    : mfaMethod === "sms"
                      ? "SMS"
                      : "authenticator app"}
                  .
                </p>
              </div>
              <form onSubmit={onMfaSubmit} className="space-y-4">
                {error && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}
                <Input
                  label="Verification code"
                  type="text"
                  placeholder="000000"
                  value={mfaCode}
                  onChange={(e) =>
                    setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  maxLength={6}
                  autoComplete="one-time-code"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={isLoading}
                >
                  Verify and sign in
                </Button>
              </form>
            </motion.div>
          ) : (
            <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                1. Email / Password Login
              </div>
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
                >
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {error}
                  </p>
                </motion.div>
              )}

              <div className="space-y-4">
                <Input
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  icon={<HiMail />}
                  error={errors.email?.message}
                  {...register("email")}
                />

                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    icon={<HiLockClosed />}
                    error={errors.password?.message}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? (
                      <HiEyeOff size={20} />
                    ) : (
                      <HiEye size={20} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                    Remember me (stay signed in for 90 days)
                  </span>
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isLoading}
              >
                Sign in
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300 dark:border-gray-700" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="text-sm font-medium text-gray-500 dark:text-gray-400 pt-2">
                3. Social Login (Optional)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("Google")}
                  icon={<FaGoogle />}
                  fullWidth
                >
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("Facebook")}
                  icon={<FaFacebook />}
                  fullWidth
                >
                  Facebook
                </Button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default Login;
