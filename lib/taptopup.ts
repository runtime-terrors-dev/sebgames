export interface TapTopUpConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface TapTopUpOrderRequest {
  sku: number;
  userId: string;
  secondaryForm?: string;
  price?: number;
  merchantTxnId: string;
}

export interface TapTopUpOrderResponse {
  success: boolean;
  message?: string;
  response?: {
    uuid?: string;
    orderId?: string;
    merchantTxnId?: string;
    status?: string;
    amount?: number;
    validated?: boolean;
    message?: string;
  };
  error?: {
    code?: string;
    message?: string;
  };
}

export interface TapTopUpValidationError {
  field?: 'userId' | 'secondaryForm' | 'sku' | 'merchantTxnId' | 'unknown';
  error: string;
  errorCode?: string;
}

export class TapTopUpService {
  private config: TapTopUpConfig;
  private baseUrl: string;

  constructor(config: TapTopUpConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://taptopup.net/api';
  }

  /**
   * Clean and validate merchant transaction ID
   */
  private cleanMerchantTxnId(merchantTxnId: string): string {
    return merchantTxnId.trim().replace(/\s+/g, '');
  }

  /**
   * Clean and validate user ID
   * Handles formats like "338894283 (3663)" by extracting the main ID
   */
  private cleanUserId(userId: string): string {
    // Remove all whitespace
    let cleaned = userId.trim().replace(/\s+/g, ' ');
    
    // If userId contains parentheses, extract the main ID before the parentheses
    // Format: "338894283 (3663)" -> "338894283"
    const match = cleaned.match(/^([^(]+)/);
    if (match) {
      cleaned = match[1].trim();
    }
    
    return cleaned;
  }

  /**
   * Clean secondary form (server/zone ID)
   */
  private cleanSecondaryForm(secondaryForm?: string): string {
    if (!secondaryForm) return '';
    return secondaryForm.trim();
  }

  /**
   * Create an order with TapTopUp
   * Uses production endpoint: /order (default)
   * Set useDevelopment to true for /development/order
   */
  async createOrder(order: TapTopUpOrderRequest, useDevelopment: boolean = false): Promise<TapTopUpOrderResponse> {
    try {
      // Clean all input fields
      const cleanedOrder = {
        sku: Number(order.sku),
        userId: this.cleanUserId(order.userId),
        secondaryForm: this.cleanSecondaryForm(order.secondaryForm),
        price: order.price || 0,
        merchantTxnId: this.cleanMerchantTxnId(order.merchantTxnId),
      };

      // Validate required fields
      if (!cleanedOrder.sku || cleanedOrder.sku <= 0) {
        return {
          success: false,
          error: {
            code: 'INVALID_SKU',
            message: 'SKU is required and must be a positive number'
          }
        };
      }

      if (!cleanedOrder.userId || cleanedOrder.userId.length === 0) {
        return {
          success: false,
          error: {
            code: 'INVALID_USER_ID',
            message: 'User ID is required'
          }
        };
      }

      if (!cleanedOrder.merchantTxnId || cleanedOrder.merchantTxnId.length === 0) {
        return {
          success: false,
          error: {
            code: 'INVALID_MERCHANT_TXN_ID',
            message: 'Merchant Transaction ID is required'
          }
        };
      }

      // Use development endpoint if specified
      const orderPath = useDevelopment ? '/development/order' : '/order';
      const url = `${this.baseUrl}${orderPath}`;
      
      const payload = {
        payload: {
          sku: cleanedOrder.sku,
          userId: cleanedOrder.userId,
          secondaryForm: cleanedOrder.secondaryForm,
          price: cleanedOrder.price,
          merchantTxnId: cleanedOrder.merchantTxnId,
        }
      };

      // Console log for debugging
      console.log('🚀 [TapTopUp] Creating order:', {
        url,
        payload,
        timestamp: new Date().toISOString()
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      // Console log response - return TapTopUp response directly
      console.log('📦 [TapTopUp] Order response:', {
        status: response.status,
        success: data.success,
        message: data.message,
        response: data.response,
        error: data.error,
        timestamp: new Date().toISOString()
      });

      // Handle HTTP errors (network, server errors)
      if (!response.ok && response.status >= 500) {
        console.error('❌ [TapTopUp] HTTP error:', {
          status: response.status,
          error: data.error,
          message: data.message
        });
        return {
          success: false,
          error: {
            code: data.error?.code || 'HTTP_ERROR',
            message: data.error?.message || data.message || `API request failed with status ${response.status}`
          }
        };
      }

      // Return TapTopUp response directly (including "Not enough balance" and other business logic responses)
      // TapTopUp returns success: false for business logic failures, which is valid
      if (data.success) {
        console.log('✅ [TapTopUp] Order created successfully:', {
          merchantTxnId: cleanedOrder.merchantTxnId,
          orderId: data.response?.orderId,
          status: data.response?.status
        });
      } else {
        console.log('⚠️ [TapTopUp] Order response (success: false):', {
          merchantTxnId: cleanedOrder.merchantTxnId,
          message: data.message,
          error: data.error
        });
      }

      // Return the exact response from TapTopUp
      return {
        success: data.success || false,
        message: data.message,
        response: data.response,
        error: data.error
      };

    } catch (error: any) {
      console.error('💥 [TapTopUp] Network error:', {
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error.message || 'Failed to connect to TapTopUp API'
        }
      };
    }
  }

  /**
   * Get order status
   */
  async getOrderStatus(merchantTxnId: string): Promise<TapTopUpOrderResponse> {
    try {
      const cleanedMerchantTxnId = this.cleanMerchantTxnId(merchantTxnId);
      
      const url = `${this.baseUrl}/order/status?merchantTxnId=${encodeURIComponent(cleanedMerchantTxnId)}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        }
      });

      const data = await response.json();

      return {
        success: data.success || false,
        message: data.message,
        response: data.response,
        error: data.error
      };

    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error.message || 'Failed to get order status'
        }
      };
    }
  }

  /**
   * Create order and verify status (handles asynchronous validation)
   */
  async createOrderAndVerify(
    order: TapTopUpOrderRequest,
    checkStatusDelay: number = 2000,
    maxRetries: number = 3,
    useDevelopment: boolean = false
  ): Promise<TapTopUpOrderResponse> {
    // Step 1: Create order
    const createResponse = await this.createOrder(order, useDevelopment);

    if (!createResponse.success) {
      return createResponse;
    }

    // Step 2: Wait for validation
    await new Promise(resolve => setTimeout(resolve, checkStatusDelay));

    // Step 3: Check status multiple times
    const cleanedMerchantTxnId = this.cleanMerchantTxnId(order.merchantTxnId);
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const statusResponse = await this.getOrderStatus(cleanedMerchantTxnId);

      if (statusResponse.success && statusResponse.response) {
        const status = statusResponse.response.status?.toLowerCase();

        if (status === 'failed' || status === 'error' || status === 'rejected') {
          return {
            success: false,
            message: statusResponse.response.message || 'Order validation failed',
            response: statusResponse.response,
            error: {
              code: 'VALIDATION_FAILED',
              message: statusResponse.response.message || 'User ID or Server ID validation failed'
            }
          };
        }

        if (status === 'success' || status === 'completed' || status === 'processed') {
          return {
            success: true,
            message: statusResponse.message || 'Order created and validated successfully',
            response: {
              ...statusResponse.response,
              validated: true
            }
          };
        }

        // If still pending, wait and retry
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    // If we couldn't determine final status, return pending
    return {
      success: true,
      message: 'Order created but status is pending verification',
      response: {
        ...createResponse.response,
        status: 'pending',
        validated: false
      }
    };
  }

  /**
   * Parse error response into user-friendly format
   */
  parseError(error: TapTopUpOrderResponse['error'], message?: string): TapTopUpValidationError {
    if (!error) {
      return {
        field: 'unknown',
        error: message || 'Unknown error occurred'
      };
    }

    const errorMessage = error.message || '';
    const errorCode = error.code || '';

    // Check for user ID errors
    if (
      errorMessage.toLowerCase().includes('user id') ||
      errorMessage.toLowerCase().includes('userid') ||
      errorMessage.toLowerCase().includes('user not found') ||
      errorCode.toLowerCase().includes('user')
    ) {
      return {
        field: 'userId',
        error: errorMessage || 'User ID is invalid or not found',
        errorCode
      };
    }

    // Check for server/zone ID errors
    if (
      errorMessage.toLowerCase().includes('server') ||
      errorMessage.toLowerCase().includes('zone') ||
      errorMessage.toLowerCase().includes('secondary') ||
      errorCode.toLowerCase().includes('server')
    ) {
      return {
        field: 'secondaryForm',
        error: errorMessage || 'Server/Zone ID is invalid',
        errorCode
      };
    }

    // Check for SKU errors
    if (
      errorMessage.toLowerCase().includes('sku') ||
      errorMessage.toLowerCase().includes('product') ||
      errorCode.toLowerCase().includes('sku')
    ) {
      return {
        field: 'sku',
        error: errorMessage || 'Product SKU is invalid',
        errorCode
      };
    }

    // Check for merchant transaction ID errors
    if (
      errorMessage.toLowerCase().includes('merchant') ||
      errorMessage.toLowerCase().includes('transaction id') ||
      errorCode.toLowerCase().includes('merchant')
    ) {
      return {
        field: 'merchantTxnId',
        error: errorMessage || 'Merchant Transaction ID is invalid',
        errorCode
      };
    }

    // Check for mandatory field errors
    if (
      errorMessage.toLowerCase().includes('mandatory') ||
      errorMessage.toLowerCase().includes('required') ||
      errorMessage.toLowerCase().includes('invalid mandatory field')
    ) {
      return {
        field: 'unknown',
        error: errorMessage || 'One or more required fields are missing or invalid',
        errorCode
      };
    }

    return {
      field: 'unknown',
      error: errorMessage || message || 'Unknown error occurred',
      errorCode
    };
  }
}

