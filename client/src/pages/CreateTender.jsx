import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { useMutation } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  PlusIcon,
  TrashIcon,
  DocumentArrowUpIcon,
  SparklesIcon,
  CheckCircleIcon,
  XMarkIcon,
  TableCellsIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
// Components
import LoadingOverlay from '../components/LoadingOverlay';
import AISpecGenerator from '../components/AISpecGenerator';
import ExcelImport from '../components/ExcelImport';
import { useAuth } from '../contexts/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const CreateTender = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isDepartmentHead, isAdmin, isProcurementOfficer, canCreateTender } = useAuth();
  const preSelectedItems = location.state?.preSelectedItems || [];

  const [currentStep, setCurrentStep] = useState(1);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  // Build initial items based on pre-selected from master list
  const initialItems = useMemo(() => {
    if (preSelectedItems.length > 0) {
      return preSelectedItems.map(({ item, quantity, budget }) => ({
        itemCode: `ITEM-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        itemName: item.itemName,
        description: item.description || '',
        category: item.category,
        quantity: quantity,
        unit: item.unit,
        estimatedBudget: budget,
        specifications: {
          technical: '',
          regulatory: [],
          sterility: 'STERILE',
          coldChain: { required: false, minTemp: 2, maxTemp: 8 }
        },
        regulatoryRequirements: {
          fdaClass: 'CLASS_II',
          ceMarkRequired: true,
          isoStandard: ['ISO_13485'],
          umnsCode: ''
        },
        shelfLifeRequirement: { minRemainingMonths: 18, minRemainingPercent: 75 }
      }));
    }
    return [{
      itemCode: '',
      itemName: '',
      description: '',
      category: 'MEDICAL_DEVICE',
      quantity: 1,
      unit: 'Piece',
      estimatedBudget: 0,
      specifications: {
        technical: '',
        regulatory: [],
        sterility: 'STERILE',
        coldChain: { required: false, minTemp: 2, maxTemp: 8 }
      },
      regulatoryRequirements: {
        fdaClass: 'CLASS_II',
        ceMarkRequired: true,
        isoStandard: ['ISO_13485'],
        umnsCode: ''
      },
      shelfLifeRequirement: { minRemainingMonths: 18, minRemainingPercent: 75 }
    }];
  }, [preSelectedItems]);

  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: {
      title: '',
      department: user?.department || '',
      category: 'OPEN',
      items: initialItems,
      evaluationCriteria: {
        technicalWeight: 40,
        financialWeight: 40,
        deliveryWeight: 10,
        complianceWeight: 10
      },
      timeline: {
        publishedDate: new Date(),
        clarificationStart: new Date(),
        clarificationEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        submissionDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openingDate: new Date(Date.now() + 31 * 24 * 60 * 60 * 1000)
      }
    }
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: "items" });

  // Create tender mutation
  const createTenderMutation = useMutation(
    async (formDataOrJson) => {
      const isFormData = formDataOrJson instanceof FormData;
      const response = await axios.post(`${API_URL}/api/tenders`, formDataOrJson, {
        headers: {
          'Content-Type': isFormData ? 'multipart/form-data' : 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Tender created successfully!');
        navigate(`/tenders/${data.data._id}`);
      },
      onError: (error) => {
        console.error('Create tender error:', error);
        const message = error.response?.data?.message || 'Failed to create tender';
        toast.error(message);
      }
    }
  );

  // Handle Excel import
  const handleExcelImport = (importedItems) => {
    replace(importedItems);
    toast.success(`${importedItems.length} items imported from Excel!`);
  };

  // Handle file upload
  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Submit form
  const onSubmit = (data) => {
    const weights = data.evaluationCriteria;
    const totalWeight = weights.technicalWeight + weights.financialWeight +
                       weights.deliveryWeight + weights.complianceWeight;

    if (totalWeight !== 100) {
      toast.error('Evaluation criteria weights must sum to 100%');
      return;
    }

    if (!data.items || data.items.length === 0) {
      toast.error('At least one item is required');
      return;
    }

    if (uploadedFiles.length > 0) {
      const formData = new FormData();
      formData.append('tenderData', JSON.stringify(data));
      uploadedFiles.forEach(file => formData.append('documents', file));
      createTenderMutation.mutate(formData);
    } else {
      createTenderMutation.mutate(data);
    }
  };

  // Generate item code
  const generateItemCode = (index) => {
    const dept = watch('department')?.substring(0, 3).toUpperCase() || 'GEN';
    const code = `${dept}-${String(index + 1).padStart(3, '0')}`;
    setValue(`items.${index}.itemCode`, code);
  };

  // Add new item
  const addNewItem = () => {
    append({
      itemCode: '',
      itemName: '',
      description: '',
      category: 'MEDICAL_DEVICE',
      quantity: 1,
      unit: 'Piece',
      estimatedBudget: 0,
      specifications: { technical: '', regulatory: [], sterility: 'STERILE', coldChain: { required: false } },
      regulatoryRequirements: { fdaClass: 'CLASS_II', ceMarkRequired: true, isoStandard: ['ISO_13485'] },
      shelfLifeRequirement: { minRemainingMonths: 18, minRemainingPercent: 75 }
    });
  };

  // Constants
  const departments = ['CARDIOLOGY', 'RADIOLOGY', 'SURGERY', 'EMERGENCY', 'PHARMACY', 'LABORATORY', 'PEDIATRICS', 'ONCOLOGY', 'NEUROLOGY', 'ORTHOPEDICS'];
  const categories = [
    { value: 'OPEN', label: 'Open Tender' },
    { value: 'LIMITED', label: 'Limited Tender' },
    { value: 'SINGLE_SOURCE', label: 'Single Source' },
    { value: 'EMERGENCY', label: 'Emergency Procurement' }
  ];
  const itemCategories = ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY', 'IMPLANT', 'DIAGNOSTIC', 'CONSUMABLE', 'EQUIPMENT', 'GENERAL'];
  const fdaClasses = ['CLASS_I', 'CLASS_II', 'CLASS_III', 'NOT_APPLICABLE'];
  const units = ['Piece', 'Box', 'Carton', 'Pack', 'Set', 'Unit', 'Vial', 'Ampoule', 'Bottle', 'Pair', 'Kit'];

  const totalEstimatedValue = watch('items')?.reduce((sum, item) => sum + (parseFloat(item.estimatedBudget) || 0), 0) || 0;
  const steps = ['Basic Information', 'Items & Specifications', 'Evaluation Criteria', 'Timeline & Documents'];

  return (
    <div className="min-h-screen bg-gray-50">
      <LoadingOverlay visible={createTenderMutation.isLoading} />
      <div className="flex items-center space-x-3">
                    {/* ✅ NEW: Select items from master list */}
                    {(isDepartmentHead || isAdmin || isProcurementOfficer) && (
                      <button
                        onClick={() => navigate('/tenders/select-items')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center font-medium"
                      >
                        <ClipboardDocumentListIcon className="h-5 w-5 mr-2" />
                        Select from Master List
                      </button>
                    )}
      
                    {/* Manual create (existing button) */}
                    {/* {canCreateTender && (
                      <Link
                        to="/tenders/create"
                        className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors flex items-center font-medium"
                      >
                        <PlusIcon className="h-5 w-5 mr-2" />
                        Create Manually
                      </Link>
                    )} */}
                  </div>

      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/tenders')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Create New Tender</h1>
                <p className="text-sm text-gray-500">Step {currentStep} of 4 - {steps[currentStep - 1]}</p>
              </div>
            </div>
            <button
              onClick={() => setShowAIAssistant(!showAIAssistant)}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all flex items-center"
            >
              <SparklesIcon className="h-5 w-5 mr-2" />
              AI Assistant
            </button>
          </div>

          {/* Progress Steps */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full transition-all ${
                      currentStep > index + 1 ? 'bg-green-500 text-white' :
                      currentStep === index + 1 ? 'bg-blue-600 text-white shadow-lg' :
                      'bg-gray-200 text-gray-500'
                    }`}>
                      {currentStep > index + 1 ? <CheckCircleIcon className="h-6 w-6" /> : <span className="font-semibold">{index + 1}</span>}
                    </div>
                    <span className={`mt-2 text-xs font-medium ${currentStep === index + 1 ? 'text-blue-600' : 'text-gray-500'}`}>
                      {step}
                    </span>
                  </div>
                  {index < 3 && (
                    <div className={`flex-1 h-1 mx-2 rounded ${currentStep > index + 1 ? 'bg-green-500' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit(onSubmit)}>
          <AnimatePresence mode="wait">
            {/* Step 1: Basic Information */}
            {currentStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-6 flex items-center">
                  <ClipboardDocumentListIcon className="h-6 w-6 mr-2 text-blue-600" />
                  Basic Information
                </h2>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tender Title <span className="text-red-500">*</span></label>
                    <input {...register('title', { required: 'Title is required' })} type="text" placeholder="e.g., Supply of Surgical Instruments 2026" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Department <span className="text-red-500">*</span></label>
                      <select {...register('department', { required: 'Department is required' })} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Select Department</option>
                        {departments.map(dept => <option key={dept} value={dept}>{dept.replace('_', ' ')}</option>)}
                      </select>
                      {errors.department && <p className="mt-1 text-sm text-red-600">{errors.department.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tender Category</label>
                      <select {...register('category')} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
                        {categories.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea {...register('description')} rows="4" placeholder="Provide additional details about this tender..." className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 2: Items & Specifications */}
            {currentStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                {/* Excel Import Section */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-blue-900 flex items-center text-lg">
                        <TableCellsIcon className="h-6 w-6 mr-2" />
                        Bulk Import from Excel
                      </h3>
                      <p className="text-sm text-blue-700 mt-1">Download the template, fill in your items, and import them all at once to save time.</p>
                    </div>
                    <ExcelImport onImport={handleExcelImport} existingItems={watch('items') || []} />
                  </div>
                </div>

                {/* Manual Items */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Items ({fields.length} item{fields.length !== 1 ? 's' : ''})
                  </h3>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => replace([fields[0]])} className="text-sm text-red-600 hover:text-red-700">
                      Remove All
                    </button>
                  )}
                </div>

                {fields.map((field, index) => (
                  <div key={field.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Item {index + 1}</h3>
                      {fields.length > 1 && (
                        <button type="button" onClick={() => remove(index)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Item Code</label>
                        <div className="flex space-x-2">
                          <input {...register(`items.${index}.itemCode`)} type="text" className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                          <button type="button" onClick={() => generateItemCode(index)} className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">Generate</button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Item Name <span className="text-red-500">*</span></label>
                        <input {...register(`items.${index}.itemName`, { required: true })} type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                        <select {...register(`items.${index}.category`)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
                          {itemCategories.map(cat => <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">FDA Class</label>
                        <select {...register(`items.${index}.regulatoryRequirements.fdaClass`)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
                          {fdaClasses.map(cls => <option key={cls} value={cls}>{cls.replace('_', ' ')}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Quantity <span className="text-red-500">*</span></label>
                        <input {...register(`items.${index}.quantity`, { required: true, min: 1, valueAsNumber: true })} type="number" min="1" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                        <select {...register(`items.${index}.unit`)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
                          {units.map(unit => <option key={unit} value={unit}>{unit}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Budget (USD)</label>
                        <input {...register(`items.${index}.estimatedBudget`, { min: 0, valueAsNumber: true })} type="number" min="0" step="0.01" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Min Shelf Life (Months)</label>
                        <input {...register(`items.${index}.shelfLifeRequirement.minRemainingMonths`)} type="number" min="0" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Technical Specifications</label>
                      <textarea {...register(`items.${index}.specifications.technical`)} rows="2" placeholder="Detailed technical requirements..." className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                    </div>

                    <div className="mt-3">
                      <label className="flex items-center">
                        <input type="checkbox" {...register(`items.${index}.specifications.coldChain.required`)} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span className="ml-2 text-sm text-gray-700">Requires Cold Chain Storage</span>
                      </label>
                      {watch(`items.${index}.specifications.coldChain.required`) && (
                        <div className="mt-3 grid grid-cols-2 gap-3 p-3 bg-blue-50 rounded-lg">
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Min Temp (°C)</label>
                            <input {...register(`items.${index}.specifications.coldChain.minTemp`)} type="number" className="w-full px-3 py-1.5 text-sm border rounded" />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">Max Temp (°C)</label>
                            <input {...register(`items.${index}.specifications.coldChain.maxTemp`)} type="number" className="w-full px-3 py-1.5 text-sm border rounded" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Add Item Button */}
                <button type="button" onClick={addNewItem} className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-all flex items-center justify-center font-medium">
                  <PlusIcon className="h-5 w-5 mr-2" />
                  Add Item Manually
                </button>

                {/* Total Value */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm">Total Estimated Value</p>
                      <p className="text-sm text-blue-200">{fields.length} item{fields.length !== 1 ? 's' : ''}</p>
                    </div>
                    <span className="text-3xl font-bold">${totalEstimatedValue.toLocaleString()}</span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Evaluation Criteria */}
            {currentStep === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-6">Evaluation Criteria</h2>
                <p className="text-sm text-gray-600 mb-6">Set the weightage for each evaluation criterion. Total must equal 100%.</p>
                <div className="space-y-5">
                  {[
                    { name: 'technicalWeight', label: 'Technical Compliance', icon: '🔧' },
                    { name: 'financialWeight', label: 'Financial (Price)', icon: '💰' },
                    { name: 'deliveryWeight', label: 'Delivery Performance', icon: '🚚' },
                    { name: 'complianceWeight', label: 'Regulatory Compliance', icon: '✅' }
                  ].map((criterion) => (
                    <div key={criterion.name} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-700">
                          {criterion.icon} {criterion.label}
                        </span>
                        <span className="text-lg font-bold text-blue-600">{watch(`evaluationCriteria.${criterion.name}`)}%</span>
                      </div>
                      <input {...register(`evaluationCriteria.${criterion.name}`, { min: 0, max: 100, valueAsNumber: true })} type="range" min="0" max="100" className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                    </div>
                  ))}
                </div>
                <div className="mt-6 bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">Total Weight</span>
                    <span className={`text-xl font-bold ${(watch('evaluationCriteria.technicalWeight') + watch('evaluationCriteria.financialWeight') + watch('evaluationCriteria.deliveryWeight') + watch('evaluationCriteria.complianceWeight')) === 100 ? 'text-green-600' : 'text-red-600'}`}>
                      {watch('evaluationCriteria.technicalWeight') + watch('evaluationCriteria.financialWeight') + watch('evaluationCriteria.deliveryWeight') + watch('evaluationCriteria.complianceWeight')}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-blue-600 h-3 rounded-full transition-all" style={{ width: `${Math.min(100, watch('evaluationCriteria.technicalWeight') + watch('evaluationCriteria.financialWeight') + watch('evaluationCriteria.deliveryWeight') + watch('evaluationCriteria.complianceWeight'))}%` }} />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 4: Timeline & Documents */}
            {currentStep === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-6">Timeline & Documents</h2>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Submission Deadline <span className="text-red-500">*</span></label>
                      <DatePicker selected={watch('timeline.submissionDeadline')} onChange={(date) => setValue('timeline.submissionDeadline', date)} className="w-full px-4 py-2 border rounded-lg" dateFormat="MMMM d, yyyy" minDate={new Date()} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Bid Opening Date</label>
                      <DatePicker selected={watch('timeline.openingDate')} onChange={(date) => setValue('timeline.openingDate', date)} className="w-full px-4 py-2 border rounded-lg" dateFormat="MMMM d, yyyy" />
                    </div>
                  </div>

                  {/* Document Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Supporting Documents</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
                      <DocumentArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="mt-4">
                        <label className="cursor-pointer">
                          <span className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block">Select Files</span>
                          <input type="file" multiple className="hidden" onChange={handleFileUpload} />
                        </label>
                        <p className="mt-2 text-xs text-gray-500">PDF, DOC, DOCX, XLS, XLSX up to 10MB each</p>
                      </div>
                    </div>
                    {uploadedFiles.length > 0 && (
                      <ul className="mt-4 space-y-2">
                        {uploadedFiles.map((file, index) => (
                          <li key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center">
                              <DocumentArrowUpIcon className="h-5 w-5 text-gray-400 mr-2" />
                              <span className="text-sm text-gray-700">{file.name}</span>
                              <span className="ml-2 text-xs text-gray-500">({(file.size / 1024).toFixed(1)} KB)</span>
                            </div>
                            <button type="button" onClick={() => removeFile(index)} className="text-red-500 hover:text-red-700">
                              <XMarkIcon className="h-5 w-5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentStep(s => Math.max(1, s - 1))} className={`px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center ${currentStep === 1 ? 'invisible' : ''}`}>
              <ChevronLeftIcon className="h-5 w-5 mr-1" /> Previous
            </button>
            {currentStep < 4 ? (
              <button type="button" onClick={() => setCurrentStep(s => Math.min(4, s + 1))} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center">
                Next <ChevronRightIcon className="h-5 w-5 ml-1" />
              </button>
            ) : (
              <button type="submit" disabled={createTenderMutation.isLoading} className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center font-semibold">
                {createTenderMutation.isLoading ? 'Creating...' : 'Create Tender'}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* AI Assistant Sidebar */}
      <AnimatePresence>
        {showAIAssistant && (
          <motion.div initial={{ opacity: 0, x: 300 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 300 }} className="fixed right-0 top-0 h-full w-96 bg-white shadow-xl z-20 overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold flex items-center"><SparklesIcon className="h-5 w-5 text-blue-600 mr-2" />AI Tender Assistant</h3>
                <button onClick={() => setShowAIAssistant(false)} className="p-1 hover:bg-gray-100 rounded"><XMarkIcon className="h-5 w-5" /></button>
              </div>
              <AISpecGenerator onGenerate={(specs) => { setValue('items.0.specifications.technical', specs); toast.success('Specifications generated!'); }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CreateTender;