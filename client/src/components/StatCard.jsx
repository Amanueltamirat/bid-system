import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/solid';

const StatCard = ({ title, value, icon, trend, color = 'blue' }) => {
  // Premium gradient backgrounds for icons
  const colorGradients = {
    blue: 'bg-gradient-to-br from-blue-500/10 to-blue-600/10 text-blue-600',
    green: 'bg-gradient-to-br from-emerald-500/10 to-emerald-600/10 text-emerald-600',
    yellow: 'bg-gradient-to-br from-amber-500/10 to-amber-600/10 text-amber-600',
    red: 'bg-gradient-to-br from-red-500/10 to-red-600/10 text-red-600',
    purple: 'bg-gradient-to-br from-purple-500/10 to-purple-600/10 text-purple-600',
    indigo: 'bg-gradient-to-br from-indigo-500/10 to-indigo-600/10 text-indigo-600'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, boxShadow: '0 12px 30px -10px rgba(0, 0, 0, 0.08)' }}
      className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-200/60 shadow-[0_4px_20px_rgb(0,0,0,0.02)] transition-all duration-300 group"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${colorGradients[color]} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center text-xs font-semibold px-2.5 py-1 rounded-full ${
            trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
          }`}>
            {trend >= 0 ? (
              <ArrowUpIcon className="h-3 w-3 mr-1" />
            ) : (
              <ArrowDownIcon className="h-3 w-3 mr-1" />
            )}
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1 tracking-wide">{title}</p>
        <p className="text-3xl font-black text-slate-800 tracking-tight">{value}</p>
      </div>
    </motion.div>
  );
};

export default StatCard;