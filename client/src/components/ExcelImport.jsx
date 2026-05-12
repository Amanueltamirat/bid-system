import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import {
  DocumentArrowUpIcon,
  TableCellsIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowDownTrayIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const ExcelImport = ({ onImport, existingItems = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [errors, setErrors] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  // Template structure
  const templateHeaders = [
    'itemCode',
    'itemName',
    'description',
    'category',
    'quantity',
    'unit',
    'estimatedBudget',
    'fdaClass',
    'technicalSpecs',
    'sterility',
    'minShelfLifeMonths'
  ];

  // Download Excel template
  const downloadTemplate = () => {
    const templateData = [
      {
        itemCode: 'SURG-001',
        itemName: 'Surgical Scalpel Size 10',
        description: 'Sterile disposable scalpel',
        category: 'SURGICAL_SUPPLY',
        quantity: 5000,
        unit: 'Piece',
        estimatedBudget: 7500,
        fdaClass: 'CLASS_I',
        technicalSpecs: 'Stainless steel, sterile, single-use',
        sterility: 'STERILE',
        minShelfLifeMonths: 24
      },
      {
        itemCode: 'SURG-002',
        itemName: 'Surgical Suture 3-0',
        description: 'Absorbable suture',
        category: 'SURGICAL_SUPPLY',
        quantity: 10000,
        unit: 'Pack',
        estimatedBudget: 45000,
        fdaClass: 'CLASS_II',
        technicalSpecs: 'Polyglactin 910, braided',
        sterility: 'STERILE',
        minShelfLifeMonths: 36
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Items');
    
    // Add instructions sheet
    const instructionsData = [
      { Field: 'itemCode', Description: 'Unique code for the item (e.g., SURG-001)', Required: 'Yes' },
      { Field: 'itemName', Description: 'Name of the item', Required: 'Yes' },
      { Field: 'description', Description: 'Brief description', Required: 'No' },
      { Field: 'category', Description: 'MEDICAL_DEVICE, PHARMACEUTICAL, SURGICAL_SUPPLY, IMPLANT, DIAGNOSTIC, CONSUMABLE, EQUIPMENT, GENERAL', Required: 'Yes' },
      { Field: 'quantity', Description: 'Number of units required', Required: 'Yes' },
      { Field: 'unit', Description: 'Piece, Box, Pack, Set, Vial, etc.', Required: 'Yes' },
      { Field: 'estimatedBudget', Description: 'Estimated budget in USD', Required: 'Yes' },
      { Field: 'fdaClass', Description: 'CLASS_I, CLASS_II, CLASS_III, NOT_APPLICABLE', Required: 'No' },
      { Field: 'technicalSpecs', Description: 'Technical specifications', Required: 'No' },
      { Field: 'sterility', Description: 'STERILE, NON_STERILE, STERILIZABLE', Required: 'No' },
      { Field: 'minShelfLifeMonths', Description: 'Minimum shelf life in months', Required: 'No' }
    ];
    
    const wsInstructions = XLSX.utils.json_to_sheet(instructionsData);
    XLSX.utils.book_append_sheet(wb, wsInstructions, 'Instructions');
    
    XLSX.writeFile(wb, 'tender_items_template.xlsx');
    toast.success('Template downloaded!');
  };

  // Handle file upload
  // Handle file upload - UPDATED with better error handling
const handleFileUpload = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  // Check file extension
  const fileName = file.name.toLowerCase();
  const validExtensions = ['.xlsx', '.xls', '.csv'];
  const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

  if (!hasValidExtension) {
    toast.error('Please upload an Excel (.xlsx, .xls) or CSV file');
    return;
  }

  setSelectedFile(file);

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      
      // Read the workbook with more options
      const workbook = XLSX.read(data, { 
        type: 'array',
        cellDates: true,
        cellStyles: true,
        cellFormula: false
      });
      
      // Get the first sheet name
      const firstSheetName = workbook.SheetNames[0];
      console.log('Sheet name:', firstSheetName);
      
      const worksheet = workbook.Sheets[firstSheetName];
      
      if (!worksheet) {
        toast.error('No data found in the file');
        return;
      }

      // Convert to JSON with header mapping
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
        defval: '',
        raw: false,
        dateNF: 'yyyy-mm-dd'
      });
      
      console.log('Parsed data:', jsonData);

      if (!jsonData || jsonData.length === 0) {
        toast.error('No data found in the file. Check if the sheet has data.');
        return;
      }

      // Map column names (handle both camelCase and space-separated headers)
      const validationErrors = [];
      const transformedData = jsonData.map((row, index) => {
        const errors = [];
        const rowNum = index + 2; // Excel row number (1-indexed + header)

        // Helper to get value from different possible column names
        const getValue = (possibleNames) => {
          for (const name of possibleNames) {
            if (row[name] !== undefined && row[name] !== '') return row[name];
          }
          return '';
        };

        const itemName = getValue(['itemName', 'Item Name', 'item_name', 'ITEM_NAME', 'name', 'Name']);
        const category = getValue(['category', 'Category', 'CATEGORY']);
        const quantity = getValue(['quantity', 'Quantity', 'Qty', 'qty', 'QUANTITY']);
        const unit = getValue(['unit', 'Unit', 'UNIT']);
        const estimatedBudget = getValue(['estimatedBudget', 'Estimated Budget', 'estimated_budget', 'budget', 'Budget', 'ESTIMATED_BUDGET']);
        const itemCode = getValue(['itemCode', 'Item Code', 'item_code', 'code', 'Code', 'ITEM_CODE']);
        const description = getValue(['description', 'Description', 'DESCRIPTION']);
        const fdaClass = getValue(['fdaClass', 'FDA Class', 'fda_class', 'FDA_CLASS']);
        const technicalSpecs = getValue(['technicalSpecs', 'Technical Specs', 'technical_specs', 'specs', 'Specs']);
        const sterility = getValue(['sterility', 'Sterility', 'STERILITY']);
        const minShelfLife = getValue(['minShelfLifeMonths', 'Min Shelf Life', 'Shelf Life', 'shelfLife', 'SHELF_LIFE']);

        // Validate required fields
        if (!itemName) errors.push(`Row ${rowNum}: Item name is required`);
        if (!category) errors.push(`Row ${rowNum}: Category is required`);
        if (!quantity || isNaN(quantity) || Number(quantity) <= 0) {
          errors.push(`Row ${rowNum}: Valid quantity is required (got: "${quantity}")`);
        }
        if (!unit) errors.push(`Row ${rowNum}: Unit is required`);
        if (!estimatedBudget || isNaN(estimatedBudget) || Number(estimatedBudget) < 0) {
          errors.push(`Row ${rowNum}: Valid estimated budget is required (got: "${estimatedBudget}")`);
        }

        // Validate category
        const validCategories = ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY', 'IMPLANT', 'DIAGNOSTIC', 'CONSUMABLE', 'EQUIPMENT', 'GENERAL'];
        const normalizedCategory = category.toUpperCase().replace(/ /g, '_');
        const matchedCategory = validCategories.find(c => c === normalizedCategory) || 'GENERAL';

        // Validate FDA class
        const validFDAClasses = ['CLASS_I', 'CLASS_II', 'CLASS_III', 'NOT_APPLICABLE'];
        const normalizedFDA = fdaClass.toUpperCase().replace(/ /g, '_');
        const matchedFDA = validFDAClasses.find(c => c === normalizedFDA) || 'CLASS_II';

        validationErrors.push(...errors);

        return {
          itemCode: String(itemCode || `IMP-${String(index + 1).padStart(3, '0')}`),
          itemName: String(itemName || ''),
          description: String(description || ''),
          category: matchedCategory,
          quantity: parseInt(quantity) || 1,
          unit: String(unit || 'Piece'),
          estimatedBudget: parseFloat(estimatedBudget) || 0,
          specifications: {
            technical: String(technicalSpecs || ''),
            regulatory: [],
            sterility: sterility ? String(sterility).toUpperCase() : 'STERILE',
            coldChain: { required: false, minTemp: 2, maxTemp: 8 }
          },
          regulatoryRequirements: {
            fdaClass: matchedFDA,
            ceMarkRequired: true,
            isoStandard: ['ISO_13485'],
            umnsCode: ''
          },
          shelfLifeRequirement: {
            minRemainingMonths: parseInt(minShelfLife) || 18,
            minRemainingPercent: 75
          }
        };
      });

      // Show validation errors
      if (validationErrors.length > 0) {
        setErrors(validationErrors);
        console.warn('Validation errors:', validationErrors);
        if (validationErrors.length <= 5) {
          toast.warning(`${validationErrors.length} validation issue(s) found`);
        } else {
          toast.warning(`${validationErrors.length} validation issues found. Check the preview.`);
        }
      } else {
        setErrors([]);
      }

      setPreviewData(transformedData);
      setIsOpen(true);

    } catch (error) {
      console.error('Excel parse error:', error);
      console.error('Error details:', error.message);
      toast.error('Failed to parse file. Please ensure the file is a valid Excel or CSV file.');
    }
  };

  reader.onerror = (error) => {
    console.error('File read error:', error);
    toast.error('Failed to read file. Please try again.');
  };

  // Read as array buffer for Excel files
  if (fileName.endsWith('.csv')) {
    reader.readAsText(file);
  } else {
    reader.readAsArrayBuffer(file);
  }
};

  // Import items
  const handleImport = () => {
    if (previewData && previewData.length > 0) {
      onImport(previewData);
      toast.success(`${previewData.length} items imported successfully!`);
      handleClose();
    }
  };

  // Merge with existing items
  const handleMerge = () => {
    if (previewData && previewData.length > 0) {
      const merged = [...existingItems, ...previewData];
      onImport(merged);
      toast.success(`${previewData.length} items added to existing items!`);
      handleClose();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setPreviewData(null);
    setErrors([]);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <>
      {/* Import Button */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={downloadTemplate}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center text-sm"
        >
          <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
          Download Template
        </button>
        
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center text-sm"
        >
          <DocumentArrowUpIcon className="h-4 w-4 mr-2" />
          Import from Excel
        </button>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {isOpen && previewData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={handleClose}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TableCellsIcon className="h-6 w-6 text-white mr-3" />
                    <div>
                      <h2 className="text-xl font-bold text-white">Preview Imported Items</h2>
                      <p className="text-green-100 text-sm">
                        {previewData.length} items found in {selectedFile?.name}
                      </p>
                    </div>
                  </div>
                  <button onClick={handleClose} className="p-2 hover:bg-white/20 rounded-lg">
                    <XMarkIcon className="h-5 w-5 text-white" />
                  </button>
                </div>
              </div>

              {/* Validation Errors */}
              {errors.length > 0 && (
                <div className="bg-yellow-50 border-b border-yellow-200 px-6 py-3">
                  <div className="flex items-start">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">Validation Issues</p>
                      <ul className="mt-1 text-xs text-yellow-700">
                        {errors.slice(0, 5).map((error, i) => (
                          <li key={i}>{error}</li>
                        ))}
                        {errors.length > 5 && <li>...and {errors.length - 5} more</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Preview Table */}
              <div className="overflow-y-auto max-h-[60vh]">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Budget</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">FDA Class</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {previewData.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.itemCode}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{item.itemName}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{item.category?.replace('_', ' ')}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{item.unit}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">${item.estimatedBudget?.toLocaleString()}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{item.regulatoryRequirements?.fdaClass?.replace('_', ' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary */}
              <div className="px-6 py-4 bg-gray-50 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-gray-600">
                      Total Items: <strong>{previewData.length}</strong>
                    </span>
                    <span className="mx-3 text-gray-300">|</span>
                    <span className="text-sm text-gray-600">
                      Total Budget: <strong>${previewData.reduce((sum, item) => sum + (item.estimatedBudget || 0), 0).toLocaleString()}</strong>
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={handleClose}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                    >
                      Cancel
                    </button>
                    {existingItems.length > 0 && (
                      <button
                        onClick={handleMerge}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
                      >
                        Merge with Existing ({existingItems.length})
                      </button>
                    )}
                    <button
                      onClick={handleImport}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm flex items-center"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-2" />
                      Import {previewData.length} Items
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ExcelImport;