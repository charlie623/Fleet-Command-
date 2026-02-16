'use client';

interface ProgressBarProps {
  current: number;
  target: number;
}

export default function ProgressBar({ current, target }: ProgressBarProps) {
  const percentage = Math.min((current / target) * 100, 100);

  return (
    <div className="bg-gray-200 rounded-full h-2 w-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          percentage >= 100 ? 'bg-amber-500' : 'bg-green-400'
        }`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
} 