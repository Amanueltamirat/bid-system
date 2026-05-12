import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
} from '@tanstack/react-table';
import { CheckCircleIcon, XCircleIcon, MinusCircleIcon } from '@heroicons/react/24/outline';

const EvaluationMatrix = ({ bids, criteria, scores }) => {
  const columnHelper = createColumnHelper();
  
  const columns = useMemo(() => {
    const baseColumns = [
      columnHelper.accessor('criteria', {
        header: 'Evaluation Criteria',
        cell: info => (
          <div className="font-medium text-gray-900">
            {info.getValue()}
            <div className="text-xs text-gray-500">
              Max Score: {info.row.original.maxScore}
            </div>
          </div>
        ),
      }),
    ];
    
    // Add bidder columns
    bids?.forEach(bid => {
      baseColumns.push(
        columnHelper.accessor(row => row.scores[bid._id], {
          id: `bid_${bid._id}`,
          header: () => (
            <div className="text-center">
              <div className="font-semibold text-sm">{bid.bidder?.companyName}</div>
            </div>
          ),
          cell: info => {
            const score = info.getValue();
            const maxScore = info.row.original.maxScore;
            const percentage = (score / maxScore) * 100;
            
            return (
              <div className="text-center">
                <div className="font-mono text-lg">
                  {score || '-'}
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                  <div
                    className={`h-1.5 rounded-full ${
                      percentage >= 80 ? 'bg-green-500' :
                      percentage >= 60 ? 'bg-blue-500' :
                      percentage >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          },
        })
      );
    });
    
    return baseColumns;
  }, [bids]);
  
  const data = useMemo(() => {
    if (!criteria) return [];
    
    return criteria.map(criterion => ({
      criteria: criterion.name,
      maxScore: criterion.maxScore,
      scores: Object.fromEntries(
        bids?.map(bid => [
          bid._id,
          scores[bid._id]?.[criterion.id] || 0
        ]) || []
      )
    }));
  }, [criteria, bids, scores]);
  
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th
                  key={header.id}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext()
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {table.getRowModel().rows.map(row => (
            <motion.tr
              key={row.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="hover:bg-gray-50"
            >
              {row.getVisibleCells().map(cell => (
                <td key={cell.id} className="px-6 py-4 whitespace-nowrap">
                  {flexRender(
                    cell.column.columnDef.cell,
                    cell.getContext()
                  )}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EvaluationMatrix;