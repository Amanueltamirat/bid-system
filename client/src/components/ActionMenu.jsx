import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EllipsisVerticalIcon } from '@heroicons/react/24/outline';

/**
 * Reusable dropdown menu for grouping secondary actions.
 * Usage:
 * <ActionMenu
 *   items={[
 *     { label: 'Edit', icon: PencilIcon, onClick: () => {} },
 *     { label: 'Delete', icon: TrashIcon, onClick: () => {}, danger: true },
 *     { divider: true },
 *     { label: 'Export', icon: DocumentArrowDownIcon, onClick: () => {} },
 *   ]}
 * />
 */
const ActionMenu = ({ items = [], align = 'right', buttonClassName = '' }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target) &&
        buttonRef.current && !buttonRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!items || items.length === 0) return null;

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        onClick={() => setOpen((o) => !o)}
        className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${buttonClassName}`}
        title="More actions"
      >
        <EllipsisVerticalIcon className="h-5 w-5 text-gray-600" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            className={`absolute z-50 mt-2 min-w-50 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {items.map((item, idx) => {
              if (item.divider) {
                return <div key={idx} className="border-t border-gray-100" />;
              }
              const Icon = item.icon;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                  disabled={item.disabled}
                  className={`w-full flex items-center px-4 py-2.5 text-sm text-left transition-colors ${
                    item.danger
                      ? 'text-red-600 hover:bg-red-50'
                      : 'text-gray-700 hover:bg-gray-50'
                  } ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {Icon && <Icon className="h-4 w-4 mr-3 shrink-0" />}
                  {item.label}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ActionMenu;