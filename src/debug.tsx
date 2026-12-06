import React, { Component, ErrorInfo, ReactNode, useCallback, useEffect, useState } from 'react';

export const DebugOverlay: React.FC<{ children?: ReactNode }> = ({ children }) => {
  const [errors, setErrors] = useState<string[]>([]);

  const addError = useCallback((message: string) => {
    setErrors((prev) => [...prev.slice(-9), message]);
  }, []);

  useEffect(() => {
    const onError = (event: ErrorEvent) => addError(event.message);
    const onRejection = (event: PromiseRejectionEvent) => {
      addError(String(event.reason?.message || event.reason));
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [addError]);

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none', zIndex: 1000 }}>
      {errors.length > 0 && (
        <div style={{
          background: 'rgba(140, 20, 20, 0.95)',
          color: '#ffffff',
          padding: '10px 14px',
          fontFamily: 'monospace',
          fontSize: '12px',
          maxHeight: '160px',
          overflowY: 'auto',
          margin: '10px',
          borderRadius: '6px',
          border: '1px solid #ff6666',
          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '6px', color: '#ffcccc' }}>HATA / UYARI</div>
          <ul style={{ margin: 0, paddingLeft: 16px }}>
            {errors.map((err, i) => (
              <li key={i} style={{ marginBottom: '4px', whiteSpace: 'pre-wrap' }}>{err}</li>
            ))}
          </ul>
        </div>
      )}
      {children}
    </div>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class GameErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('React ErrorBoundary yakaladı:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <DebugOverlay>
          <div style={{
            background: 'rgba(140, 20, 20, 0.95)',
            color: '#ffffff',
            padding: '14px',
            fontFamily: 'monospace',
            fontSize: '13px',
            margin: '10px',
            borderRadius: '6px',
            border: '1px solid #ff6666',
          }}>
            <div style={{ fontWeight: 'bold', color: '#ffcccc', marginBottom: '6px' }}>React Hatası</div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{this.state.errorMessage}</div>
          </div>
        </DebugOverlay>
      );
    }
    return this.props.children;
  }
}
