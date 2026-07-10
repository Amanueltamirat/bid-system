import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import axios from 'axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const SharedReport = () => {
  const { shareId } = useParams();

  const { data, isLoading, error } = useQuery(
    ['shared-report', shareId],
    async () => {
      const response = await axios.get(`${API_URL}/api/reports/shared/${shareId}`);
      return response.data.data;
    },
    { enabled: !!shareId }
  );

  if (isLoading) return <LoadingSpinner />;
  
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl shadow-sm">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Report Not Available</h2>
          <p className="text-gray-500">
            This shared report has expired or is no longer available.
          </p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Shared Procurement Report
          </h1>
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <span>Shared by: {data.report.sharedBy}</span>
            <span>•</span>
            <span>Type: {data.config.reportType}</span>
            <span>•</span>
            <span>Shared: {new Date(data.report.sharedAt).toLocaleString()}</span>
          </div>
        </div>

        {/* Report Content */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">Summary</h2>
          
          <div className="grid grid-cols-4 gap-4 mb-6">
            {Object.entries(data.report.summary).map(([key, value]) => (
              <div key={key} className="border rounded-lg p-4 text-center">
                <p className="text-xs text-gray-500 uppercase">{key.replace(/([A-Z])/g, ' $1')}</p>
                <p className="text-xl font-bold text-gray-900">
                  {typeof value === 'number' && key.toLowerCase().includes('value') 
                    ? `$${value.toLocaleString()}`
                    : value}
                </p>
              </div>
            ))}
          </div>

          {/* Table */}
          {data.report.tableData && (
            <div>
              <h3 className="font-semibold mb-3">Detailed Data</h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    {data.report.tableHeaders.map(header => (
                      <th key={header} className="p-2 text-left text-sm">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.report.tableData.map((row, i) => (
                    <tr key={i} className="border-t">
                      {Object.values(row).map((value, j) => (
                        <td key={j} className="p-2 text-sm">
                          {typeof value === 'number' && j > 0 
                            ? `$${value.toLocaleString()}`
                            : value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SharedReport;