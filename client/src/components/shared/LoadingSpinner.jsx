export default function LoadingSpinner({ size = 'md', text }) {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-[3px]',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} rounded-full border-surface-700 border-t-primary-500 animate-spin`}
      />
      {text && <p className="text-sm text-surface-400">{text}</p>}
    </div>
  );
}
