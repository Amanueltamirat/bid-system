import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BuildingOfficeIcon, UserIcon, LockClosedIcon,
  CheckCircleIcon, ArrowRightIcon, ArrowLeftIcon,
  EnvelopeIcon, PhoneIcon, MapPinIcon, EyeIcon, EyeSlashIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

// const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BidderSignup = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    // Step 1 — Company
    companyName: '',
    registrationNumber: '',
    taxId: '',
    type: 'MANUFACTURER',
    // Step 2 — Contact
    contactInfo: {
      address: { street: '', city: '', state: '', country: '', postalCode: '' },
      phone: '',
      website: '',
    },
    primaryContact: {
      name: '',
      position: '',
      email: '',
      phone: '',
    },
    // Step 3 — Login
    password: '',
    confirmPassword: '',
  });

  const signupMutation = useMutation(
    async (payload) => {
      const res = await axios.post(`${API_URL}/api/auth/bidder-signup`, payload);
      return res.data;
    },
    {
      onSuccess: () => {
        setSubmitted(true);
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Registration failed');
      },
    }
  );

  const update = (path, value) => {
    setForm((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let ref = next;
      for (let i = 0; i < keys.length - 1; i++) ref = ref[keys[i]];
      ref[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const nextStep = () => {
    if (step === 1) {
      if (!form.companyName.trim()) return toast.error('Company name is required');
      if (!form.registrationNumber.trim()) return toast.error('Registration number is required');
    }
    if (step === 2) {
      if (!form.primaryContact.name.trim()) return toast.error('Contact name is required');
      if (!form.primaryContact.email.trim()) return toast.error('Contact email is required');
      if (!/^\S+@\S+\.\S+$/.test(form.primaryContact.email)) return toast.error('Invalid email');
    }
    setStep((s) => s + 1);
  };

  const handleSubmit = () => {
    if (!form.password || form.password.length < 8) {
      return toast.error('Password must be at least 8 characters');
    }
    if (form.password !== form.confirmPassword) {
      return toast.error('Passwords do not match');
    }

    const payload = {
      companyName: form.companyName,
      registrationNumber: form.registrationNumber,
      taxId: form.taxId,
      type: form.type,
      contactInfo: form.contactInfo,
      primaryContact: form.primaryContact,
      password: form.password,
      categories: [],
      financialInfo: {},
    };

    signupMutation.mutate(payload);
  };

  /* ── Success Screen ── */
  if (submitted) {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg w-full bg-white rounded-2xl shadow-xl p-8 text-center"
        >
          <div className="inline-flex p-4 bg-green-100 rounded-full mb-4">
            <CheckCircleIcon className="h-12 w-12 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Application Submitted!
          </h1>
          <p className="text-gray-600 mb-6">
            Thank you for registering <strong>{form.companyName}</strong>.
            Your application is now under review by our procurement team.
          </p>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-sm text-blue-900 font-medium mb-2">What happens next?</p>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>Our team reviews your application</li>
              <li>You'll receive an email at <strong>{form.primaryContact.email}</strong></li>
              <li>Once approved, log in with your email and password</li>
            </ul>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Go to Login
            <ArrowRightIcon className="h-4 w-4 ml-2" />
          </Link>
        </motion.div>
      </div>
    );
  }

  const steps = ['Company', 'Contact', 'Account'];

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-linear-to-r from-blue-600 to-purple-600 rounded-2xl mb-4">
            <BuildingOfficeIcon className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Become a Bidder</h1>
          <p className="text-gray-600 mt-2">Register your company to bid on hospital tenders</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((label, i) => {
            const num = i + 1;
            const isActive = step === num;
            const isDone = step > num;
            return (
              <React.Fragment key={label}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                      isDone
                        ? 'bg-green-500 text-white'
                        : isActive
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {isDone ? <CheckCircleIcon className="h-6 w-6" /> : num}
                  </div>
                  <span className={`mt-2 text-xs font-medium ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                    {label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`w-16 md:w-24 h-1 mx-2 rounded ${isDone ? 'bg-green-500' : 'bg-gray-200'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <AnimatePresence mode="wait">
            {/* ── Step 1: Company ── */}
            {step === 1 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <h2 className="text-lg font-semibold flex items-center">
                  <BuildingOfficeIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Company Information
                </h2>

                <div>
                  <label className="block text-sm font-medium mb-1">Company Name *</label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => update('companyName', e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Medtronic Inc."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Registration Number *</label>
                    <input
                      type="text"
                      value={form.registrationNumber}
                      onChange={(e) => update('registrationNumber', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., MED-2024-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Tax ID</label>
                    <input
                      type="text"
                      value={form.taxId}
                      onChange={(e) => update('taxId', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Bidder Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => update('type', e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MANUFACTURER">Manufacturer</option>
                    <option value="DISTRIBUTOR">Distributor</option>
                    <option value="IMPORTER">Importer</option>
                    <option value="SERVICE_PROVIDER">Service Provider</option>
                    <option value="WHOLESALER">Wholesaler</option>
                  </select>
                </div>
              </motion.div>
            )}

            {/* ── Step 2: Contact ── */}
            {step === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <h2 className="text-lg font-semibold flex items-center">
                  <UserIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Primary Contact
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={form.primaryContact.name}
                      onChange={(e) => update('primaryContact.name', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Position</label>
                    <input
                      type="text"
                      value={form.primaryContact.position}
                      onChange={(e) => update('primaryContact.position', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      <EnvelopeIcon className="h-4 w-4 inline mr-1 text-gray-400" />
                      Email * <span className="text-xs text-gray-500">(used for login)</span>
                    </label>
                    <input
                      type="email"
                      value={form.primaryContact.email}
                      onChange={(e) => update('primaryContact.email', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      <PhoneIcon className="h-4 w-4 inline mr-1 text-gray-400" />
                      Phone
                    </label>
                    <input
                      type="text"
                      value={form.primaryContact.phone}
                      onChange={(e) => update('primaryContact.phone', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-gray-700 pt-2">Company Address</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">
                      <MapPinIcon className="h-4 w-4 inline mr-1 text-gray-400" />
                      Street
                    </label>
                    <input
                      type="text"
                      value={form.contactInfo.address.street}
                      onChange={(e) => update('contactInfo.address.street', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">City</label>
                    <input
                      type="text"
                      value={form.contactInfo.address.city}
                      onChange={(e) => update('contactInfo.address.city', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Country</label>
                    <input
                      type="text"
                      value={form.contactInfo.address.country}
                      onChange={(e) => update('contactInfo.address.country', e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── Step 3: Login Account ── */}
            {step === 3 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <h2 className="text-lg font-semibold flex items-center">
                  <LockClosedIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Create Your Login
                </h2>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                  <p className="text-blue-800">
                    You'll use <strong>{form.primaryContact.email || 'your email'}</strong> to log in once approved.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Password * (min 8 characters)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => update('password', e.target.value)}
                      className="w-full px-4 py-2.5 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Confirm Password *</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={(e) => update('confirmPassword', e.target.value)}
                      className="w-full px-4 py-2.5 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showConfirm ? (
                        <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                  ⚠️ Your account will be reviewed by our procurement team before activation.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => (step === 1 ? navigate('/login') : setStep((s) => s - 1))}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-1" />
              {step === 1 ? 'Back to Login' : 'Previous'}
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center font-medium"
              >
                Next
                <ArrowRightIcon className="h-4 w-4 ml-1" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={signupMutation.isLoading}
                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center font-medium"
              >
                {signupMutation.isLoading ? 'Submitting...' : 'Submit Application'}
                <CheckCircleIcon className="h-4 w-4 ml-1" />
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already approved?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-medium">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default BidderSignup;