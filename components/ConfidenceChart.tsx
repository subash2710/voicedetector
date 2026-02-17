
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface ConfidenceChartProps {
  score: number; // 0 to 1
  classification: 'Human' | 'AI';
}

const ConfidenceChart: React.FC<ConfidenceChartProps> = ({ score, classification }) => {
  const percentage = Math.round(score * 100);
  const data = [
    { name: 'Confidence', value: percentage },
    { name: 'Remaining', value: 100 - percentage },
  ];

  const COLORS = classification === 'AI' ? ['#ef4444', '#1e293b'] : ['#22c55e', '#1e293b'];

  return (
    <div className="relative w-48 h-48 mx-auto">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            startAngle={90}
            endAngle={450}
            paddingAngle={0}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-3xl font-bold text-white">{percentage}%</span>
        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">Match Confidence</span>
      </div>
    </div>
  );
};

export default ConfidenceChart;
