import React, { useRef } from 'react';
import {
  DocumentArrowUpIcon, TrashIcon, ArrowDownTrayIcon,
  CheckCircleIcon, XMarkIcon, PencilIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import DocumentPreviewModal from './DocumentPreviewModal';
import { useState } from 'react';


const DOC_TYPES = [
  { value: 'BUSINESS_LICENSE', label: 'Business License' },
  { value: 'ISO_CERT', label: 'ISO Certificate' },
  { value: 'FDA_REG', label: 'FDA Registration' },
  { value: 'CE_MARK', label: 'CE Mark' },
  { value: 'COA', label: 'Certificate of Analysis' },
  { value: 'COO', label: 'Certificate of Origin' },
  { value: 'STERILIZATION', label: 'Sterilization Certificate' },
  { value: 'QUALITY_MANUAL', label: 'Quality Manual' },
  { value: 'TAX_CERT', label: 'Tax Certificate' },
  { value: 'BANK_STATEMENT', label: 'Bank Statement' },
  { value: 'OTHER', label: 'Other' },
];

const DocumentUploader = ({
  documents = [],
  onUpload,
  onDelete,
  onUpdate,
  onVerify,       
  mode = 'bidder', 
  pending = [],  
  onPendingChange,
  disabled = false,
  showType = true,
}) => {
  const fileInputRef = useRef(null);

  const handleFiles = (files) => {
    const arr = Array.from(files);
    if (mode === 'signup') {
      onPendingChange([...pending, ...arr]);
    } else {
      arr.forEach(f => onUpload(f, 'OTHER'));
    }
  };

const [previewDoc, setPreviewDoc] = useState(null);

  return (
    <>
    <div className="space-y-4">
      {/* Upload button */}
      {!disabled && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
        >
          <DocumentArrowUpIcon className="h-10 w-10 text-gray-400 mx-auto mb-2" />
          <p className="font-medium text-gray-700">
            Click to upload documents
          </p>
          <p className="text-xs text-gray-500 mt-1">
            PDF, DOC, DOCX, JPG, PNG · Max 10MB each
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      )}

      {/* Pending files (signup mode) */}
      {mode === 'signup' && pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            Files to upload ({pending.length})
          </p>
          {pending.map((f, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center">
                <DocumentArrowUpIcon className="h-5 w-5 text-blue-500 mr-2" />
                <div>
                  <p className="text-sm font-medium">{f.name}</p>
                  <p className="text-xs text-gray-500">{(f.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button
                onClick={() => onPendingChange(pending.filter((_, j) => j !== i))}
                className="text-red-500 hover:text-red-700"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded documents (post-signup) */}
      {mode !== 'signup' && documents.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            Uploaded Documents ({documents.length})
          </p>
          {documents.map((doc) => (
            <div key={doc._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
              <div className="flex items-center flex-1 min-w-0">
                <DocumentArrowUpIcon className="h-5 w-5 text-blue-500 mr-3 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                    <span className="px-1.5 py-0.5 bg-white rounded border">
                      {doc.type?.replace(/_/g, ' ')}
                    </span>
                    <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>
                    {doc.verified && (
                      <span className="text-green-600 flex items-center">
                        <CheckCircleIcon className="h-3 w-3 mr-0.5" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 ml-2 shrink-0">
               <button
                  onClick={() => setPreviewDoc(doc)}
                  className="p-1.5 hover:bg-white rounded"
                  title="Preview"
                >
                  <EyeIcon className="h-4 w-4 text-gray-600" />
                </button>

                {mode === 'bidder' && !disabled && (
                  <>
                    {onUpdate && (
                      <button
                        onClick={() => {
                          const type = prompt('New document type:', doc.type);
                          if (type) onUpdate(doc._id, { type });
                        }}
                        className="p-1.5 hover:bg-white rounded"
                        title="Edit type"
                      >
                        <PencilIcon className="h-4 w-4 text-gray-600" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${doc.name}"?`)) onDelete(doc._id);
                      }}
                      className="p-1.5 hover:bg-white rounded"
                      title="Delete"
                    >
                      <TrashIcon className="h-4 w-4 text-red-500" />
                    </button>
                  </>
                )}

                {mode === 'admin' && onVerify && (
                  <button
                    onClick={() => onVerify(doc._id, !doc.verified)}
                    className={`px-3 py-1 text-xs rounded font-medium ${
                      doc.verified
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                    }`}
                  >
                    {doc.verified ? 'Unverify' : 'Verify'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </>
  );
};

export { DOC_TYPES };

export default DocumentUploader;