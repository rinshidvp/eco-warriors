export function RotateOverlay() {
  return (
    <div className="rotate-overlay" role="dialog" aria-live="polite" aria-label="Rotate your phone">
      <div className="rotate-card">
        <div className="rotate-icon" aria-hidden="true">
          📱↻
        </div>
        <h2>Rotate Your Phone</h2>
        <p>Eco Warriors plays best in landscape mode.</p>
      </div>
    </div>
  );
}
