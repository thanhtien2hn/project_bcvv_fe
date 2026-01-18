'use client';

import { useState } from 'react';
import { Upload, FileText, Download, AlertCircle, CheckCircle2, Loader2, Eye, X, ZoomIn, RefreshCw, TrendingUp, MapPin } from 'lucide-react';

interface Change {
  type: string;
  slide: number | string;
  shape?: number;
  original?: string;
  modified?: string;
  changes?: string;
  diff?: string;
  severity?: 'high' | 'medium' | 'low';
  screenshot?: string;
}

interface ComparisonResult {
  success: boolean;
  report_id: string;
  summary: {
    total: number;
    content: number;
    format: number;
    structure: number;
    severity: {
      high: number;
      medium: number;
      low: number;
    };
  };
  changes: Change[];
  metadata: {
    original_filename: string;
    modified_filename: string;
    compared_at: string;
  };
}

export default function Homepage() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [modifiedFile, setModifiedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  const handleFileChange = (type: 'original' | 'modified', file: File | null) => {
    if (type === 'original') {
      setOriginalFile(file);
    } else {
      setModifiedFile(file);
    }
    setError(null);
  };

  const handleCompare = async () => {
    if (!originalFile || !modifiedFile) {
      setError('Vui lòng chọn cả hai file để so sánh');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('original', originalFile);
      formData.append('modified', modifiedFile);

      const response = await fetch(`${API_BASE_URL}/compare`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Lỗi khi so sánh file');
      }

      const data: ComparisonResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!result?.report_id) return;
    window.open(`${API_BASE_URL}/download-report/${result.report_id}`, '_blank');
  };

  const handleReset = () => {
    setOriginalFile(null);
    setModifiedFile(null);
    setResult(null);
    setError(null);
    setFilterType('all');
    setFilterSeverity('all');
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTypeColor = (type: string) => {
    if (type.includes('Nội dung')) return 'bg-pink-100 text-pink-800 border-pink-300';
    if (type.includes('Font')) return 'bg-orange-100 text-orange-800 border-orange-300';
    if (type.includes('Vị trí')) return 'bg-blue-100 text-blue-800 border-blue-300';
    if (type.includes('Cấu trúc')) return 'bg-purple-100 text-purple-800 border-purple-300';
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getDescription = (change: Change) => {
    return change.changes || change.diff || `${change.original} → ${change.modified}`;
  };

  const filteredChanges = result?.changes.filter(change => {
    const typeMatch = filterType === 'all' || change.type.includes(filterType);
    const severityMatch = filterSeverity === 'all' || change.severity === filterSeverity;
    return typeMatch && severityMatch;
  }) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 mb-6 border border-indigo-100">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mb-4">
              <FileText className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
              PowerPoint Comparison Tool
            </h1>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              So sánh chi tiết hai file PowerPoint - Mỗi thay đổi được highlight riêng trên slide gốc
            </p>
          </div>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 mb-6 border border-indigo-100">
          <div className="grid md:grid-cols-2 gap-4 md:gap-6 mb-6">
            <FileUploadBox
              title="📄 File Gốc"
              file={originalFile}
              onChange={(file) => handleFileChange('original', file)}
              accept=".pptx"
            />

            <FileUploadBox
              title="📝 File Đã Chỉnh Sửa"
              file={modifiedFile}
              onChange={(file) => handleFileChange('modified', file)}
              accept=".pptx"
            />
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-2xl flex items-start gap-3 animate-shake">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-red-800 font-medium">{error}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleCompare}
              disabled={!originalFile || !modifiedFile || loading}
              className="flex-1 py-4 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-semibold text-base md:text-lg shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="hidden sm:inline">Đang phân tích...</span>
                  <span className="sm:hidden">Đang xử lý...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-6 h-6" />
                  So Sánh Ngay
                </>
              )}
            </button>

            {result && (
              <button
                onClick={handleReset}
                className="py-4 px-6 bg-gray-600 text-white rounded-2xl font-semibold hover:bg-gray-700 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Section */}
        {result && (
          <div className="space-y-6">
            {/* Summary Cards */}

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border-2 border-indigo-200">
              <div className="flex items-start gap-4">
                <div className="bg-indigo-600 rounded-xl p-3 flex-shrink-0">
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-indigo-900 mb-2 text-lg">
                    💡 Cách Xem Box Highlight
                  </h3>
                  <p className="text-gray-700 mb-3">
                    Mỗi thay đổi hiện có <strong>ảnh slide gốc riêng</strong> với box màu highlight tại vị trí chính xác của shape bị thay đổi.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm">
                      <div className="w-6 h-6 border-4 border-red-600 rounded flex-shrink-0"></div>
                      <span><strong className="text-red-700">Đỏ:</strong> Nội dung</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm">
                      <div className="w-6 h-6 border-4 border-orange-500 rounded flex-shrink-0"></div>
                      <span><strong className="text-orange-700">Cam:</strong> Font</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm">
                      <div className="w-6 h-6 border-4 border-blue-600 rounded flex-shrink-0"></div>
                      <span><strong className="text-blue-700">Xanh:</strong> Vị trí</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Filter and Actions */}
            <div className="bg-white rounded-3xl shadow-xl p-6 border border-indigo-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="px-4 py-2 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                  >
                    <option value="all">Tất cả loại</option>
                    <option value="Nội dung">Nội dung</option>
                    <option value="Font">Định dạng Font</option>
                    <option value="Vị trí">Vị trí/Kích thước</option>
                    <option value="Cấu trúc">Cấu trúc</option>
                  </select>

                  <select
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                    className="px-4 py-2 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                  >
                    <option value="all">Tất cả mức độ</option>
                    <option value="high">Nghiêm trọng</option>
                    <option value="medium">Trung bình</option>
                    <option value="low">Thấp</option>
                  </select>
                </div>

                <button
                  onClick={handleDownloadReport}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  <Download className="w-5 h-5" />
                  Tải Báo Cáo Excel
                </button>
              </div>

              <p className="mt-4 text-sm text-gray-600">
                Hiển thị <span className="font-bold text-indigo-600">{filteredChanges.slice(0, 100).length}</span> / {filteredChanges.length} thay đổi
              </p>
            </div>

            {/* Changes Table */}
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-indigo-100">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                      <th className="px-4 py-4 text-left font-semibold">Loại</th>
                      <th className="px-4 py-4 text-left font-semibold">Mức độ</th>
                      <th className="px-4 py-4 text-left font-semibold">Slide</th>
                      <th className="px-4 py-4 text-left font-semibold">Shape</th>
                      <th className="px-4 py-4 text-left font-semibold" style={{minWidth: '280px'}}>Mô tả</th>
                      <th className="px-4 py-4 text-left font-semibold" style={{minWidth: '450px'}}>Slide Gốc với Box Highlight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChanges.slice(0, 100).map((change, index) => {
                      const description = getDescription(change);
                      const isLongText = description.length > 80;
                      
                      return (
                        <tr
                          key={index}
                          className="border-b border-gray-100 hover:bg-indigo-50 transition-all duration-200 relative group"
                          onMouseEnter={() => setHoveredRow(index)}
                          onMouseLeave={() => setHoveredRow(null)}
                        >
                          <td className="px-4 py-4">
                            <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-bold border-2 ${getTypeColor(change.type)} transition-all group-hover:scale-105`}>
                              {change.type}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-bold border-2 ${getSeverityColor(change.severity)} transition-all group-hover:scale-105`}>
                              {change.severity?.toUpperCase() || 'N/A'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="font-semibold text-gray-700">{change.slide}</span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-gray-600">{change.shape || '-'}</span>
                          </td>
                          <td className="px-4 py-4 text-sm relative">
                            <div className="line-clamp-2 cursor-help text-gray-700">
                              {description}
                            </div>
                            
                            {isLongText && hoveredRow === index && (
                              <div className="absolute z-50 left-0 top-full mt-2 w-96 bg-gray-900 text-white p-4 rounded-xl shadow-2xl border-2 border-indigo-400 animate-fadeIn">
                                <div className="text-xs font-semibold text-indigo-300 mb-2 flex items-center gap-2">
                                  <ZoomIn className="w-4 h-4" />
                                  Chi tiết đầy đủ:
                                </div>
                                <div className="text-sm whitespace-pre-wrap break-words max-h-64 overflow-y-auto custom-scrollbar">
                                  {description}
                                </div>
                                <div className="absolute -top-2 left-4 w-4 h-4 bg-gray-900 border-l-2 border-t-2 border-indigo-400 transform rotate-45"></div>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            {change.screenshot ? (
                              <div className="flex flex-col gap-2">
                                <div className="relative group/img">
                                  <img
                                    src={`data:image/png;base64,${change.screenshot}`}
                                    alt={`Slide ${change.slide} - Shape ${change.shape} highlight`}
                                    className="w-full h-auto rounded-xl shadow-md border-2 border-indigo-200 cursor-pointer hover:border-indigo-400 transition-all hover:scale-[1.02] hover:shadow-xl"
                                    onClick={() => setSelectedImage(change.screenshot!)}
                                    style={{maxWidth: '420px'}}
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover/img:bg-opacity-20 transition-all rounded-xl flex items-center justify-center opacity-0 group-hover/img:opacity-100">
                                    <div className="bg-white rounded-full p-3 shadow-xl">
                                      <Eye className="w-6 h-6 text-indigo-600" />
                                    </div>
                                  </div>
                                </div>
                                <button
                                  onClick={() => setSelectedImage(change.screenshot!)}
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm rounded-lg hover:shadow-lg transition-all hover:scale-105 active:scale-95 font-medium"
                                >
                                  <Eye className="w-4 h-4" />
                                  Xem Full Size
                                </button>
                                <div className="text-xs text-gray-500 text-center mt-1">
                                  📍 Box {change.type === 'Nội dung' ? '🔴' : change.type.includes('Font') ? '🟠' : '🔵'} tại Shape #{change.shape}
                                </div>
                              </div>
                            ) : (
                              <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                                <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                <p className="text-gray-400 text-sm italic">Không có hình ảnh</p>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredChanges.length > 100 && (
                <div className="p-4 bg-indigo-50 border-t-2 border-indigo-100 text-center">
                  <p className="text-gray-700 font-medium">
                    Hiển thị 100/{filteredChanges.length} thay đổi. 
                    <button onClick={handleDownloadReport} className="ml-2 text-indigo-600 hover:text-indigo-800 font-bold underline">
                      Tải báo cáo Excel
                    </button> để xem đầy đủ.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4 animate-fadeIn"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative w-full max-w-6xl bg-white rounded-3xl p-6 shadow-2xl animate-slideUp" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute -top-4 -right-4 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-full w-14 h-14 flex items-center justify-center hover:shadow-xl shadow-lg transition-all hover:scale-110 active:scale-95 z-10"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="mb-6 text-center">
              <h3 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                Slide Gốc với Box Highlight
              </h3>
              <p className="text-gray-600">Vị trí thay đổi được đánh dấu bằng box viền màu rõ ràng</p>
            </div>
            
            <div className="overflow-auto max-h-[65vh] bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-4 custom-scrollbar">
              <img
                src={`data:image/png;base64,${selectedImage}`}
                alt="Full slide with highlight"
                className="w-full h-auto mx-auto rounded-xl shadow-2xl border-4 border-white"
              />
            </div>
            
            <div className="mt-6 flex gap-3 justify-center">
              <button
                onClick={() => setSelectedImage(null)}
                className="px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-all font-semibold hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                <X className="w-5 h-5" />
                Đóng
              </button>
              <button
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = `data:image/png;base64,${selectedImage}`;
                  link.download = `slide-highlight-${Date.now()}.png`;
                  link.click();
                }}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                Tải Ảnh
              </button>
            </div>
            
            <div className="mt-6 p-5 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border-2 border-indigo-200">
              <h4 className="font-bold text-indigo-900 mb-3 flex items-center gap-2 text-lg">
                🎨 Giải thích Box Highlight
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm mb-4">
                <div className="flex items-center gap-3 bg-white p-3 rounded-lg shadow-sm">
                  <div className="w-10 h-10 border-4 border-red-600 rounded-lg bg-red-50 flex-shrink-0"></div>
                  <span className="text-gray-700"><strong className="text-red-700">Đỏ:</strong> Nội dung thay đổi</span>
                </div>
                <div className="flex items-center gap-3 bg-white p-3 rounded-lg shadow-sm">
                  <div className="w-10 h-10 border-4 border-orange-500 rounded-lg bg-orange-50 flex-shrink-0"></div>
                  <span className="text-gray-700"><strong className="text-orange-700">Cam:</strong> Định dạng Font</span>
                </div>
                <div className="flex items-center gap-3 bg-white p-3 rounded-lg shadow-sm">
                  <div className="w-10 h-10 border-4 border-blue-600 rounded-lg bg-blue-50 flex-shrink-0"></div>
                  <span className="text-gray-700"><strong className="text-blue-700">Xanh:</strong> Vị trí/Kích thước</span>
                </div>
              </div>
              <div className="text-xs text-gray-700 bg-white p-3 rounded-lg shadow-sm">
                💡 <strong>Lưu ý:</strong> Đây là ảnh THẬT từ slide gốc (không phải render), với box được vẽ chính xác tại vị trí shape bị thay đổi. Label hiển thị số shape và loại thay đổi.
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(20px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
        
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #6366f1, #8b5cf6);
          border-radius: 10px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #4f46e5, #7c3aed);
        }
      `}</style>
    </div>
  );
}

function FileUploadBox({
  title,
  file,
  onChange,
  accept,
}: {
  title: string;
  file: File | null;
  onChange: (file: File | null) => void;
  accept: string;
}) {
  return (
    <div className="border-3 border-dashed border-indigo-300 rounded-2xl p-6 text-center bg-gradient-to-br from-indigo-50 to-purple-50 hover:from-indigo-100 hover:to-purple-100 transition-all duration-300 hover:scale-105 hover:shadow-lg">
      <h3 className="text-xl font-bold text-indigo-700 mb-4">{title}</h3>
      <label className="cursor-pointer">
        <input
          type="file"
          accept={accept}
          onChange={(e) => onChange(e.target.files?.[0] || null)}
          className="hidden"
        />
        <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300 hover:scale-105 active:scale-95">
          <Upload className="w-5 h-5" />
          Chọn File
        </div>
      </label>
      <p className="mt-4 text-gray-700 text-sm min-h-[24px] font-medium">
        {file ? (
          <span className="flex items-center justify-center gap-2 text-green-700 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4" />
            {file.name}
          </span>
        ) : (
          <span className="text-gray-500">Chưa chọn file</span>
        )}
      </p>
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-md hover:shadow-xl transition-all duration-300 hover:scale-105 border-2 border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs md:text-sm text-gray-600 font-medium">{label}</p>
        <span className="text-xl">{icon}</span>
      </div>
      <p className={`text-2xl md:text-3xl font-bold ${color.replace('bg-', 'text-')}`}>{value}</p>
    </div>
  );
}

function SeverityCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`${color} text-white rounded-2xl p-4 shadow-md hover:shadow-xl transition-all duration-300 hover:scale-105`}>
      <p className="text-xs md:text-sm opacity-90 mb-1 font-medium">{label}</p>
      <p className="text-2xl md:text-3xl font-bold">{value}</p>
    </div>
  );
}