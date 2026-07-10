import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const EditTender = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: '',
    tenderNumber: '',
    description: '',
    department: '',
    category: '',
    totalEstimatedValue: '',
    timeline: {
      submissionDeadline: '',
      evaluationStart: '',
      evaluationEnd: ''
    }
  });

  // Fetch tender data
  const { data: tenderData, isLoading: isLoadingTender } = useQuery(
    ['tender', id],
    async () => {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/tenders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Fetched tender data:', response.data);
      return response.data.data;
    },
    {
      onSuccess: (data) => {
        console.log('Raw tender data:', data);
        
        // Populate form with existing data - FIXED FORMAT
        setFormData({
          title: data.title || '',
          tenderNumber: data.tenderNumber || '',
          description: data.description || '',
          department: data.department || '',
          category: data.category || '',
          totalEstimatedValue: data.totalEstimatedValue || '',
          timeline: {
            submissionDeadline: data.timeline?.submissionDeadline 
              ? new Date(data.timeline.submissionDeadline).toISOString().split('T')[0] 
              : '',
            evaluationStart: data.timeline?.evaluationStart 
              ? new Date(data.timeline.evaluationStart).toISOString().split('T')[0] 
              : '',
            evaluationEnd: data.timeline?.evaluationEnd 
              ? new Date(data.timeline.evaluationEnd).toISOString().split('T')[0] 
              : ''
          }
        });
      }
    }
  );

  // Update mutation - FIXED to handle different data formats
  const updateMutation = useMutation(
    async (updatedData) => {
      const token = localStorage.getItem('token');
      
      // Prepare data for submission - remove empty strings and format properly
      const submissionData = {
        title: updatedData.title,
        tenderNumber: updatedData.tenderNumber,
        description: updatedData.description,
        department: updatedData.department,
        category: updatedData.category,
        totalEstimatedValue: updatedData.totalEstimatedValue ? Number(updatedData.totalEstimatedValue) : 0,
        timeline: {
          submissionDeadline: updatedData.timeline.submissionDeadline || null,
          evaluationStart: updatedData.timeline.evaluationStart || null,
          evaluationEnd: updatedData.timeline.evaluationEnd || null
        }
      };
      
      console.log('Sending update data:', submissionData);
      
      const response = await axios.put(
        `${API_URL}/api/tenders/${id}`, 
        submissionData,
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response.data;
    },
    {
      onSuccess: (response) => {
        console.log('Update successful:', response);
        toast.success('Tender updated successfully');
        queryClient.invalidateQueries('tenders');
        queryClient.invalidateQueries(['tender', id]);
        navigate('/tenders');
      },
      onError: (error) => {
        console.error('Update error details:', error.response);
        
        // Show detailed error message
        const errorMessage = error.response?.data?.error || 
                           error.response?.data?.message || 
                           'Failed to update tender';
        toast.error(errorMessage);
      }
    }
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.title || !formData.tenderNumber || !formData.department || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    updateMutation.mutate(formData);
  };

  if (isLoadingTender) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Tender</h1>
        
        {updateMutation.error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">
              Error: {updateMutation.error.response?.data?.error || 'Failed to update tender'}
            </p>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tender Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tender Number *
              </label>
              <input
                type="text"
                name="tenderNumber"
                value={formData.tenderNumber}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department *
              </label>
              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category *
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Total Estimated Value
              </label>
              <input
                type="number"
                name="totalEstimatedValue"
                value={formData.totalEstimatedValue}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Submission Deadline
              </label>
              <input
                type="date"
                name="timeline.submissionDeadline"
                value={formData.timeline.submissionDeadline}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('/tenders')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {updateMutation.isLoading ? 'Updating...' : 'Update Tender'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTender;