import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  HiMail,
  HiLockClosed,
  HiUser,
  HiEye,
  HiEyeOff,
  HiCheckCircle,
  HiShoppingBag,
  HiOfficeBuilding,
} from "react-icons/hi";
import { FaGoogle, FaFacebook } from "react-icons/fa";
import MainLayout from "../../components/layout/MainLayout";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import PasswordStrength from "../../components/common/PasswordStrength";
import Modal from "../../components/common/Modal";
import { registerUser, clearError } from "../../store/slices/authSlice";
import { getDefaultRedirectPath } from "../../utils/authRedirect";

const registerSchema = yup.object({
  name: yup
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters")
    .required("Name is required"),
  email: yup
    .string()
    .email("Please enter a valid email")
    .required("Email is required"),
  password: yup
    .string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password"), null], "Passwords must match")
    .required("Please confirm your password"),
  role: yup
    .string()
    .oneOf(["customer", "vendor"], "Invalid role")
    .default("customer"),
  acceptTerms: yup
    .boolean()
    .oneOf([true], "You must accept the terms and conditions"),
});

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const typeFromUrl = searchParams.get("type");
  const { isLoading, error, isAuthenticated, role } = useSelector(
    (state) => state.auth,
  );

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [password, setPassword] = useState("");

  const defaultRole = typeFromUrl === "vendor" ? "vendor" : "customer";

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      acceptTerms: false,
    },
  });

  const watchedRole = watch("role");
  const watchedPassword = watch("password");

  // When URL has ?type=vendor, redirect to full vendor registration
  useEffect(() => {
    if (typeFromUrl === "vendor") {
      navigate("/vendor/register", { replace: true });
    }
  }, [typeFromUrl, navigate]);

  // Redirect if already authenticated (by role: admin → admin dashboard, vendor → vendor dashboard, customer → home)
  useEffect(() => {
    if (isAuthenticated && role) {
      const path = getDefaultRedirectPath(role, "/");
      navigate(path, { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const onSubmit = async (data) => {
    try {
      const { confirmPassword, acceptTerms, ...userData } = data;
      await dispatch(registerUser(userData)).unwrap();
      setShowVerificationModal(true);
      toast.success(
        "Registration successful! Please check your email for verification.",
      );
    } catch (err) {
      toast.error(err || "Registration failed. Please try again.");
    }
  };

  const handleSocialRegister = (provider) => {
    toast.info(`${provider} registration coming soon!`);
    // Implement social registration here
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
              Create your account
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                Sign in
              </Link>
            </p>
          </div>

          {/* Role: Customer or Vendor */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              I want to
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  watchedRole === "customer"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <input
                  type="radio"
                  value="customer"
                  className="sr-only"
                  {...register("role")}
                />
                <HiShoppingBag size={22} />
                <span className="font-medium">Shop as Customer</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  navigate("/vendor/register", { replace: true });
                }}
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 cursor-pointer transition-all w-full ${
                  watchedRole === "vendor"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                    : "border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20"
                }`}
              >
                <HiOfficeBuilding size={22} />
                <span className="font-medium">Sell as Vendor</span>
              </button>
            </div>
            {watchedRole === "vendor" && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                You’ll complete the full vendor registration: personal info,
                email OTP, business details, documents, store & terms. Then wait
                for admin approval.
              </p>
            )}
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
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
                label="Full Name"
                type="text"
                placeholder="John Doe"
                icon={<HiUser />}
                error={errors.name?.message}
                {...register("name")}
              />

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
                  placeholder="Create a password"
                  icon={<HiLockClosed />}
                  error={errors.password?.message}
                  {...register("password")}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    register("password").onChange(e);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-9 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <HiEyeOff size={20} /> : <HiEye size={20} />}
                </button>
                {watchedPassword && (
                  <PasswordStrength password={watchedPassword} />
                )}
              </div>

              <div className="relative">
                <Input
                  label="Confirm Password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  icon={<HiLockClosed />}
                  error={errors.confirmPassword?.message}
                  {...register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-9 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showConfirmPassword ? (
                    <HiEyeOff size={20} />
                  ) : (
                    <HiEye size={20} />
                  )}
                </button>
              </div>

              <div>
                <label className="flex items-start">
                  <input
                    type="checkbox"
                    {...register("acceptTerms")}
                    className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                    I agree to the{" "}
                    <Link
                      to="/terms"
                      className="text-blue-600 hover:text-blue-500 dark:text-blue-400"
                    >
                      Terms and Conditions
                    </Link>{" "}
                    and{" "}
                    <Link
                      to="/privacy"
                      className="text-blue-600 hover:text-blue-500 dark:text-blue-400"
                    >
                      Privacy Policy
                    </Link>
                  </span>
                </label>
                {errors.acceptTerms && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.acceptTerms.message}
                  </p>
                )}
              </div>
            </div>

            <Button
              type={watchedRole === "vendor" ? "button" : "submit"}
              variant="primary"
              size="lg"
              fullWidth
              loading={isLoading}
              onClick={
                watchedRole === "vendor"
                  ? () => {
                      toast.success("Redirecting to vendor registration…");
                      navigate("/vendor/register", { replace: true });
                    }
                  : undefined
              }
            >
              {watchedRole === "vendor"
                ? "Continue to Vendor Registration"
                : "Create Account"}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300 dark:border-gray-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">
                  Or sign up with
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialRegister("Google")}
                icon={<FaGoogle />}
                fullWidth
              >
                Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialRegister("Facebook")}
                icon={<FaFacebook />}
                fullWidth
              >
                Facebook
              </Button>
            </div>
          </form>
        </motion.div>
      </div>

      {/* Email Verification Modal */}
      <Modal
        isOpen={showVerificationModal}
        onClose={() => {
          setShowVerificationModal(false);
          navigate("/login");
        }}
        title="Verify Your Email"
        showCloseButton={false}
      >
        <div className="text-center space-y-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center"
          >
            <HiCheckCircle
              className="text-green-600 dark:text-green-400"
              size={40}
            />
          </motion.div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Check Your Email
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              We've sent a verification link to your email address. Please click
              the link to verify your account.
            </p>
          </div>
          <Button
            onClick={() => {
              setShowVerificationModal(false);
              navigate("/login");
            }}
            variant="primary"
            fullWidth
          >
            Go to Login
          </Button>
        </div>
      </Modal>
    </MainLayout>
  );
};

export default Register;
