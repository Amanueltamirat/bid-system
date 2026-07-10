import React, { useState } from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import {
  DocumentArrowDownIcon,
  CalendarIcon,
  FunnelIcon,
  PrinterIcon,
  ShareIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  ChartBarIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import toast from 'react-hot-toast';

// Components
import LoadingSpinner from '../components/LoadingSpinner';
import ReportCard from '../components/ReportCard';
import ShareModal from '../components/ShareModal';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

const printStyles = `
  @media print {
    /* Hide everything except the report content */
    body * {
      visibility: hidden;
    }
    
    /* Show only the report container */
    .print-area,
    .print-area * {
      visibility: visible;
    }
    
    /* Position the print area */
    .print-area {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      padding: 20px;
    }
    
    /* Hide buttons and interactive elements */
    .no-print {
      display: none !important;
    }
    
    /* Remove backgrounds and shadows */
    .print-area * {
      background: transparent !important;
      box-shadow: none !important;
      color: #000 !important;
    }
    
    /* Ensure tables are readable */
    .print-area table {
      border-collapse: collapse;
      width: 100%;
    }
    
    .print-area th,
    .print-area td {
      border: 1px solid #ddd;
      padding: 8px;
      text-align: left;
    }
    
    .print-area th {
      background-color: #f2f2f2 !important;
    }
    
    /* Show URLs for links */
    .print-area a[href]:after {
      content: " (" attr(href) ")";
    }
    
    /* Page breaks */
    .page-break {
      page-break-before: always;
    }
    
    /* Avoid breaking inside cards */
    .print-area .card,
    .print-area .chart-container {
      break-inside: avoid;
    }
  }
`;

const Reports = () => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 3)),
    endDate: new Date()
  });
  const [selectedReport, setSelectedReport] = useState('procurement-summary');
  const [filters, setFilters] = useState({
    department: '',
    category: '',
    status: ''
  });
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState('')

  // Fetch report data
  const { data: reportData,isFetching,isLoading, refetch } = useQuery(
    ['reports', selectedReport, dateRange, filters],
    async () => {
      const params = new URLSearchParams({
        reportType: selectedReport,
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        ...filters
      });
      
      const response = await axios.get(`${process.env.BASE_URL}/api/reports?${params}`);
      // console.log(response.data.data)
      return response.data.data;
    }
  );

  // Fetch available filters
  const { data: filterOptions } = useQuery('report-filters', async () => {
    const response = await axios.get(`${process.env.BASE_URL}/api/reports/filters`);
    return response.data.data;
  });

  const reportTypes = [
    { id: 'procurement-summary', name: 'Procurement Summary', icon: DocumentTextIcon },
    { id: 'cost-savings', name: 'Cost Savings Analysis', icon: CurrencyDollarIcon },
    { id: 'supplier-performance', name: 'Supplier Performance', icon: ChartBarIcon },
    { id: 'department-spending', name: 'Department Spending', icon: BuildingOfficeIcon},
    { id: 'compliance-report', name: 'Compliance Report', icon: CheckCircleIcon },
    { id: 'timeline-analysis', name: 'Timeline Analysis', icon: ClockIcon }
  ];

  const handleExport = async (format = 'pdf') => {
    try {
      const params = new URLSearchParams({
        reportType: selectedReport,
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        format,
        ...filters
      });
      
      const response = await axios.get(`${process.env.BASE_URL}/api/reports/export?${params}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${selectedReport}-${format}.${format}`);
      document.body.appendChild(link);
      link.click();
      
      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to export report');
    }
  };


