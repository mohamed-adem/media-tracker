export default function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="panel space-y-4 p-6">
      <p role="alert" className="font-medium">{message}</p>
      <button type="button" className="btn-outline" onClick={onRetry}>Try again</button>
    </div>
  );
}
