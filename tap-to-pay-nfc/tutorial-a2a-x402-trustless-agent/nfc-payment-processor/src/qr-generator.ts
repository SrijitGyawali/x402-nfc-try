/**
 * QR Code Generator for NFC Payment Processor
 * 
 * Generates QR codes containing payment information:
 * {agentAddress, amount, tokenId, chainId}
 */

import QRCode from "qrcode";

export interface PaymentQRData {
  agentAddress: string;
  amount: string;
  tokenId: string;
  chainId: number;
}

export interface PaymentQRResult {
  dataUrl: string;
  jsonData: string;
}

/**
 * Generate QR code for NFC payment
 * 
 * @param data - Payment data containing agentAddress, amount, tokenId, chainId
 * @param options - Optional QR code generation options
 * @returns QR code as data URL and JSON string
 * 
 * @example
 * ```typescript
 * const qr = await generatePaymentQR({
 *   agentAddress: "0x4c74ebd72921d537159ed2053f46c12a7d8e5923",
 *   amount: "1000000",
 *   tokenId: "0.0.429274",
 *   chainId: 296
 * });
 * ```
 */
export async function generatePaymentQR(
  data: PaymentQRData,
  options?: QRCode.QRCodeToDataURLOptions
): Promise<PaymentQRResult> {
  // Validate input
  if (!data.agentAddress || !data.amount || !data.tokenId || !data.chainId) {
    throw new Error("Missing required payment data: agentAddress, amount, tokenId, chainId");
  }

  // Create JSON payload
  const jsonData = JSON.stringify({
    agentAddress: data.agentAddress,
    amount: data.amount,
    tokenId: data.tokenId,
    chainId: data.chainId,
    timestamp: Date.now(),
  });

  // Default QR code options
  const defaultOptions: QRCode.QRCodeToDataURLOptions = {
    errorCorrectionLevel: "M",
    type: "image/png",
    margin: 1,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
    width: 300,
  };

  // Generate QR code
  const dataUrl = await QRCode.toDataURL(jsonData, { ...defaultOptions, ...options });

  return {
    dataUrl,
    jsonData,
  };
}

/**
 * Parse QR code data from JSON string
 * 
 * @param jsonString - JSON string from QR code
 * @returns Parsed payment data
 */
export function parsePaymentQR(jsonString: string): PaymentQRData {
  try {
    const data = JSON.parse(jsonString);
    
    if (!data.agentAddress || !data.amount || !data.tokenId || !data.chainId) {
      throw new Error("Invalid QR code data: missing required fields");
    }

    return {
      agentAddress: data.agentAddress,
      amount: data.amount,
      tokenId: data.tokenId,
      chainId: data.chainId,
    };
  } catch (error) {
    throw new Error(`Failed to parse QR code data: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Generate QR code as buffer (for file saving)
 * 
 * @param data - Payment data
 * @param options - Optional QR code generation options
 * @returns QR code as buffer
 */
export async function generatePaymentQRBuffer(
  data: PaymentQRData,
  options?: QRCode.QRCodeToBufferOptions
): Promise<Buffer> {
  const jsonData = JSON.stringify({
    agentAddress: data.agentAddress,
    amount: data.amount,
    tokenId: data.tokenId,
    chainId: data.chainId,
    timestamp: Date.now(),
  });

  const defaultOptions: QRCode.QRCodeToBufferOptions = {
    errorCorrectionLevel: "M",
    type: "png",
    margin: 1,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
    width: 300,
  };

  return await QRCode.toBuffer(jsonData, { ...defaultOptions, ...options });
}

