export default function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card space-y-4">
      <p role="alert">{message}</p>
      <button type="button" className="btn-outline" onClick={onRetry}>Try again</button>
    </div>
  );
}
