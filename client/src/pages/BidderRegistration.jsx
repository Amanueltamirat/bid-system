import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  BuildingOfficeIcon,
  UserIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  DocumentArrowUpIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingOverlay from '../components/LoadingOverlay';
import DocumentUploader, { DOC_TYPES } from '../components/DocumentUploader';
import { API_URL } from '../contexts/AuthContext';

const BidderRegistration = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);

  /* ✅ Documents state */
  const [documents, setDocuments] = useState([]);       // array of File objects
  const [docTypes, setDocTypes] = useState({});          // { [index]: 'ISO_CERT' }

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      type: 'MANUFACTURER',
      contactInfo: { country: 'USA' },
      certifications: [],
      categories: [],
    },
  });

  /* ── Register mutation (multipart-aware) ── */
  const registerMutation = useMutation(
    async (payload) => {
      const isFormData = payload instanceof FormData;
      const res = await axios.post(`${API_URL}/api/bidders`, payload, {
        headers: {
          'Content-Type': isFormData ? 'multipart/form-data' : 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      return res.data;
    },
    {
      onSuccess: (data) => {
        toast.success(
          `Bidder registered${data.documentCount ? ` with ${data.documentCount} document(s)` : ''}!`
        );
        navigate(`/bidders/${data.data._id}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to register bidder');
      },
    }
  );

  /* ── Submit handler: builds FormData if docs exist ── */
  const onSubmit = (data) => {
    // Format certifications
    if (data.certifications && Array.isArray(data.certifications)) {
      data.certifications = data.certifications.map((cert) => ({
        type: cert,
        number: '',
        issuedBy: '',
        issueDate: null,
        expiryDate: null,
        verified: false,
      }));
    }

    // Send with documents (multipart) or JSON
    if (documents.length > 0) {
      const fd = new FormData();
      fd.append('tenderData', JSON.stringify(data)); // keep consistent naming
      // Flatten fields for backend parsing
      Object.entries(data).forEach(([key, value]) => {
        if (typeof value === 'object' && value !== null) {
          fd.append(key, JSON.stringify(value));
        } else {
          fd.append(key, value);
        }
      });

      // Attach files
      documents.forEach((file, idx) => {
        fd.append('documents', file);
        fd.append(`documentTypes[${idx}]`, docTypes[idx] || 'OTHER');
      });

      registerMutation.mutate(fd);
    } else {
      registerMutation.mutate(data);
    }
  };

  const bidderTypes = [
    { value: 'MANUFACTURER', label: 'Manufacturer' },
    { value: 'DISTRIBUTOR', label: 'Distributor' },
    { value: 'IMPORTER', label: 'Importer' },
    { value: 'SERVICE_PROVIDER', label: 'Service Provider' },
    { value: 'WHOLESALER', label: 'Wholesaler' },
  ];

  const categories = [
    'MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY',
    'IMPLANT', 'DIAGNOSTIC', 'CONSUMABLE', 'EQUIPMENT',
  ];

  /* ✅ 5 steps now */
  const steps = [
    'Company Information',
    'Contact Details',
    'Certifications & Financials',
    'Documents',          // 👈 NEW
    'Review & Submit',
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <LoadingOverlay visible={registerMutation.isLoading} />

      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/bidders')}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Register New Bidder</h1>
                <p className="text-sm text-gray-500">
                  Step {currentStep} of {steps.length}
                </p>
              </div>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                        currentStep > index + 1
                          ? 'bg-green-500 text-white'
                          : currentStep === index + 1
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {currentStep > index + 1 ? (
                        <CheckCircleIcon className="h-5 w-5" />
                      ) : (
                        <span>{index + 1}</span>
                      )}
                    </div>
                    <span className="mt-1 text-xs text-gray-500 text-center">
                      {step}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 ${
                        currentStep > index + 1 ? 'bg-green-500' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* ── STEP 1: Company Info ── */}
          {currentStep === 1 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <BuildingOfficeIcon className="h-6 w-6 mr-2 text-blue-600" />
                Company Information
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register('companyName', { required: 'Company name is required' })}
                    type="text"
                    placeholder="e.g., Medtronic Inc."
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  {errors.companyName && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.companyName.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Registration Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('registrationNumber', {
                        required: 'Registration number is required',
                      })}
                      type="text"
                      placeholder="e.g., MED-2024-001"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tax ID
                    </label>
                    <input
                      {...register('taxId')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bidder Type
                    </label>
                    <select
                      {...register('type')}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      {bidderTypes.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Years in Business
                    </label>
                    <input
                      {...register('performanceHistory.yearsInBusiness')}
                      type="number"
                      min="0"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Categories
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <label
                        key={cat}
                        className="flex items-center p-2 border rounded-lg cursor-pointer hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          value={cat}
                          {...register('categories')}
                          className="rounded border-gray-300 text-blue-600 mr-2"
                        />
                        <span className="text-sm">{cat.replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STEP 2: Contact ── */}
          {currentStep === 2 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <UserIcon className="h-6 w-6 mr-2 text-blue-600" />
                Contact Details
              </h2>

              <div className="space-y-6">
                <h3 className="font-medium text-gray-900">Primary Contact Person</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('primaryContact.name', {
                        required: 'Contact name is required',
                      })}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Position
                    </label>
                    <input
                      {...register('primaryContact.position')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('primaryContact.email', {
                        required: 'Email is required',
                      })}
                      type="email"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone
                    </label>
                    <input
                      {...register('primaryContact.phone')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <h3 className="font-medium text-gray-900 pt-4">Company Address</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Street Address
                    </label>
                    <input
                      {...register('contactInfo.address.street')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City
                    </label>
                    <input
                      {...register('contactInfo.address.city')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State/Province
                    </label>
                    <input
                      {...register('contactInfo.address.state')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('contactInfo.country', {
                        required: 'Country is required',
                      })}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Postal Code
                    </label>
                    <input
                      {...register('contactInfo.address.postalCode')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Phone
                    </label>
                    <input
                      {...register('contactInfo.phone')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company Email
                    </label>
                    <input
                      {...register('contactInfo.email')}
                      type="email"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Website
                    </label>
                    <input
                      {...register('contactInfo.website')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STEP 3: Certifications & Financials ── */}
          {currentStep === 3 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <ShieldCheckIcon className="h-6 w-6 mr-2 text-blue-600" />
                Certifications & Financial Information
              </h2>

              <div className="space-y-6">
                <h3 className="font-medium text-gray-900">Financial Information</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Annual Turnover (USD)
                    </label>
                    <input
                      {...register('financialInfo.annualTurnover')}
                      type="number"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Credit Rating
                    </label>
                    <select
                      {...register('financialInfo.creditRating')}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="">Select Rating</option>
                      {['AAA', 'AA+', 'AA', 'A+', 'A', 'BBB'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Name
                    </label>
                    <input
                      {...register('financialInfo.bankName')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Guarantee Available?
                    </label>
                    <select
                      {...register('financialInfo.bankGuaranteeAvailable')}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="">Select</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                </div>

                <h3 className="font-medium text-gray-900 pt-4">Certifications Held</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-2">
                    {['ISO_13485', 'ISO_9001', 'FDA_REGISTRATION', 'CE_MARK', 'GMP'].map((cert) => (
                      <label
                        key={cert}
                        className="flex items-center p-2 border rounded-lg cursor-pointer hover:bg-white"
                      >
                        <input
                          type="checkbox"
                          value={cert}
                          {...register('certifications')}
                          className="rounded border-gray-300 text-blue-600 mr-2"
                        />
                        <span className="text-sm">{cert.replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STEP 4: DOCUMENTS (NEW) ── */}
          {currentStep === 4 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <DocumentArrowUpIcon className="h-6 w-6 mr-2 text-blue-600" />
                Upload Documents
              </h2>

              <p className="text-sm text-gray-600 mb-6">
                Upload business license, certifications, and other supporting
                documents. Admin can add more later from the bidder page.
              </p>

              <DocumentUploader
                mode="signup"
                pending={documents}
                onPendingChange={setDocuments}
              />

              {documents.length > 0 && (
                <div className="mt-6 space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    Assign a type to each file (optional):
                  </p>
                  {documents.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-2 bg-gray-50 rounded border"
                    >
                      <span className="text-sm truncate flex-1">{f.name}</span>
                      <select
                        value={docTypes[i] || 'OTHER'}
                        onChange={(e) =>
                          setDocTypes({ ...docTypes, [i]: e.target.value })
                        }
                        className="text-sm border rounded px-2 py-1"
                      >
                        {DOC_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── STEP 5: Review & Submit ── */}
          {currentStep === 5 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <h2 className="text-lg font-semibold mb-6">Review & Submit</h2>

              <div className="space-y-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-medium text-blue-900 mb-2">Company Details</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><span className="text-gray-500">Name:</span> {watch('companyName') || '-'}</p>
                    <p><span className="text-gray-500">Type:</span> {watch('type')}</p>
                    <p><span className="text-gray-500">Registration:</span> {watch('registrationNumber') || '-'}</p>
                    <p><span className="text-gray-500">Tax ID:</span> {watch('taxId') || '-'}</p>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="font-medium text-green-900 mb-2">Contact Information</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><span className="text-gray-500">Contact:</span> {watch('primaryContact.name') || '-'}</p>
                    <p><span className="text-gray-500">Email:</span> {watch('primaryContact.email') || '-'}</p>
                    <p><span className="text-gray-500">Phone:</span> {watch('primaryContact.phone') || '-'}</p>
                    <p><span className="text-gray-500">Country:</span> {watch('contactInfo.country') || '-'}</p>
                  </div>
                </div>

                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="font-medium text-purple-900 mb-2">Financial</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><span className="text-gray-500">Turnover:</span> ${watch('financialInfo.annualTurnover')?.toLocaleString() || '0'}</p>
                    <p><span className="text-gray-500">Rating:</span> {watch('financialInfo.creditRating') || '-'}</p>
                  </div>
                </div>

                {/* Documents summary */}
                <div className="bg-amber-50 rounded-lg p-4">
                  <h3 className="font-medium text-amber-900 mb-2">
                    Documents ({documents.length})
                  </h3>
                  {documents.length === 0 ? (
                    <p className="text-sm text-gray-500 italic">
                      No documents attached.
                    </p>
                  ) : (
                    <ul className="text-sm space-y-1">
                      {documents.map((f, i) => (
                        <li key={i} className="flex justify-between">
                          <span className="truncate">{f.name}</span>
                          <span className="text-gray-500 ml-2">
                            {docTypes[i]?.replace(/_/g, ' ') || 'Other'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Navigation ── */}
          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
              className={`px-6 py-2 border rounded-lg hover:bg-gray-50 ${
                currentStep === 1 ? 'invisible' : ''
              }`}
            >
              Previous
            </button>

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => Math.min(5, s + 1))}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={registerMutation.isLoading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {registerMutation.isLoading ? 'Registering...' : 'Register Bidder'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default BidderRegistration;