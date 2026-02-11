import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTasks,
  fetchTaskById,
  clearLookups,
  selectAllTasks,
  selectTasksLoading,
  selectTasksError,
  selectAllTasksMeta,
  selectLookups,
  selectLookupLoading,
} from './taskSlice';

function DemoFlow() {
  const dispatch = useDispatch();
  const tasks = useSelector(selectAllTasks);
  const loading = useSelector(selectTasksLoading);
  const error = useSelector(selectTasksError);
  const meta = useSelector(selectAllTasksMeta);
  const lookups = useSelector(selectLookups);
  const lookupLoading = useSelector(selectLookupLoading);

  const cachedTasks = tasks.filter((t) => t.useCache);
  const nonCachedTasks = tasks.filter((t) => !t.useCache);

  const handleFetchAll = () => {
    dispatch(clearLookups());
    dispatch(fetchTasks());
  };

  const handleFetchById = (id) => {
    dispatch(fetchTaskById(id));
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-white">Redis Caching Demo</h1>
          <p className="text-sm text-gray-400">
            Same endpoint, same code path, different speed — the{' '}
            <code className="text-amber-400 bg-gray-800 px-1 rounded text-xs">useCache</code> flag drives the decision
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-2 rounded text-sm">
            {typeof error === 'string' ? error : JSON.stringify(error)}
          </div>
        )}

        {/* Step 1 */}
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Step 1 — <span className="text-blue-400">GET /tasks</span>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Always hits DB. Selectively caches tasks with <code className="text-amber-400">useCache: true</code> in Redis.
              </p>
            </div>
            <button
              onClick={handleFetchAll}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium px-4 py-2 rounded transition-colors cursor-pointer"
            >
              {loading ? 'Loading...' : 'Fetch All Tasks'}
            </button>
          </div>

          {meta && (
            <div className="bg-gray-800 rounded p-3 space-y-3">
              <div className="flex gap-4 text-xs">
                <span className="text-gray-400">
                  Source: <span className="text-white font-medium">{meta.source}</span>
                </span>
                <span className="text-gray-400">
                  DB Duration: <span className="text-yellow-300 font-medium">{meta.dbDuration}ms</span>
                </span>
              </div>
              <div className="space-y-2">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between bg-gray-900 rounded px-3 py-2 text-sm"
                  >
                    <span className="text-gray-200 truncate mr-3">{task.text}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {task.useCache ? (
                        <span className="bg-green-900/60 text-green-300 text-xs px-2 py-0.5 rounded">
                          useCache: true
                        </span>
                      ) : (
                        <span className="bg-red-900/60 text-red-300 text-xs px-2 py-0.5 rounded">
                          useCache: false
                        </span>
                      )}
                      {task.cachedInRedis ? (
                        <span className="bg-emerald-900/60 text-emerald-300 text-xs px-2 py-0.5 rounded">
                          Cached in Redis
                        </span>
                      ) : (
                        <span className="bg-gray-700 text-gray-400 text-xs px-2 py-0.5 rounded">
                          Not cached
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Steps 2 & 3 — only show after Step 1 */}
        {tasks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Step 2: Cached task */}
            <section className="bg-gray-900 border border-green-900/50 rounded-lg p-5 space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Step 2 — <span className="text-green-400">Redis Hit</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  GET /tasks/:id for a cached task
                </p>
              </div>
              <div className="space-y-2">
                {cachedTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => handleFetchById(task.id)}
                    disabled={lookupLoading}
                    className="w-full text-left bg-green-950/40 hover:bg-green-900/40 border border-green-900/50 rounded px-3 py-2 text-sm text-green-200 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {task.text}
                  </button>
                ))}
              </div>
            </section>

            {/* Step 3: Non-cached task */}
            <section className="bg-gray-900 border border-red-900/50 rounded-lg p-5 space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Step 3 — <span className="text-red-400">DB Hit</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  GET /tasks/:id for a non-cached task
                </p>
              </div>
              <div className="space-y-2">
                {nonCachedTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => handleFetchById(task.id)}
                    disabled={lookupLoading}
                    className="w-full text-left bg-red-950/40 hover:bg-red-900/40 border border-red-900/50 rounded px-3 py-2 text-sm text-red-200 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {task.text}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Lookup Results */}
        {lookups.length > 0 && (
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Lookup Results</h2>
              <button
                onClick={() => dispatch(clearLookups())}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="space-y-2">
              {lookups.map((lookup, i) => {
                const isCache = lookup.source === 'cache';
                return (
                  <div
                    key={`${lookup.timestamp}-${i}`}
                    className={`flex items-center justify-between rounded px-3 py-2 text-sm ${
                      isCache
                        ? 'bg-green-950/30 border border-green-900/40'
                        : 'bg-red-950/30 border border-red-900/40'
                    }`}
                  >
                    <span className="text-gray-300 truncate mr-3">
                      {lookup.task.text}
                    </span>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span
                        className={
                          isCache ? 'text-green-400 font-medium' : 'text-red-400 font-medium'
                        }
                      >
                        {lookup.source}
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          isCache ? 'text-green-300' : 'text-red-300'
                        }`}
                      >
                        {lookup.duration}ms
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Comparison callout */}
            {lookups.some((l) => l.source === 'cache') &&
              lookups.some((l) => l.source === 'database') && (
                <div className="bg-amber-950/30 border border-amber-900/40 rounded px-3 py-2 text-xs text-amber-200">
                  {(() => {
                    const cacheLookup = lookups.find((l) => l.source === 'cache');
                    const dbLookup = lookups.find((l) => l.source === 'database');
                    const factor = dbLookup.duration > 0
                      ? Math.round(dbLookup.duration / Math.max(cacheLookup.duration, 1))
                      : '?';
                    return (
                      <>
                        Redis: <strong>{cacheLookup.duration}ms</strong> vs DB:{' '}
                        <strong>{dbLookup.duration}ms</strong> — cache is{' '}
                        <strong>{factor}x faster</strong>
                      </>
                    );
                  })()}
                </div>
              )}
          </section>
        )}
      </div>
    </div>
  );
}

export default DemoFlow;