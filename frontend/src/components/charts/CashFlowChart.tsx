import React from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useDarkMode } from '@/hooks/useDarkMode'

export interface CashFlowItem {
  name: string
  income: number
  expense: number
}

interface CashFlowChartProps {
  data?: CashFlowItem[]
}

const DEFAULT_DATA: CashFlowItem[] = [
  { name: 'Week 1', income: 4000, expense: 2400 },
  { name: 'Week 2', income: 3000, expense: 1398 },
  { name: 'Week 3', income: 2000, expense: 9800 },
  { name: 'Week 4', income: 2780, expense: 3908 },
]

const TICK_LIGHT = { fill: '#9CA3AF' }
const TICK_DARK = { fill: '#94a3b8' }

const TOOLTIP_LIGHT: React.CSSProperties = {
  backgroundColor: '#fff',
  borderColor: '#e5e7eb',
  color: '#000',
  borderRadius: '8px',
}

const TOOLTIP_DARK: React.CSSProperties = {
  backgroundColor: '#1e293b',
  borderColor: '#334155',
  color: '#fff',
  borderRadius: '8px',
}

export const CashFlowChart: React.FC<CashFlowChartProps> = ({ data = DEFAULT_DATA }) => {
  const { isDark } = useDarkMode()

  return (
    <div className="w-full h-full min-h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#EF4444" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={isDark ? TICK_DARK : TICK_LIGHT}
          />
          <Tooltip contentStyle={isDark ? TOOLTIP_DARK : TOOLTIP_LIGHT} />
          <Area
            type="monotone"
            dataKey="income"
            stroke="#10B981"
            fillOpacity={1}
            fill="url(#colorIncome)"
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="expense"
            stroke="#EF4444"
            fillOpacity={1}
            fill="url(#colorExpense)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
