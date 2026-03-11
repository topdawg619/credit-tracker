import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileSpreadsheet, X, Check, AlertTriangle } from 'lucide-react';
import { previewUpload, importCards } from '../lib/api';
import { fmt$ } from '../lib/utils';

export default function UploadModal({ onClose, onImported }) {
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [replace, setReplace] = useState(false);
  const [importing, setImporting] = useState(false);
  const [success, setSuccess] = useState('');

  const onDrop = useCallback(async (files) => {
    const file = files[0];
    if (!file) return;
    setFileName(file.name);
    setLoading(true);
    setError('');
    setPreview(null);
    try {
      const result = await previewUpload(file);
      setPreview(result.preview);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to parse file');
    } finally {
      setLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
  });

  const handleImport = async () => {
    if (!preview) return;
    setImporting(true);
    setError('');
    try {
      const result = await importCards(preview, replace);
      setSuccess(`✓ Imported ${result.imported} cards successfully!`);
      setTimeout(() => { onImported(); onClose(); }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed');
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#0a1628] border border-[#1e3a6e]/60 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-[#1e3a6e]/40">
          <div>
            <h2 className="font-semibold text-white text-lg">Import from Excel / CSV</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Supported columns: Card Name, Bank, Balance, Credit Limit, Statement Date, Due Date, Minimum Payment
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Drop zone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-emerald-500/60 bg-emerald-900/20'
                : 'border-[#1e3a6e]/60 hover:border-emerald-700/60 hover:bg-[#0f2040]/50'
            }`}
          >
            <input {...getInputProps()} />
            {loading ? (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <div className="w-8 h-8 border-2 border-emerald-500/40 border-t-emerald-500 rounded-full animate-spin" />
                <span className="text-sm">Parsing {fileName}…</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <Upload className="w-10 h-10 text-[#1e3a6e]" />
                <div>
                  <p className="text-white font-medium">Drop your .xlsx or .csv file here</p>
                  <p className="text-sm text-slate-500 mt-1">or click to browse</p>
                </div>
                {fileName && !loading && !error && (
                  <div className="flex items-center gap-1.5 text-emerald-400 text-sm">
                    <FileSpreadsheet className="w-4 h-4" />
                    {fileName}
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-950/30 border border-red-700/30 rounded-xl text-sm text-red-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 bg-emerald-950/30 border border-emerald-700/30 rounded-xl text-sm text-emerald-400">
              <Check className="w-4 h-4 shrink-0" />
              {success}
            </div>
          )}

          {/* Preview table */}
          {preview && preview.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-white">{preview.length} card{preview.length !== 1 ? 's' : ''} found</h3>
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replace}
                    onChange={(e) => setReplace(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Replace all existing cards
                </label>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#1e3a6e]/40">
                <table className="w-full text-xs">
                  <thead className="bg-[#050d1a]">
                    <tr>
                      {['Card', 'Bank', 'Balance', 'Limit', 'Utilization', 'Statement', 'Due', 'Min Pay'].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-slate-400 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((c, i) => {
                      const util = c.credit_limit > 0 ? (c.balance / c.credit_limit * 100) : 0;
                      return (
                        <tr key={i} className="border-t border-[#1e3a6e]/30 hover:bg-[#0f2040]/30">
                          <td className="px-3 py-2 text-white font-medium">{c.name || '—'}</td>
                          <td className="px-3 py-2 text-slate-300">{c.bank || '—'}</td>
                          <td className="px-3 py-2 text-white">{fmt$(c.balance)}</td>
                          <td className="px-3 py-2 text-slate-300">{fmt$(c.credit_limit)}</td>
                          <td className="px-3 py-2">
                            <span className={`font-semibold ${util >= 30 ? 'text-orange-400' : 'text-emerald-400'}`}>
                              {util.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-300">{c.statement_date || '—'}</td>
                          <td className="px-3 py-2 text-slate-300">{c.due_date || '—'}</td>
                          <td className="px-3 py-2 text-slate-300">{fmt$(c.minimum_payment)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {preview && preview.length > 0 && (
          <div className="p-5 border-t border-[#1e3a6e]/40 flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-[#1e3a6e]/60 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={importing}
              className="px-4 py-2 text-sm font-medium bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {importing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Importing…
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Import {preview.length} Card{preview.length !== 1 ? 's' : ''}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
