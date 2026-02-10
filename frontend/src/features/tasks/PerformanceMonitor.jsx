import React from 'react';
import { useSelector } from 'react-redux';
import {
  selectPerformanceMetrics,
  selectCacheStatus,
  selectLastFetchDuration,
  selectLastFetchSource,
  selectFetchHistory,
} from './taskSlice';
import './PerformanceMonitor.css';

function PerformanceMonitor() {
  const performanceMetrics = useSelector(selectPerformanceMetrics);
  const cacheStatus = useSelector(selectCacheStatus);
  const lastDuration = useSelector(selectLastFetchDuration);
  const lastSource = useSelector(selectLastFetchSource);
  const history = useSelector(selectFetchHistory);

  // Don't render if no data yet
  if (!lastDuration) {
    return (
      <div className="performance-monitor">
        <h3>⚡ Performance Monitor</h3>
        <p className="waiting-message">Waiting for first request...</p>
      </div>
    );
  }

  const isFast = lastSource === 'cache';
  const speedLabel = isFast ? 'BLAZING FAST' : 'SLOW (Complex SQL)';
  const dbEntry = history.find((h) => h.source === 'database');
  const speedupFactor =
    history.length >= 2 && dbEntry
      ? Math.round(dbEntry.duration / lastDuration)
      : null;

  return (
    <div className="performance-monitor">
      <h3>⚡ Performance Monitor</h3>

      {/* Current Status - Big visual impact */}
      <div className={`current-status ${isFast ? 'fast' : 'slow'}`}>
        <div className="status-header">
          <span className="status-emoji">{isFast ? '🚀' : '🐌'}</span>
          <span className="status-label">{speedLabel}</span>
        </div>

        <div className="status-metrics">
          <div className="metric">
            <div className="metric-label">Source</div>
            <div className={`metric-value source-${lastSource}`}>
              {lastSource === 'cache' ? 'Redis Cache' : 'SQL Database'}
            </div>
          </div>

          <div className="metric">
            <div className="metric-label">Duration</div>
            <div
              className={`metric-value duration-${isFast ? 'fast' : 'slow'}`}
            >
              {lastDuration}ms
            </div>
          </div>

          {speedupFactor && isFast && (
            <div className="metric">
              <div className="metric-label">Speed Improvement</div>
              <div className="metric-value speedup">
                {speedupFactor}x faster
              </div>
            </div>
          )}
        </div>

        {/* Cache status indicator */}
        <div className="cache-indicator">
          <span
            className={`cache-dot ${cacheStatus.isCached ? 'active' : 'inactive'}`}
          ></span>
          <span className="cache-text">
            {cacheStatus.isCached ? 'Cache Active' : 'Cache Empty'}
          </span>
        </div>
      </div>

      {/* Request History */}
      {history.length > 0 && (
        <div className="request-history">
          <h4>📊 Recent Requests</h4>
          <div className="history-list">
            {history.slice(0, 5).map((record, index) => (
              <div
                key={`${record.timestamp}-${index}`}
                className={`history-item ${record.source}`}
              >
                <span className="history-time">
                  {new Date(record.timestamp).toLocaleTimeString()}
                </span>
                <span className={`history-duration ${record.source}`}>
                  {record.duration}ms
                </span>
                <span className={`history-badge ${record.source}`}>
                  {record.source === 'cache' ? '⚡ Hit' : '🐌 Miss'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Tips */}
      <div className="performance-tips">
        <details>
          <summary>💡 Understanding the Performance Impact</summary>
          <div className="tips-content">
            <p>
              <strong>🐌 Slow (Database):</strong> Simulates complex stored
              procedures with joins, aggregations, and business logic (~2000ms)
            </p>
            <p>
              <strong>🚀 Fast (Redis Cache):</strong> Data served from in-memory
              cache (~5ms)
            </p>
            <p>
              <strong>Real-world impact:</strong> In a CRM with 1000s of users,
              Redis caching reduces database load by 95% and improves response
              time by 400x!
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}

export default PerformanceMonitor;
