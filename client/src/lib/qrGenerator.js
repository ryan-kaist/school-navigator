import QRCode from 'qrcode';

/**
 * Generate a QR code data URL for a checkpoint node.
 * The QR encodes a navigation URL: {origin}/navi?start={nodeId}
 */
export async function generateQRDataUrl(nodeId, baseUrl = window.location.origin) {
  const url = `${baseUrl}/navi?start=${nodeId}`;

  const dataUrl = await QRCode.toDataURL(url, {
    width: 512,
    margin: 2,
    color: {
      dark: '#1e1b4b',  // primary-950
      light: '#ffffff',
    },
    errorCorrectionLevel: 'H',
  });

  return { dataUrl, url };
}

/**
 * Download a QR code image as PNG.
 */
export function downloadQR(dataUrl, nodeName = 'checkpoint') {
  const safeName = nodeName.replace(/[^a-zA-Z0-9가-힣]/g, '_');
  const link = document.createElement('a');
  link.download = `QR_${safeName}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
