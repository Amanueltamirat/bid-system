import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  LinkIcon,
  EnvelopeIcon,
  DocumentDuplicateIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  PrinterIcon
} from '@heroicons/react/24/outline';
import {
  FacebookIcon,
  TwitterIcon,
  LinkedinIcon,
  WhatsappIcon,
  TelegramIcon,
  EmailIcon
} from 'react-share'; // Install: npm install react-share
import toast from 'react-hot-toast';

const ShareModal = ({ isOpen, onClose, shareUrl, reportTitle, reportData }) => {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState('');
  const [showEmailInput, setShowEmailInput] = useState(false);

  // Get the full share URL
  const fullShareUrl = shareUrl || window.location.href;
  const title = reportTitle || 'Hospital Procurement Report';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = fullShareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      toast.success('Link copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`Procurement Report: ${title}`);
    const body = encodeURIComponent(
      `Hello,\n\nPlease find the procurement report at the following link:\n\n${fullShareUrl}\n\nRegards`
    );
    window.open(`mailto:${email}?subject=${subject}&body=${body}`);
    setEmail('');
    setShowEmailInput(false);
    onClose();
    toast.success('Email client opened!');
  };

  // Social share URLs
  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullShareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(fullShareUrl)}&text=${encodeURIComponent(title)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullShareUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title}: ${fullShareUrl}`)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(fullShareUrl)}&text=${encodeURIComponent(title)}`,
    email: `mailto:?subject=${encodeURIComponent(`Procurement Report: ${title}`)}&body=${encodeURIComponent(`Please find the report at: ${fullShareUrl}`)}`
  };

  const shareOptions = [
    {
      name: 'Copy Link',
      icon: copied ? CheckCircleIcon : LinkIcon,
      color: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
      onClick: handleCopyLink,
      description: copied ? 'Copied!' : 'Copy to clipboard'
    },
    {
      name: 'Email',
      icon: EnvelopeIcon,
      color: 'bg-red-100 hover:bg-red-200 text-red-600',
      onClick: () => setShowEmailInput(!showEmailInput),
      description: 'Send via email'
    },
    {
      name: 'WhatsApp',
      icon: null,
      color: 'bg-green-100 hover:bg-green-200 text-green-600',
      onClick: () => window.open(shareLinks.whatsapp, '_blank'),
      description: 'Share on WhatsApp',
      customIcon: '💬'
    },
    {
      name: 'Telegram',
      icon: null,
      color: 'bg-blue-100 hover:bg-blue-200 text-blue-500',
      onClick: () => window.open(shareLinks.telegram, '_blank'),
      description: 'Share on Telegram',
      customIcon: '✈️'
    },
    {
      name: 'Twitter',
      icon: null,
      color: 'bg-sky-100 hover:bg-sky-200 text-sky-500',
      onClick: () => window.open(shareLinks.twitter, '_blank'),
      description: 'Share on Twitter',
      customIcon: '🐦'
    },
    {
      name: 'Facebook',
      icon: null,
      color: 'bg-blue-100 hover:bg-blue-200 text-blue-700',
      onClick: () => window.open(shareLinks.facebook, '_blank'),
      description: 'Share on Facebook',
      customIcon: '📘'
    },
    {
      name: 'LinkedIn',
      icon: null,
      color: 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700',
      onClick: () => window.open(shareLinks.linkedin, '_blank'),
      description: 'Share on LinkedIn',
      customIcon: '💼'
    },
    {
      name: 'Print',
      icon: PrinterIcon,
      color: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
      onClick: () => {
        window.print();
        onClose();
      },
      description: 'Print report'
    }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Share Report</h3>
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <XMarkIcon className="h-5 w-5 text-white" />
                </button>
              </div>
              <p className="text-sm text-blue-100 mt-1 truncate">
                {title}
              </p>
            </div>

            {/* Share Options */}
            <div className="p-6">
              <div className="grid grid-cols-4 gap-3 mb-6">
                {shareOptions.map((option, index) => (
                  <motion.button
                    key={option.name}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={option.onClick}
                    className={`flex flex-col items-center p-3 rounded-xl transition-colors ${option.color}`}
                    title={option.description}
                  >
                    {option.customIcon ? (
                      <span className="text-2xl mb-1">{option.customIcon}</span>
                    ) : option.icon ? (
                      <option.icon className="h-6 w-6 mb-1" />
                    ) : null}
                    <span className="text-xs font-medium">{option.name}</span>
                  </motion.button>
                ))}
              </div>

              {/* Email Input */}
              <AnimatePresence>
                {showEmailInput && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mb-4"
                  >
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Send to Email Address
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="recipient@example.com"
                          className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          onClick={handleEmailShare}
                          disabled={!email}
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Direct Link */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Or share this link
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={fullShareUrl}
                    readOnly
                    className="flex-1 px-3 py-2 bg-gray-50 border rounded-lg text-sm text-gray-600"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center"
                  >
                    {copied ? (
                      <CheckCircleIcon className="h-4 w-4" />
                    ) : (
                      <ClipboardDocumentIcon className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-gray-50 border-t text-center">
              <p className="text-xs text-gray-500">
                Share link expires in 7 days
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ShareModal;