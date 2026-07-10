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
  EnvelopeIcon,
  PhoneIcon,
  GlobeAltIcon,
  MapPinIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingOverlay from '../components/LoadingOverlay';
import { API_URL } from '../contexts/AuthContext';

const BidderRegistration = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      type: 'MANUFACTURER',
      contactInfo: { country: 'USA' },
      certifications: [],
      categories: []
    }
  });

  const registerMutation = useMutation(
    async (data) => {
      const response = await axios.post(`${API_URL}/api/bidders`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Bidder registered successfully!');
        navigate(`/bidders/${data.data._id}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to register bidder');
      }
    }
  );

  const onSubmit = (data) => {

    if(data.certifications && Array.isArray(data.certifications)){
      data.certifications = data.certifications.map(cert =>({
        type: cert,
        number:'',
        issuedBy:'',
        issueDate:null,
        expiryDate:null,
        verfied:false
      }));
      
    }
    registerMutation.mutate(data);
  };

  const bidderTypes = [
    { value: 'MANUFACTURER', label: 'Manufacturer' },
    { value: 'DISTRIBUTOR', label: 'Distributor' },
    { value: 'IMPORTER', label: 'Importer' },
    { value: 'SERVICE_PROVIDER', label: 'Service Provider' },
    { value: 'WHOLESALER', label: 'Wholesaler' }
  ];

  const categories = [
    'MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY',
    'IMPLANT', 'DIAGNOSTIC', 'CONSUMABLE', 'EQUIPMENT'
  ];

  const steps = ['Company Information', 'Contact Details', 'Certifications & Financials', 'Review & Submit'];

  return (
    <div className="min-h-screen bg-gray-50">
      <LoadingOverlay visible={registerMutation.isLoading} />

      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/bidders')} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Register New Bidder</h1>
                <p className="text-sm text-gray-500">Step {currentStep} of {steps.length}</p>
              </div>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      currentStep > index + 1 ? 'bg-green-500 text-white' :
                      currentStep === index + 1 ? 'bg-blue-600 text-white' :
                      'bg-gray-200 text-gray-500'
                    }`}>
                      {currentStep > index + 1 ? <CheckCircleIcon className="h-5 w-5" /> : <span>{index + 1}</span>}
                    </div>
                    <span className="mt-1 text-xs text-gray-500">{step}</span>
                  </div>
                  {index < 3 && <div className={`flex-1 h-1 mx-2 ${currentStep > index + 1 ? 'bg-green-500' : 'bg-gray-200'}`} />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Step 1: Company Information */}
          {currentStep === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <BuildingOfficeIcon className="h-6 w-6 mr-2 text-blue-600" />
                Company Information
              </h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Company Name <span className="text-red-500">*</span></label>
                  <input {...register('companyName', { required: 'Company name is required' })} type="text" placeholder="e.g., Medtronic Inc." className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  {errors.companyName && <p className="mt-1 text-sm text-red-600">{errors.companyName.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Registration Number <span className="text-red-500">*</span></label>
                    <input {...register('registrationNumber', { required: 'Registration number is required' })} type="text" placeholder="e.g., MED-2024-001" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tax ID</label>
                    <input {...register('taxId')} type="text" placeholder="Tax identification number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bidder Type <span className="text-red-500">*</span></label>
                    <select {...register('type')} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                      {bidderTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Years in Business</label>
                    <input {...register('performanceHistory.yearsInBusiness')} type="number" min="0" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Product Categories</label>
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map(cat => (
                      <label key={cat} className="flex items-center p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input type="checkbox" value={cat} {...register('categories')} className="rounded border-gray-300 text-blue-600 mr-2" />
                        <span className="text-sm">{cat.replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 2: Contact Details */}
          {currentStep === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <UserIcon className="h-6 w-6 mr-2 text-blue-600" />
                Contact Details
              </h2>

              <div className="space-y-6">
                <h3 className="font-medium text-gray-900">Primary Contact Person</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name <span className="text-red-500">*</span></label>
                    <input {...register('primaryContact.name', { required: 'Contact name is required' })} type="text" placeholder="e.g., John Smith" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
                    <input {...register('primaryContact.position')} type="text" placeholder="e.g., Sales Director" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
                    <input {...register('primaryContact.email', { required: 'Email is required' })} type="email" placeholder="john@company.com" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input {...register('primaryContact.phone')} type="text" placeholder="+1-555-0123" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <h3 className="font-medium text-gray-900 pt-4">Company Address</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Street Address</label>
                    <input {...register('contactInfo.address.street')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                    <input {...register('contactInfo.address.city')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">State/Province</label>
                    <input {...register('contactInfo.address.state')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Country <span className="text-red-500">*</span></label>
                    <input {...register('contactInfo.country', { required: 'Country is required' })} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
                    <input {...register('contactInfo.address.postalCode')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input {...register('contactInfo.phone')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input {...register('contactInfo.email')} type="email" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                    <input {...register('contactInfo.website')} type="text" placeholder="www.company.com" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Certifications & Financials */}
          {currentStep === 3 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-6 flex items-center">
                <ShieldCheckIcon className="h-6 w-6 mr-2 text-blue-600" />
                Certifications & Financial Information
              </h2>

              <div className="space-y-6">
                <h3 className="font-medium text-gray-900">Financial Information</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Annual Turnover (USD)</label>
                    <input {...register('financialInfo.annualTurnover')} type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Credit Rating</label>
                    <select {...register('financialInfo.creditRating')} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select Rating</option>
                      <option value="AAA">AAA</option>
                      <option value="AA+">AA+</option>
                      <option value="AA">AA</option>
                      <option value="A+">A+</option>
                      <option value="A">A</option>
                      <option value="BBB">BBB</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                    <input {...register('financialInfo.bankName')} type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bank Guarantee Available?</label>
                    <select {...register('financialInfo.bankGuaranteeAvailable')} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                </div>

                <h3 className="font-medium text-gray-900 pt-4">Certifications</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-3">Select certifications your company holds:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['ISO_13485', 'ISO_9001', 'FDA_REGISTRATION', 'CE_MARK', 'GMP'].map(cert => (
                      <label key={cert} className="flex items-center p-2 border rounded-lg cursor-pointer hover:bg-white">
                        <input type="checkbox" value={cert} {...register('certifications')} className="rounded border-gray-300 text-blue-600 mr-2" />
                        <span className="text-sm">{cert.replace(/_/g, ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 4: Review & Submit */}
          {currentStep === 4 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-xl shadow-sm p-6">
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
              </div>
            </motion.div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentStep(s => Math.max(1, s - 1))} className={`px-6 py-2 border rounded-lg hover:bg-gray-50 ${currentStep === 1 ? 'invisible' : ''}`}>
              Previous
            </button>
            {currentStep < 4 ? (
              <button type="button" onClick={() => setCurrentStep(s => Math.min(4, s + 1))} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Next
              </button>
            ) : (
              <button type="submit" disabled={registerMutation.isLoading} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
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