import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  HiUser,
  HiMail,
  HiLockClosed,
  HiPhone,
  HiOfficeBuilding,
  HiDocumentText,
  HiPhotograph,
  HiCheckCircle,
  HiArrowRight,
  HiArrowLeft,
} from "react-icons/hi";
import MainLayout from "../../components/layout/MainLayout";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import PasswordStrength from "../../components/common/PasswordStrength";
import { API_URL } from "../../config";
import { getDefaultRedirectPath } from "../../utils/authRedirect";

const COUNTRY_CODES = [
  "+1",
  "+44",
  "+91",
  "+81",
  "+86",
  "+49",
  "+33",
  "+39",
  "+34",
  "+61",
  "+971",
  "+966",
];

const step1Schema = yup.object({
  name: yup.string().min(2).max(100).required("Full name is required"),
  email: yup
    .string()
    .email("Valid email required")
    .required("Email is required"),
  phone: yup.string().required("Phone is required"),
  countryCode: yup.string().default("+1"),
  password: yup.string().min(6).required("Password is required"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password")], "Passwords must match")
    .required("Confirm password"),
});

const steps = [
  { id: 1, title: "Personal Information", icon: HiUser },
  { id: 2, title: "Verify Email (OTP)", icon: HiMail },
  { id: 3, title: "Business Information", icon: HiOfficeBuilding },
  { id: 4, title: "Business Documents", icon: HiDocumentText },
  { id: 5, title: "Store & Terms", icon: HiPhotograph },
];

export default function VendorRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [vendorToken, setVendorToken] = useState(null);
  const [step1Email, setStep1Email] = useState("");
  const [step1Phone, setStep1Phone] = useState("");
  const [step1CountryCode, setStep1CountryCode] = useState("+1");
  const [otp, setOtp] = useState("");

  const form1 = useForm({
    resolver: yupResolver(step1Schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      countryCode: "+1",
      password: "",
      confirmPassword: "",
    },
  });

  const form3 = useForm({
    defaultValues: {
      businessName: "",
      businessType: "",
      businessEmail: "",
      businessDescription: "",
      businessRegistrationNumber: "",
      taxId: "",
      yearOfEstablishment: "",
      address: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
    },
  });

  const form4 = useForm({
    defaultValues: {
      registrationCertificate: "",
      taxDocument: "",
      idProof: "",
      accountName: "",
      bankName: "",
      accountNumberLast4: "",
      routingCode: "",
      currency: "USD",
      documentUrl: "",
    },
  });

  const form5 = useForm({
    defaultValues: {
      logo: "",
      banner: "",
      specialization: "",
      shippingPolicy: "",
      returnRefundPolicy: "",
      platformAgreement: false,
      privacyPolicy: false,
      commissionAgreement: false,
    },
  });

  const api = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(vendorToken && { Authorization: `Bearer ${vendorToken}` }),
        ...options.headers,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Request failed");
    return data;
  };

  const submitStep1 = async (data) => {
    setLoading(true);
    try {
      const result = await api(`${API_URL}/auth/vendor/register`, {
        method: "POST",
        body: JSON.stringify({
          step: 1,
          name: data.name,
          email: data.email,
          phone: data.phone,
          countryCode: data.countryCode,
          password: data.password,
        }),
      });
      setStep1Email(data.email);
      setStep1Phone(data.phone);
      setStep1CountryCode(data.countryCode || "+1");
      setStep(2);
      toast.success("OTP sent to your email.");
    } catch (err) {
      toast.error(err.message || "Step 1 failed");
    } finally {
      setLoading(false);
    }
  };

  const submitStep2 = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error("Enter 6-digit OTP");
      return;
    }
    setLoading(true);
    try {
      const result = await api(`${API_URL}/auth/vendor/register`, {
        method: "POST",
        body: JSON.stringify({ step: 2, email: step1Email, otp }),
      });
      setVendorToken(result.data?.token);
      setStep(3);
      toast.success("Email verified.");
    } catch (err) {
      toast.error(err.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const submitStep3 = async (data) => {
    setLoading(true);
    try {
      await api(`${API_URL}/auth/vendor/register`, {
        method: "POST",
        body: JSON.stringify({
          step: 3,
          ...data,
          businessEmail: data.businessEmail || step1Email,
          phone: data.phone || step1Phone,
          countryCode: data.countryCode || step1CountryCode,
        }),
      });
      setStep(4);
      toast.success("Business info saved.");
    } catch (err) {
      toast.error(err.message || "Step 3 failed");
    } finally {
      setLoading(false);
    }
  };

  const submitStep4 = async (data) => {
    setLoading(true);
    try {
      await api(`${API_URL}/auth/vendor/register`, {
        method: "POST",
        body: JSON.stringify({
          step: 4,
          businessDocuments: {
            registrationCertificate: data.registrationCertificate || undefined,
            taxDocument: data.taxDocument || undefined,
            idProof: data.idProof || undefined,
          },
          bankDetails: {
            accountName: data.accountName || undefined,
            bankName: data.bankName || undefined,
            accountNumberLast4: data.accountNumberLast4 || undefined,
            routingCode: data.routingCode || undefined,
            currency: data.currency || "USD",
            documentUrl: data.documentUrl || undefined,
          },
        }),
      });
      setStep(5);
      toast.success("Documents saved.");
    } catch (err) {
      toast.error(err.message || "Step 4 failed");
    } finally {
      setLoading(false);
    }
  };

  const submitStep5 = async (data) => {
    if (
      !data.platformAgreement ||
      !data.privacyPolicy ||
      !data.commissionAgreement
    ) {
      toast.error("Please accept all three agreements.");
      return;
    }
    setLoading(true);
    try {
      const result = await api(`${API_URL}/auth/vendor/register`, {
        method: "POST",
        body: JSON.stringify({
          step: 5,
          logo: data.logo,
          banner: data.banner,
          specialization: data.specialization,
          shippingPolicy: data.shippingPolicy,
          returnRefundPolicy: data.returnRefundPolicy,
          termsAccepted: {
            platformAgreement: data.platformAgreement,
            privacyPolicy: data.privacyPolicy,
            commissionAgreement: data.commissionAgreement,
          },
        }),
      });
      const token = result.data?.token;
      const user = result.data?.user;
      if (token && user) {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        toast.success("Vendor registration complete. Pending admin approval.");
        navigate(getDefaultRedirectPath(user.role, "/vendor/dashboard"), {
          replace: true,
        });
      } else {
        toast.success("Registration complete.");
        navigate("/vendor/dashboard", { replace: true });
      }
    } catch (err) {
      toast.error(err.message || "Step 5 failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Vendor Registration
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Complete all 5 steps to register as a vendor.
            </p>
          </div>

          {/* Step indicator */}
          <div className="flex justify-between mb-8 gap-1">
            {steps.map((s, i) => (
              <div
                key={s.id}
                className={`flex-1 flex flex-col items-center p-2 rounded-lg ${
                  step >= s.id
                    ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-500"
                }`}
              >
                <s.icon className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium hidden sm:inline">
                  {s.title}
                </span>
                <span className="text-xs">Step {s.id}</span>
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  1. Personal Information
                </h2>
                <form
                  onSubmit={form1.handleSubmit(submitStep1)}
                  className="space-y-4"
                >
                  <Input
                    label="Full Name"
                    placeholder="John Doe"
                    error={form1.formState.errors.name?.message}
                    {...form1.register("name")}
                  />
                  <Input
                    label="Email"
                    type="email"
                    placeholder="you@example.com"
                    error={form1.formState.errors.email?.message}
                    {...form1.register("email")}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Country
                      </label>
                      <select
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                        {...form1.register("countryCode")}
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <Input
                        label="Phone Number"
                        placeholder="1234567890"
                        error={form1.formState.errors.phone?.message}
                        {...form1.register("phone")}
                      />
                    </div>
                  </div>
                  <div>
                    <Input
                      label="Password"
                      type="password"
                      placeholder="Min 6 characters"
                      error={form1.formState.errors.password?.message}
                      {...form1.register("password")}
                    />
                    <PasswordStrength password={form1.watch("password")} />
                  </div>
                  <Input
                    label="Confirm Password"
                    type="password"
                    placeholder="Confirm password"
                    error={form1.formState.errors.confirmPassword?.message}
                    {...form1.register("confirmPassword")}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={loading}
                  >
                    Continue – Send OTP
                  </Button>
                </form>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  2. Verify Email (OTP)
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  We sent a 6-digit code to <strong>{step1Email}</strong>. Enter
                  it below.
                </p>
                <form onSubmit={submitStep2} className="space-y-4">
                  <Input
                    label="Verification code"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    maxLength={6}
                    autoComplete="one-time-code"
                  />
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(1)}
                    >
                      Back
                    </Button>
                    <Button type="submit" variant="primary" loading={loading}>
                      Verify & Continue
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  3. Business Information
                </h2>
                <form
                  onSubmit={form3.handleSubmit(submitStep3)}
                  className="space-y-4"
                >
                  <Input
                    label="Business / Store Name"
                    placeholder="My Store LLC"
                    required
                    {...form3.register("businessName")}
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Business Type
                    </label>
                    <select
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                      {...form3.register("businessType")}
                    >
                      <option value="">Select</option>
                      <option value="sole_proprietorship">
                        Sole Proprietorship
                      </option>
                      <option value="llc">LLC</option>
                      <option value="corporation">Corporation</option>
                      <option value="partnership">Partnership</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <Input
                    label="Business Email"
                    type="email"
                    placeholder="business@example.com"
                    {...form3.register("businessEmail")}
                  />
                  <Input
                    label="Business Registration Number / Tax ID"
                    placeholder="Optional"
                    {...form3.register("businessRegistrationNumber")}
                  />
                  <Input
                    label="Tax ID"
                    placeholder="Optional"
                    {...form3.register("taxId")}
                  />
                  <Input
                    label="Year of Establishment"
                    type="number"
                    placeholder="2020"
                    {...form3.register("yearOfEstablishment")}
                  />
                  <Input
                    label="Business Description"
                    placeholder="Short description"
                    {...form3.register("businessDescription")}
                  />
                  <Input
                    label="Address"
                    required
                    {...form3.register("address")}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="City" required {...form3.register("city")} />
                    <Input
                      label="State"
                      required
                      {...form3.register("state")}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Country"
                      required
                      {...form3.register("country")}
                    />
                    <Input
                      label="Postal Code"
                      required
                      {...form3.register("postalCode")}
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(2)}
                    >
                      Back
                    </Button>
                    <Button type="submit" variant="primary" loading={loading}>
                      Continue
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  4. Business Documents & Bank Details
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Upload documents via the upload API and paste the returned
                  URLs below, or leave blank to add later.
                </p>
                <form
                  onSubmit={form4.handleSubmit(submitStep4)}
                  className="space-y-4"
                >
                  <Input
                    label="Business Registration Certificate (URL)"
                    placeholder="https://..."
                    {...form4.register("registrationCertificate")}
                  />
                  <Input
                    label="Tax Identification Document (URL)"
                    placeholder="https://..."
                    {...form4.register("taxDocument")}
                  />
                  <Input
                    label="ID Proof – Passport/Driver's License (URL)"
                    placeholder="https://..."
                    {...form4.register("idProof")}
                  />
                  <hr className="border-gray-200 dark:border-gray-700" />
                  <Input
                    label="Bank Account Name"
                    {...form4.register("accountName")}
                  />
                  <Input label="Bank Name" {...form4.register("bankName")} />
                  <Input
                    label="Account Number (last 4 digits)"
                    placeholder="1234"
                    maxLength={4}
                    {...form4.register("accountNumberLast4")}
                  />
                  <Input
                    label="Routing / SWIFT code"
                    {...form4.register("routingCode")}
                  />
                  <Input
                    label="Bank Document URL (optional)"
                    placeholder="https://..."
                    {...form4.register("documentUrl")}
                  />
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(3)}
                    >
                      Back
                    </Button>
                    <Button type="submit" variant="primary" loading={loading}>
                      Continue
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  5. Store Details & Terms
                </h2>
                <form
                  onSubmit={form5.handleSubmit(submitStep5)}
                  className="space-y-4"
                >
                  <Input
                    label="Store Logo (URL)"
                    placeholder="https://..."
                    {...form5.register("logo")}
                  />
                  <Input
                    label="Store Banner (URL)"
                    placeholder="https://..."
                    {...form5.register("banner")}
                  />
                  <Input
                    label="Category / Specialization"
                    placeholder="e.g. Electronics, Fashion"
                    {...form5.register("specialization")}
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Shipping Policy
                    </label>
                    <textarea
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 min-h-[100px]"
                      placeholder="Describe your shipping policy..."
                      {...form5.register("shippingPolicy")}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Return / Refund Policy
                    </label>
                    <textarea
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 min-h-[100px]"
                      placeholder="Describe your return policy..."
                      {...form5.register("returnRefundPolicy")}
                    />
                  </div>
                  <hr className="border-gray-200 dark:border-gray-700" />
                  <div className="space-y-3">
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        {...form5.register("platformAgreement")}
                      />
                      <span className="text-sm">
                        I accept the{" "}
                        <Link
                          to="/terms"
                          className="text-blue-600 dark:text-blue-400"
                        >
                          Platform Agreement
                        </Link>
                      </span>
                    </label>
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        {...form5.register("privacyPolicy")}
                      />
                      <span className="text-sm">
                        I accept the{" "}
                        <Link
                          to="/privacy"
                          className="text-blue-600 dark:text-blue-400"
                        >
                          Privacy Policy
                        </Link>
                      </span>
                    </label>
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        {...form5.register("commissionAgreement")}
                      />
                      <span className="text-sm">
                        I accept the Commission Agreement
                      </span>
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(4)}
                    >
                      Back
                    </Button>
                    <Button type="submit" variant="primary" loading={loading}>
                      Complete Registration
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-600 dark:text-blue-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
