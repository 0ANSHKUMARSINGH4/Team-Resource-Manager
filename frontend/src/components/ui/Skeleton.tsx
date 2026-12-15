import React from 'react'
import { cn } from '@/lib/cn'

interface SkeletonProps {
  className?: string
  style?: React.CSSProperties
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, style }) => (
  <div
    className={cn(
      'animate-pulse rounded-lg bg-gray-200 dark:bg-slate-700',
      className
    )}
    style={style}
  />
)

/* ── Pre-built skeleton layouts ── */

const TableRowSkeleton: React.FC = () => (
  <tr className="border-b border-gray-100 dark:border-slate-700">
    <td className="px-6 py-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    </td>
    <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
    <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
    <td className="px-6 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
    <td className="px-6 py-4 text-right"><Skeleton className="h-7 w-16 ml-auto" /></td>
  </tr>
)

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-gray-50 dark:bg-slate-700/70 border-b border-gray-100 dark:border-slate-700">
        <tr>
          {['Name', 'Department', 'Designation', 'Status', 'Action'].map((h) => (
            <th key={h} className="px-6 py-4">
              <Skeleton className="h-4 w-16" />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }).map((_, i) => (
          <TableRowSkeleton key={i} />
        ))}
      </tbody>
    </table>
  </div>
)

Skeleton.displayName = 'Skeleton'
