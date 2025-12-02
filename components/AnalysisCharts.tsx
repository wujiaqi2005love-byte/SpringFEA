import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface ConvergenceProps {
  data: { meshDensity: number; maxStress: number }[];
  currentStress: number;
}

export const ConvergenceChart: React.FC<ConvergenceProps> = ({ data, currentStress }) => {
  return (
    <div className="h-64 w-full bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Mesh Convergence Analysis</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis 
            dataKey="meshDensity" 
            label={{ value: 'Cells per Coil', position: 'insideBottom', offset: -5, style: { fontSize: 12, fill: '#64748b' } }} 
            stroke="#94a3b8"
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            label={{ value: 'Max Stress (MPa)', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#64748b' } }}
            stroke="#94a3b8"
            tick={{ fontSize: 12 }}
            domain={['auto', 'auto']}
          />
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Line 
            type="monotone" 
            dataKey="maxStress" 
            stroke="#2563eb" 
            strokeWidth={2} 
            dot={{ r: 4, fill: '#2563eb' }} 
            activeDot={{ r: 6 }} 
            name="Von Mises Stress"
          />
          <ReferenceLine y={currentStress} stroke="red" strokeDasharray="3 3" label={{ value: 'Current', fill: 'red', fontSize: 10 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
