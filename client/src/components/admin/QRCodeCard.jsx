import { useState, useEffect } from 'react';
import { Download, Copy, Check, QrCode } from 'lucide-react';
import { generateQRDataUrl, downloadQR } from '../../lib/qrGenerator';

/**
 * QR code card for a single checkpoint — shows QR preview, URL, download button.
 */
function QRCard({ node }) {
  const [qrData, setQrData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    generateQRDataUrl(node.id).then(setQrData).catch(console.error);
  }, [node.id]);

  const handleDownload = () => {
    if (qrData) downloadQR(qrData.dataUrl, node.name);
  };

  const handleCopyUrl = async () => {
    if (!qrData) return;
    try {
      await navigator.clipboard.writeText(qrData.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS
      const input = document.createElement('input');
      input.value = qrData.url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="glass-light rounded-xl p-4 transition-all duration-300 hover:border-primary-500/30">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 rounded-full bg-primary-500" />
        <h4 className="text-sm font-semibold text-surface-200 truncate">{node.name}</h4>
        {node.floor && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-700/80 text-surface-400">
            {node.floor}층
          </span>
        )}
      </div>

      {/* QR Code */}
      <div className="bg-white rounded-lg p-3 mb-3 flex items-center justify-center">
        {qrData ? (
          <img src={qrData.dataUrl} alt={`QR: ${node.name}`} className="w-full max-w-[180px] h-auto" />
        ) : (
          <div className="w-[180px] h-[180px] flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-surface-300 border-t-primary-500 rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* URL */}
      {qrData && (
        <p className="text-[10px] text-surface-500 mb-3 truncate font-mono px-1">
          {qrData.url}
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleDownload}
          disabled={!qrData}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary-500/15 text-primary-400 text-xs font-medium hover:bg-primary-500/25 disabled:opacity-40 transition-colors"
        >
          <Download size={13} />
          다운로드
        </button>
        <button
          onClick={handleCopyUrl}
          disabled={!qrData}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface-700/50 text-surface-300 text-xs font-medium hover:bg-surface-700 disabled:opacity-40 transition-colors"
        >
          {copied ? <Check size={13} className="text-success-500" /> : <Copy size={13} />}
          {copied ? '복사됨' : 'URL'}
        </button>
      </div>
    </div>
  );
}

/**
 * Grid of QR code cards for all checkpoints.
 */
export default function QRCodeCard({ nodes }) {
  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface-800/80 flex items-center justify-center mb-4">
          <QrCode size={24} className="text-surface-500" />
        </div>
        <p className="text-sm font-medium text-surface-300 mb-1">QR 코드가 없습니다</p>
        <p className="text-xs text-surface-500">
          먼저 체크포인트를 추가한 후 QR 코드를 생성하세요
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="px-1 flex items-center justify-between">
        <p className="text-xs text-surface-400">
          총 <span className="text-primary-400 font-semibold">{nodes.length}</span>개의 QR 코드
        </p>
      </div>
      {nodes.map((node) => (
        <QRCard key={node.id} node={node} />
      ))}
    </div>
  );
}
