import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import {
  SparklesIcon,
  PaperAirplaneIcon,
  DocumentIcon,
  ClipboardDocumentIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const AIAssistant = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm your AI Procurement Assistant. I can help you with:\n\n" +
                "📊 Analyzing bid documents\n" +
                "🔍 Checking regulatory compliance\n" +
                "💰 Comparing prices and TCO\n" +
                "📈 Generating evaluation reports\n" +
                "⚠️ Identifying potential risks\n\n" +
                "How can I assist you today?"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedTender, setSelectedTender] = useState('');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Fetch available tenders for context
  const { data: tenders } = useQuery('active-tenders', async () => {
    const response = await axios.get('/api/tenders/active');
    return response.data.data;
  });

  // AI Chat mutation
  const chatMutation = useMutation(
    async (message) => {
      const response = await axios.post('/api/ai/chat', {
        message,
        tenderId: selectedTender,
        conversationHistory: messages.slice(-5) // Last 5 messages for context
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.response,
          actions: data.suggestedActions
        }]);
        setIsTyping(false);
      },
      onError: () => {
        toast.error('Failed to get AI response');
        setIsTyping(false);
      }
    }
  );

  // Document analysis mutation
  const analyzeDocumentMutation = useMutation(
    async (file) => {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('tenderId', selectedTender);
      
      const response = await axios.post('/api/ai/analyze-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `📄 **Document Analysis Complete**\n\n${data.summary}\n\n` +
                   `Compliance Score: ${data.complianceScore}%\n` +
                   `Key Findings:\n${data.findings.map(f => `• ${f}`).join('\n')}`,
          analysis: data
        }]);
        setIsTyping(false);
      }
    }
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    
    const userMessage = inputValue.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInputValue('');
    setIsTyping(true);
    
    chatMutation.mutate(userMessage);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    setMessages(prev => [...prev, {
      role: 'user',
      content: `Uploaded document: ${file.name}`
    }]);
    
    setIsTyping(true);
    analyzeDocumentMutation.mutate(file);
  };

  const handleQuickAction = (action) => {
    setInputValue(action);
    handleSendMessage();
  };

  const quickActions = [
    { label: '📊 Compare Bids', query: 'Compare all bids for this tender and highlight the best value' },
    { label: '🔍 Check Compliance', query: 'Check regulatory compliance for all bidders' },
    { label: '💰 Analyze Pricing', query: 'Analyze pricing patterns and identify outliers' },
    { label: '⚠️ Risk Assessment', query: 'Generate risk assessment for top 3 bidders' },
    { label: '📈 TCO Analysis', query: 'Calculate total cost of ownership for main items' },
    { label: '✅ Recommendation', query: 'Provide final recommendation with justification' },
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-linear-to-r from-blue-500 to-purple-600 rounded-lg">
              <SparklesIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">AI Procurement Assistant</h1>
              <p className="text-sm text-gray-500">Powered by GPT-4 • HIPAA Compliant</p>
            </div>
          </div>
          
          <select
            value={selectedTender}
            onChange={(e) => setSelectedTender(e.target.value)}
            className="px-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select Tender Context</option>
            {tenders?.map(tender => (
              <option key={tender._id} value={tender._id}>
                {tender.tenderNumber} - {tender.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <AnimatePresence>
            {messages.map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-3xl ${
                  message.role === 'user' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white text-gray-900 border'
                } rounded-2xl px-4 py-3 shadow-sm`}>
                  {message.role === 'assistant' && (
                    <div className="flex items-center space-x-2 mb-2">
                      <SparklesIcon className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-medium text-blue-600">AI Assistant</span>
                    </div>
                  )}
                  
                  <div className="prose prose-sm max-w-none">
                    {message.content.split('\n').map((line, i) => (
                      <p key={i} className={i === 0 ? 'mt-0' : ''}>{line}</p>
                    ))}
                  </div>
                  
                  {message.analysis && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        {message.analysis.complianceScore > 80 ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-600" />
                        ) : (
                          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />
                        )}
                        <span className="font-medium">Compliance Score: {message.analysis.complianceScore}%</span>
                      </div>
                      
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(JSON.stringify(message.analysis, null, 2));
                          toast.success('Analysis copied to clipboard');
                        }}
                        className="text-xs text-blue-600 hover:text-blue-700 flex items-center"
                      >
                        <ClipboardDocumentIcon className="h-3 w-3 mr-1" />
                        Copy Analysis
                      </button>
                    </div>
                  )}
                  
                  {message.actions && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.actions.map((action, i) => (
                        <button
                          key={i}
                          onClick={() => handleQuickAction(action.query)}
                          className="text-xs px-3 py-1 bg-blue-50 text-blue-700 rounded-full hover:bg-blue-100"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-white border rounded-2xl px-4 py-3">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </motion.div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="border-t bg-white px-6 py-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap gap-2 mb-3">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => handleQuickAction(action.query)}
                className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-colors"
              >
                {action.label}
              </button>
            ))}
          </div>
          
          {/* Input Area */}
          <div className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask me anything about procurement, bids, or compliance..."
                className="w-full px-4 py-3 pr-12 border rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="1"
                style={{ minHeight: '50px', maxHeight: '120px' }}
              />
              
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.xls,.xlsx"
              />
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-12 bottom-3 p-1.5 text-gray-400 hover:text-gray-600"
              >
                <DocumentIcon className="h-5 w-5" />
              </button>
            </div>
            
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || chatMutation.isLoading}
              className={`p-3 rounded-xl ${
                inputValue.trim() && !chatMutation.isLoading
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              } transition-colors`}
            >
              {chatMutation.isLoading ? (
                <ArrowPathIcon className="h-5 w-5 animate-spin" />
              ) : (
                <PaperAirplaneIcon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;