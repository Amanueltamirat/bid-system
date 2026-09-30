import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, BuildingOfficeIcon, UserIcon, EnvelopeIcon,
  PhoneIcon, GlobeAltIcon, MapPinIcon, CurrencyDollarIcon,
  ShieldCheckIcon, CheckCircleIcon, XMarkIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const BidderEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    companyName: '',
    registrationNumber: '',
    taxId: '',
    type: 'MANUFACTURER',
    status: 'PENDING_VERIFICATION',
    contactInfo: {
      address: { street: '', city: '', state: '', country: '', postalCode: '' },
      phone: '',
      email: '',
      website: '',
    },
    primaryContact: {
      name: '',
      position: '',
      email: '',
      phone: '',
    },
    financialInfo: {
      annualTurnover: 0,
      creditRating: '',
      bankName: '',
      bankGuaranteeAvailable: false,
    },
    performanceHistory: {
      yearsInBusiness: 0,
    },
    categories: [],
    certifications: [],
  });

  const [deptInput, setDeptInput] = useState('');
  const [certInput, setCertInput] = useState('');

  /* ── Fetch current bidder ── */
  const { data: bidder, isLoading } = useQuery(
    ['bidder', id],
    async () => {
      const res = await axios.get(`${API_URL}/api/bidders/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data;
    },
    { enabled: !!id }
  );

  /* ── Hydrate form when data loads ── */
  useEffect(() => {
    if (bidder) {
      setForm({
        companyName: bidder.companyName || '',
        registrationNumber: bidder.registrationNumber || '',
        taxId: bidder.taxId || '',
        type: bidder.type || 'MANUFACTURER',
        status: bidder.status || 'PENDING_VERIFICATION',
        contactInfo: {
          address: {
            street: bidder.contactInfo?.address?.street || '',
            city: bidder.contactInfo?.address?.city || '',
            state: bidder.contactInfo?.address?.state || '',
            country: bidder.contactInfo?.address?.country || '',
            postalCode: bidder.contactInfo?.address?.postalCode || '',
          },
          phone: bidder.contactInfo?.phone || '',
          email: bidder.contactInfo?.email || '',
          website: bidder.contactInfo?.website || '',
        },
        primaryContact: {
          name: bidder.primaryContact?.name || '',
          position: bidder.primaryContact?.position || '',
          email: bidder.primaryContact?.email || '',
          phone: bidder.primaryContact?.phone || '',
        },
        financialInfo: {
          annualTurnover: bidder.financialInfo?.annualTurnover || 0,
          creditRating: bidder.financialInfo?.creditRating || '',
          bankName: bidder.financialInfo?.bankName || '',
          bankGuaranteeAvailable: bidder.financialInfo?.bankGuaranteeAvailable || false,
        },
        performanceHistory: {
          yearsInBusiness: bidder.performanceHistory?.yearsInBusiness || 0,
        },
        categories: bidder.categories || [],
        certifications: bidder.certifications || [],
      });
    }
  }, [bidder]);

  /* ── Update mutation ── */
  const updateMutation = useMutation(
    async (payload) => {
      const res = await axios.put(`${API_URL}/api/bidders/${id}`, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Bidder updated successfully');
        queryClient.invalidateQueries(['bidder', id]);
        queryClient.invalidateQueries('bidders');
        navigate(`/bidders/${id}`);
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Failed to update bidder');
      },
    }
  );

  /* ── Handlers ── */
  const updateField = (path, value) => {
    setForm((prev) => {
      const next = { ...prev };
      const keys = path.split('.');
      let ref = next;
      for (let i = 0; i < keys.length - 1; i++) ref = ref[keys[i]];
      ref[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const addCategory = () => {
    const val = deptInput.trim();
    if (val && !form.categories.includes(val)) {
      setForm({ ...form, categories: [...form.categories, val] });
    }
    setDeptInput('');
  };

  const removeCategory = (cat) =>
    setForm({ ...form, categories: form.categories.filter((c) => c !== cat) });

  const addCertification = () => {
    const val = certInput.trim();
    if (val && !form.certifications.includes(val)) {
      setForm({ ...form, certifications: [...form.certifications, val] });
    }
    setCertInput('');
  };

  const removeCertification = (cert) =>
    setForm({ ...form, certifications: form.certifications.filter((c) => c !== cert) });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.companyName.trim()) return toast.error('Company name is required');
    if (!form.registrationNumber.trim()) return toast.error('Registration number is required');
    updateMutation.mutate(form);
  };

  if (isLoading) return <LoadingSpinner />;
  if (!bidder) return <div className="p-8 text-center text-gray-500">Bidder not found</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate(`/bidders/${id}`)} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Edit Bidder</h1>
              <p className="text-sm text-gray-500">{bidder.companyName} · {bidder.registrationNumber}</p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* ── Company Information ── */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <BuildingOfficeIcon className="h-5 w-5 mr-2 text-blue-600" />
            Company Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Company Name *</label>
              <input type="text" value={form.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Registration Number *</label>
              <input type="text" value={form.registrationNumber}
                onChange={(e) => updateField('registrationNumber', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tax ID</label>
              <input type="text" value={form.taxId}
                onChange={(e) => updateField('taxId', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Type</label>
              <select value={form.type} onChange={(e) => updateField('type', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="MANUFACTURER">Manufacturer</option>
                <option value="DISTRIBUTOR">Distributor</option>
                <option value="IMPORTER">Importer</option>
                <option value="SERVICE_PROVIDER">Service Provider</option>
                <option value="WHOLESALER">Wholesaler</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <select value={form.status} onChange={(e) => updateField('status', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="BLACKLISTED">Blacklisted</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Years in Business</label>
              <input type="number" min="0" value={form.performanceHistory.yearsInBusiness}
                onChange={(e) => updateField('performanceHistory.yearsInBusiness', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
        </section>

        {/* ── Contact Information ── */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <UserIcon className="h-5 w-5 mr-2 text-blue-600" />
            Contact Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Primary Contact Name</label>
              <input type="text" value={form.primaryContact.name}
                onChange={(e) => updateField('primaryContact.name', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Position</label>
              <input type="text" value={form.primaryContact.position}
                onChange={(e) => updateField('primaryContact.position', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 flex items-center">
                <EnvelopeIcon className="h-4 w-4 mr-1 text-gray-400" /> Contact Email
              </label>
              <input type="email" value={form.primaryContact.email}
                onChange={(e) => updateField('primaryContact.email', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 flex items-center">
                <PhoneIcon className="h-4 w-4 mr-1 text-gray-400" /> Contact Phone
              </label>
              <input type="text" value={form.primaryContact.phone}
                onChange={(e) => updateField('primaryContact.phone', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1 flex items-center">
                <MapPinIcon className="h-4 w-4 mr-1 text-gray-400" /> Street
              </label>
              <input type="text" value={form.contactInfo.address.street}
                onChange={(e) => updateField('contactInfo.address.street', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input type="text" value={form.contactInfo.address.city}
                onChange={(e) => updateField('contactInfo.address.city', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">State</label>
              <input type="text" value={form.contactInfo.address.state}
                onChange={(e) => updateField('contactInfo.address.state', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Country</label>
              <input type="text" value={form.contactInfo.address.country}
                onChange={(e) => updateField('contactInfo.address.country', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Postal Code</label>
              <input type="text" value={form.contactInfo.address.postalCode}
                onChange={(e) => updateField('contactInfo.address.postalCode', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 flex items-center">
                <PhoneIcon className="h-4 w-4 mr-1 text-gray-400" /> Company Phone
              </label>
              <input type="text" value={form.contactInfo.phone}
                onChange={(e) => updateField('contactInfo.phone', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 flex items-center">
                <GlobeAltIcon className="h-4 w-4 mr-1 text-gray-400" /> Website
              </label>
              <input type="text" value={form.contactInfo.website}
                onChange={(e) => updateField('contactInfo.website', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
        </section>

        {/* ── Financial Information ── */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <CurrencyDollarIcon className="h-5 w-5 mr-2 text-blue-600" />
            Financial Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Annual Turnover (USD)</label>
              <input type="number" min="0" value={form.financialInfo.annualTurnover}
                onChange={(e) => updateField('financialInfo.annualTurnover', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Credit Rating</label>
              <select value={form.financialInfo.creditRating}
                onChange={(e) => updateField('financialInfo.creditRating', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="">Select</option>
                <option value="AAA">AAA</option>
                <option value="AA+">AA+</option>
                <option value="AA">AA</option>
                <option value="A+">A+</option>
                <option value="A">A</option>
                <option value="BBB">BBB</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Bank Name</label>
              <input type="text" value={form.financialInfo.bankName}
                onChange={(e) => updateField('financialInfo.bankName', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div className="flex items-center pt-6">
              <input type="checkbox" checked={form.financialInfo.bankGuaranteeAvailable}
                onChange={(e) => updateField('financialInfo.bankGuaranteeAvailable', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 mr-2" />
              <label className="text-sm text-gray-700">Bank Guarantee Available</label>
            </div>
          </div>
        </section>

        {/* ── Categories ── */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <ShieldCheckIcon className="h-5 w-5 mr-2 text-blue-600" />
            Categories
          </h2>
          <div className="flex space-x-2 mb-3">
            <input type="text" value={deptInput} onChange={(e) => setDeptInput(e.target.value)}
              placeholder="e.g., MEDICAL_DEVICE"
              className="flex-1 px-3 py-2 border rounded-lg" />
            <button type="button" onClick={addCategory}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.categories.map((c) => (
              <span key={c} className="px-3 py-1 bg-blue-50 text-blue-800 rounded-full text-sm flex items-center">
                {c.replace(/_/g, ' ')}
                <button type="button" onClick={() => removeCategory(c)} className="ml-2 text-red-500">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </span>
            ))}
          </div>
        </section>

        {/* ── Certifications ── */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <CheckCircleIcon className="h-5 w-5 mr-2 text-blue-600" />
            Certifications
          </h2>
          <div className="flex space-x-2 mb-3">
            <input type="text" value={certInput} onChange={(e) => setCertInput(e.target.value)}
              placeholder="e.g., ISO_13485, FDA_REGISTRATION"
              className="flex-1 px-3 py-2 border rounded-lg" />
            <button type="button" onClick={addCertification}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.certifications.map((c) => (
              <span key={c} className="px-3 py-1 bg-green-50 text-green-800 rounded-full text-sm flex items-center">
                {typeof c === 'string' ? c.replace(/_/g, ' ') : c.type?.replace(/_/g, ' ')}
                <button type="button" onClick={() => removeCertification(c)} className="ml-2 text-red-500">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </span>
            ))}
          </div>
        </section>

        {/* ── Actions ── */}
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => navigate(`/bidders/${id}`)}
            className="px-6 py-2.5 border rounded-lg hover:bg-gray-50 font-medium">
            Cancel
          </button>
          <button type="submit" disabled={updateMutation.isLoading}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium">
            {updateMutation.isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BidderEdit;