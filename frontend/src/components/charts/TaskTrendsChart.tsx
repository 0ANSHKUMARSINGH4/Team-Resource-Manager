import React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useDarkMode } from '@/hooks/useDarkMode'

export interface TaskTrendItem {
  name: string
  tasks: number
  completed: number
}

interface TaskTrendsChartProps {
  data?: TaskTrendItem[]
}

const DEFAULT_DATA: TaskTrendItem[] = [
  { name: 'Jan', tasks: 40, completed: 24 },
  { name: 'Feb', tasks: 50, completed: 30 },
  { name: 'Mar', tasks: 60, completed: 45 },
  { name: 'Apr', tasks: 45, completed: 30 },
]

const TICK_LIGHT = { fill: '#9CA3AF' }
const TICK_DARK = { fill: '#94a3b8' }

const TOOLTIP_LIGHT: React.CSSProperties = {
  backgroundColor: '#fff',
  borderColor: '#e5e7eb',
  color: '#000',
  borderRadius: '8px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

const TOOLTIP_DARK: React.CSSProperties = {
  backgroundColor: '#1e293b',
  borderColor: '#334155',
  color: '#fff',
  borderRadius: '8px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
}

const CURSOR_STYLE = { fill: 'transparent' }
const RADIUS_BOTTOM: [number, number, number, number] = [0, 0, 4, 4]
const RADIUS_TOP: [number, number, number, number] = [4, 4, 0, 0]

export const TaskTrendsChart: React.FC<TaskTrendsChartProps> = ({ data = DEFAULT_DATA }) => {
  const { isDark } = useDarkMode()
  const tickStyle = isDark ? TICK_DARK : TICK_LIGHT

  return (
    <div className="w-full h-full min-h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={20}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? '#334155' : '#E5E7EB'}
          />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={tickStyle}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={tickStyle}
          />
          <Tooltip
            contentStyle={isDark ? TOOLTIP_DARK : TOOLTIP_LIGHT}
            cursor={CURSOR_STYLE}
          />
          <Bar
            dataKey="tasks"
            stackId="a"
            fill="#E0E7FF"
            radius={RADIUS_BOTTOM}
            isAnimationActive={false}
          />
          <Bar
            dataKey="completed"
            stackId="a"
            fill="#6366F1"
            radius={RADIUS_TOP}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