// Updated handlePrint function
const handlePrint = () => {
  // Get the current date for the report
  const currentDate = new Date().toLocaleString();
  const reportName = reportTypes.find(r => r.id === selectedReport)?.name || 'Report';
  
  // Create a new window
  const printWindow = window.open('', '_blank', 'width=1000,height=800');
  
  // Build the print content
  let printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${reportName}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: Arial, Helvetica, sans-serif;
          padding: 30px;
          color: #000;
          line-height: 1.5;
        }
        
        .report-header {
          text-align: center;
          margin-bottom: 25px;
          padding-bottom: 15px;
          border-bottom: 3px solid #2563eb;
        }
        
        .report-header h1 {
          font-size: 22px;
          color: #1e3a8a;
          margin-bottom: 5px;
        }
        
        .report-header p {
          font-size: 13px;
          color: #666;
        }
        
        .summary-cards {
          display: flex;
          justify-content: space-between;
          margin-bottom: 25px;
          gap: 10px;
        }
        
        .summary-card {
          flex: 1;
          border: 1px solid #ddd;
          border-radius: 6px;
          padding: 12px;
          text-align: center;
        }
        
        .summary-card h3 {
          font-size: 11px;
          color: #666;
          text-transform: uppercase;
          margin-bottom: 5px;
        }
        
        .summary-card p {
          font-size: 20px;
          font-weight: bold;
          color: #2563eb;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        
        th {
          background-color: #2563eb;
          color: white;
          padding: 10px;
          text-align: left;
          font-size: 12px;
          font-weight: bold;
        }
        
        td {
          padding: 8px 10px;
          border-bottom: 1px solid #ddd;
          font-size: 12px;
        }
        
        tr:nth-child(even) {
          background-color: #f8fafc;
        }
        
        .section-title {
          font-size: 16px;
          color: #1e3a8a;
          margin: 20px 0 10px 0;
          padding-bottom: 5px;
          border-bottom: 1px solid #ddd;
        }
        
        .footer {
          margin-top: 30px;
          padding-top: 15px;
          border-top: 1px solid #ddd;
          text-align: center;
          font-size: 11px;
          color: #999;
        }
        
        .no-data {
          text-align: center;
          padding: 30px;
          color: #999;
          font-style: italic;
        }
        
        @page {
          size: A4;
          margin: 1.5cm;
        }
        
        @media print {
          body {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <!-- Report Header -->
      <div class="report-header">
        <h1>🏥 Hospital Procurement System</h1>
        <h1>${reportName}</h1>
        <p>Generated: ${currentDate}</p>
        <p>Period: ${formatDateRange()}</p>
        ${selectedReport ? `<p>Report Type: ${reportName}</p>` : ''}
      </div>
  `;

  // Add Summary Cards
  if (reportData?.summary) {
    printContent += `
      <div class="section-title">📊 Summary Overview</div>
      <div class="summary-cards">
        <div class="summary-card">
          <h3>Total Tenders</h3>
          <p>${reportData.summary.totalTenders || 0}</p>
        </div>
        <div class="summary-card">
          <h3>Total Value</h3>
          <p>$${(reportData.summary.totalValue || 0).toLocaleString()}</p>
        </div>
        <div class="summary-card">
          <h3>Cost Savings</h3>
          <p>$${(reportData.summary.totalSavings || 0).toLocaleString()}</p>
        </div>
        <div class="summary-card">
          <h3>Avg. Processing</h3>
          <p>${reportData.summary.avgProcessingDays || 0} days</p>
        </div>
      </div>
    `;
  }

  // Add Table Data
  if (reportData?.tableHeaders && reportData?.tableData) {
    printContent += `
      <div class="section-title">📋 Detailed Data</div>
      <table>
        <thead>
          <tr>
            ${reportData.tableHeaders.map(header => `<th>${header}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${reportData.tableData.map(row => `
            <tr>
              ${Object.values(row).map(value => `<td>${value}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  // Add chart data as text if no table data
  if (!reportData?.tableData && chartData) {
    printContent += `<div class="section-title">📈 Chart Data Summary</div>`;
    
    if (chartData.bar) {
      printContent += `
        <table>
          <thead>
            <tr>
              <th>Category</th>
              ${chartData.bar.datasets.map(ds => `<th>${ds.label}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${chartData.bar.labels.map((label, i) => `
              <tr>
                <td>${label}</td>
                ${chartData.bar.datasets.map(ds => `<td>${ds.data[i]?.toLocaleString() || 0}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
  }

  // Add filters info
  if (filters.department || filters.category || filters.status) {
    printContent += `
      <div class="section-title">🔍 Applied Filters</div>
      <table>
        <tr><td style="width: 150px;"><strong>Department:</strong></td><td>${filters.department || 'All'}</td></tr>
        <tr><td><strong>Category:</strong></td><td>${filters.category || 'All'}</td></tr>
        <tr><td><strong>Status:</strong></td><td>${filters.status || 'All'}</td></tr>
      </table>
    `;
  }

  // Footer
  printContent += `
      <div class="footer">
        <p>This report was automatically generated by the Hospital Procurement System.</p>
        <p>© ${new Date().getFullYear()} Hospital Procurement System. All rights reserved.</p>
        <p>Confidential - For internal use only</p>
      </div>
    </body>
    </html>
  `;

  // Write to the new window
  printWindow.document.write(printContent);
  printWindow.document.close();

  // Wait for content to load then print
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 500);
  };
};

// Helper function to format date range
const formatDateRange = () => {
  if (dateRange.startDate && dateRange.endDate) {
    return `${dateRange.startDate.toLocaleDateString()} - ${dateRange.endDate.toLocaleDateString()}`;
  }
  return 'N/A';
};

  // const handlePrint = () => {
  //   window.print();
  // };

   const handleShare = async () => {
    try {
      const response = await axios.post(
        `${process.env.BASE_URL}/api/reports/share`,
        {
          reportType: selectedReport,
          dateRange,
          filters
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      setShareUrl(response.data.shareUrl);
      setShowShareModal(true);
    } catch (error) {
      toast.error('Failed to generate share link');
    }
  };

  // Chart configurations based on report type
  const getChartData = () => {
    if (!reportData) return null;

    switch (selectedReport) {
      case 'procurement-summary':
        return {
          bar: {
            labels: reportData.monthlyData?.labels || [],
            datasets: [
              {
                label: 'Number of Tenders',
                data: reportData.monthlyData?.tenders || [],
                backgroundColor: 'rgba(59, 130, 246, 0.7)',
              },
              {
                label: 'Total Value ($)',
                data: reportData.monthlyData?.values || [],
                backgroundColor: 'rgba(16, 185, 129, 0.7)',
              }
            ]
          },
          pie: {
            labels: reportData.categoryDistribution?.labels || [],
            datasets: [{
              data: reportData.categoryDistribution?.values || [],
              backgroundColor: [
                'rgba(59, 130, 246, 0.8)',
                'rgba(16, 185, 129, 0.8)',
                'rgba(245, 158, 11, 0.8)',
                'rgba(239, 68, 68, 0.8)',
                'rgba(139, 92, 246, 0.8)',
              ]
            }]
          }
        };

      case 'cost-savings':
        return {
          bar: {
            labels: reportData.savingsData?.labels || [],
            datasets: [
              {
                label: 'Estimated Budget',
                data: reportData.savingsData?.budgets || [],
                backgroundColor: 'rgba(156, 163, 175, 0.7)',
              },
              {
                label: 'Actual Cost',
                data: reportData.savingsData?.actuals || [],
                backgroundColor: 'rgba(16, 185, 129, 0.7)',
              }
            ]
          },
          line: {
            labels: reportData.savingsTrend?.labels || [],
            datasets: [{
              label: 'Savings %',
              data: reportData.savingsTrend?.values || [],
              borderColor: 'rgb(59, 130, 246)',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              fill: true,
              tension: 0.4
            }]
          }
        };

      case 'supplier-performance':
        return {
          bar: {
            labels: reportData.suppliers || [],
            datasets: [
              {
                label: 'On-Time Delivery %',
                data: reportData.deliveryScores || [],
                backgroundColor: 'rgba(34, 197, 94, 0.7)',
              },
              {
                label: 'Quality Score',
                data: reportData.qualityScores || [],
                backgroundColor: 'rgba(59, 130, 246, 0.7)',
              }
            ]
          }
        };

      default:
        return null;
    }
  };

  const chartData = getChartData();

   const handleRefresh = () => {
    refetch();
    toast.success('Report refreshed!');
  };


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
              <p className="text-sm text-gray-500 mt-1">
                Generate comprehensive procurement reports
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* <button
               onClick={handleRefresh}
              disabled={isLoading}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                title="Refresh"
              >
                <ArrowPathIcon className="h-5 w-5 text-gray-600" />
              </button> */}
              <button
                onClick={() => handleExport('pdf')}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                Export PDF
              </button>
              <button
                onClick={() => handleExport('excel')}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                Export Excel
              </button>
              <button
                onClick={handlePrint}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                title="Print"
              >
                <PrinterIcon className="h-5 w-5 text-gray-600" />
              </button>
              <button
                onClick={handleShare}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                title="Share"
              >
                <ShareIcon className="h-5 w-5 text-gray-600" />
              </button>
                {/* Share Modal */}
              <ShareModal
                isOpen={showShareModal}
                onClose={() => setShowShareModal(false)}
                shareUrl={shareUrl}
                reportTitle={reportTypes.find(r => r.id === selectedReport)?.name}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Report Type Selection */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {reportTypes.map((report) => (
            <motion.button
              key={report.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedReport(report.id)}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedReport === report.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <report.icon className={`h-6 w-6 mb-2 ${
                selectedReport === report.id ? 'text-blue-600' : 'text-gray-400'
              }`} />
              <p className={`text-sm font-medium ${
                selectedReport === report.id ? 'text-blue-900' : 'text-gray-700'
              }`}>
                {report.name}
              </p>
            </motion.button>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center space-x-2 mb-4">
            <FunnelIcon className="h-5 w-5 text-gray-400" />
            <h2 className="text-lg font-semibold">Filters</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range
              </label>
              <div className="flex items-center space-x-2">
                <DatePicker
                  selected={dateRange.startDate}
                  onChange={(date) => setDateRange({ ...dateRange, startDate: date })}
                  selectsStart
                  startDate={dateRange.startDate}
                  endDate={dateRange.endDate}
                  className="w-full px-3 py-2 border rounded-lg"
                  dateFormat="MMM d, yyyy"
                />
                <span className="text-gray-500">to</span>
                <DatePicker
                  selected={dateRange.endDate}
                  onChange={(date) => setDateRange({ ...dateRange, endDate: date })}
                  selectsEnd
                  startDate={dateRange.startDate}
                  endDate={dateRange.endDate}
                  minDate={dateRange.startDate}
                  className="w-full px-3 py-2 border rounded-lg"
                  dateFormat="MMM d, yyyy"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department
              </label>
              <select
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">All Departments</option>
                {filterOptions?.departments?.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">All Categories</option>
                {filterOptions?.categories?.map(cat => (
                  <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">All Status</option>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="AWARDED">Awarded</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Report Content */}
        {isLoading ? (
          <LoadingSpinner />
        ) : reportData ? (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <ReportCard
                title="Total Tenders"
                value={reportData.summary?.totalTenders || 0}
                trend={reportData.summary?.tenderTrend}
                icon={<DocumentTextIcon className="h-6 w-6" />}
              />
              <ReportCard
                title="Total Value"
                value={`$${(reportData.summary?.totalValue || 0).toLocaleString()}`}
                trend={reportData.summary?.valueTrend}
                icon={<CurrencyDollarIcon className="h-6 w-6" />}
              />
              <ReportCard
                title="Cost Savings"
                value={`$${(reportData.summary?.totalSavings || 0).toLocaleString()}`}
                trend={reportData.summary?.savingsTrend}
                icon={<ChartBarIcon className="h-6 w-6" />}
              />
              <ReportCard
                title="Avg. Processing Time"
                value={`${reportData.summary?.avgProcessingDays || 0} days`}
                trend={reportData.summary?.processingTrend}
                icon={<ClockIcon className="h-6 w-6" />}
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chartData?.bar && (
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">
                    {selectedReport === 'procurement-summary' && 'Monthly Procurement Overview'}
                    {selectedReport === 'cost-savings' && 'Cost Comparison'}
                    {selectedReport === 'supplier-performance' && 'Supplier Performance Metrics'}
                  </h3>
                  <div className="h-80">
                    <Bar
                      data={chartData.bar}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom'
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              {selectedReport === 'procurement-summary' && chartData?.pie && (
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">Category Distribution</h3>
                  <div className="h-80">
                    <Pie
                      data={chartData.pie}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom'
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              {selectedReport === 'cost-savings' && chartData?.line && (
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">Savings Trend</h3>
                  <div className="h-80">
                    <Line
                      data={chartData.line}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom'
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b">
                <h3 className="text-lg font-semibold">Detailed Data</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {reportData.tableHeaders?.map((header, index) => (
                        <th
                          key={index}
                          className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {reportData.tableData?.map((row, rowIndex) => (
                      <tr key={rowIndex} className="hover:bg-gray-50">
                        {Object.values(row).map((value, colIndex) => (
                          <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {typeof value === 'number' && colIndex > 0 
                              ? `$${value.toLocaleString()}`
                              : value
                            }
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No data available for the selected filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;