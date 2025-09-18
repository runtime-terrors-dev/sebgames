import crypto from 'crypto';

export interface TokoVoucherConfig {
  memberCode: string;
  secretKey: string;
  webhookUrl?: string;
}

export interface TokoVoucherProduct {
  id: number;
  code: string;
  category_name: string;
  operator_produk: string;
  jenis_name: string;
  nama_produk: string;
  deskripsi: string;
  price: number;
  status: number;
}

export interface TokoVoucherTransaction {
  ref_id: string;
  produk: string;
  tujuan: string;
  server_id?: string;
  member_code: string;
  signature: string;
}

export interface TokoVoucherTransactionResponse {
  status: 'pending' | 'sukses' | 'gagal' | 0;
  message?: string;
  sn?: string;
  ref_id?: string;
  trx_id?: string;
  produk?: string;
  sisa_saldo?: number;
  price?: number;
  error_msg?: string;
}

export interface TokoVoucherBalanceResponse {
  status: number;
  rc: number;
  message: string;
  data: {
    saldo: number;
    nama: string;
    member_code: string;
  };
  ts: number;
}

export class TokoVoucherService {
  private config: TokoVoucherConfig;
  private baseUrl = 'https://api.tokovoucher.net';

  constructor(config: TokoVoucherConfig) {
    this.config = config;
  }

  private generateSignature(refId: string): string {
    return crypto
      .createHash('md5')
      .update(`${this.config.memberCode}:${this.config.secretKey}:${refId}`)
      .digest('hex');
  }

  private generateDefaultSignature(): string {
    return crypto
      .createHash('md5')
      .update(`${this.config.memberCode}:${this.config.secretKey}`)
      .digest('hex');
  }

  async checkBalance(): Promise<TokoVoucherBalanceResponse> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/member?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async searchProducts(query: string): Promise<{ status: number; rc: number; message: string; data: TokoVoucherProduct[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/code?member_code=${this.config.memberCode}&signature=${signature}&kode=${encodeURIComponent(query)}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async createTransaction(transaction: Omit<TokoVoucherTransaction, 'member_code' | 'signature'>): Promise<TokoVoucherTransactionResponse> {
    const signature = this.generateSignature(transaction.ref_id);
    
    const payload = {
      ...transaction,
      member_code: this.config.memberCode,
      signature
    };

    const response = await fetch(`${this.baseUrl}/v1/transaksi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  async checkTransactionStatus(refId: string): Promise<TokoVoucherTransactionResponse> {
    const signature = this.generateSignature(refId);
    
    const payload = {
      ref_id: refId,
      member_code: this.config.memberCode,
      signature
    };

    const response = await fetch(`${this.baseUrl}/v1/transaksi/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  async getCategories(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/kategori?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async getOperators(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/operator?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }


  async getAllProducts(): Promise<{ status: number; rc: number; message: string; data: TokoVoucherProduct[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/list?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Deposit functionality
  async getDepositMethods(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/deposit/method?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async createDeposit(amount: number, method: string): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/deposit/create`;
    
    const payload = {
      member_code: this.config.memberCode,
      amount,
      method,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  // Bank Transfer functionality
  async getBankList(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/bank/list?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async createBankTransfer(amount: number, bankCode: string, accountNumber: string, accountName: string): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/bank/transfer`;
    
    const payload = {
      member_code: this.config.memberCode,
      amount,
      bank_code: bankCode,
      account_number: accountNumber,
      account_name: accountName,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  // E-wallet Reload functionality
  async getEwalletList(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/ewallet/list?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async createEwalletReload(amount: number, ewalletCode: string, phoneNumber: string): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/ewallet/reload`;
    
    const payload = {
      member_code: this.config.memberCode,
      amount,
      ewallet_code: ewalletCode,
      phone_number: phoneNumber,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  // Chatbot functionality
  async getChatbotInfo(): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/chatbot/info?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async getTelegramBotInfo(): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/chatbot/telegram?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // GET Transaction Method
  async createTransactionGET(refId: string, productCode: string, target: string, serverId?: string): Promise<{ status: string; message: string; sn: string; ref_id: string; trx_id: string; produk: string; sisa_saldo: number; price: number }> {
    const signature = this.generateDefaultSignature();
    const serverIdParam = serverId ? `&server_id=${serverId}` : '&server_id=';
    const url = `${this.baseUrl}/v1/transaksi?ref_id=${refId}&produk=${productCode}&tujuan=${target}&secret=${this.config.secretKey}&member_code=${this.config.memberCode}${serverIdParam}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Via IP Transaction Method (Otomax, IRS, etc.)
  async createTransactionIP(refId: string, productCode: string, target: string, serverId?: string): Promise<string> {
    const serverIdParam = serverId ? `&server_id=${serverId}` : '&server_id=';
    const url = `http://trx-ip.tokovoucher.net/trx?ref_id=${refId}&produk=${productCode}&tujuan=${target}&secret=${this.config.secretKey}&member_code=${this.config.memberCode}${serverIdParam}`;
    
    const response = await fetch(url);
    return await response.text();
  }

  // Via W38s Transaction Method
  async createTransactionW38s(refId: string, productCode: string, target: string, serverId?: string): Promise<string> {
    const serverIdParam = serverId ? `&server_id=${serverId}` : '&server_id=';
    const url = `http://trx-ip.tokovoucher.net/w38s?ref_id=${refId}&produk=${productCode}&tujuan=${target}&secret=${this.config.secretKey}&member_code=${this.config.memberCode}${serverIdParam}`;
    
    const response = await fetch(url);
    return await response.text();
  }

  // GET Status Check Method
  async checkTransactionStatusGET(refId: string): Promise<{ status: string; message: string; sn: string; ref_id: string; trx_id: string; produk: string; sisa_saldo: number; price: number }> {
    const signature = this.generateStatusSignature(refId);
    const url = `${this.baseUrl}/v1/transaksi/status?ref_id=${refId}&member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Via IP Webhook Method
  async createWebhookIP(refId: string, productCode: string, target: string, serverId?: string): Promise<string> {
    const serverIdParam = serverId ? `&server_id=${serverId}` : '&server_id=';
    const url = `http://trx-ip.tokovoucher.net/webhook?ref_id=${refId}&produk=${productCode}&tujuan=${target}&secret=${this.config.secretKey}&member_code=${this.config.memberCode}${serverIdParam}`;
    
    const response = await fetch(url);
    return await response.text();
  }


  // Product Operators
  async getProductOperators(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/operator?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Product Types
  async getProductTypes(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/produk/tipe?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Bulk Transaction Processing
  async createBulkTransactions(transactions: Array<{
    refId: string;
    productCode: string;
    target: string;
    serverId?: string;
  }>): Promise<Array<{ status: string; message: string; sn: string; ref_id: string; trx_id: string; produk: string; sisa_saldo: number; price: number }>> {
    const results = [];
    
    for (const transaction of transactions) {
      try {
        const result = await this.createTransaction({
          ref_id: transaction.refId,
          produk: transaction.productCode,
          tujuan: transaction.target,
          server_id: transaction.serverId || ''
        });
        results.push(result);
      } catch (error) {
        results.push({
          status: 'error',
          message: `Error processing transaction ${transaction.refId}: ${error}`,
          sn: '',
          ref_id: transaction.refId,
          trx_id: '',
          produk: transaction.productCode,
          sisa_saldo: 0,
          price: 0
        });
      }
    }
    
    return results;
  }

  // Transaction History Export
  async exportTransactionHistory(startDate: string, endDate: string, format: 'json' | 'csv' = 'json'): Promise<any> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/transaksi/export?member_code=${this.config.memberCode}&start_date=${startDate}&end_date=${endDate}&format=${format}&signature=${signature}`;
    
    const response = await fetch(url);
    
    if (format === 'csv') {
      return await response.text();
    }
    
    return await response.json();
  }

  // Real-time Transaction Monitoring
  async getRealTimeTransactions(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/transaksi/realtime?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Transaction Analytics
  async getTransactionAnalytics(period: 'daily' | 'weekly' | 'monthly' = 'daily'): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/transaksi/analytics?member_code=${this.config.memberCode}&period=${period}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Error Handling and Retry Logic
  async createTransactionWithRetry(refId: string, productCode: string, target: string, serverId?: string, maxRetries: number = 3): Promise<TokoVoucherTransactionResponse> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.createTransaction({
          ref_id: refId,
          produk: productCode,
          tujuan: target,
          server_id: serverId || ''
        });
        return result;
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }
    
    throw lastError;
  }

  // Rate Limiting
  private rateLimitMap = new Map<string, { count: number; resetTime: number }>();
  
  private checkRateLimit(endpoint: string, limit: number = 100, windowMs: number = 60000): boolean {
    const now = Date.now();
    const key = `${this.config.memberCode}:${endpoint}`;
    const current = this.rateLimitMap.get(key);
    
    if (!current || now > current.resetTime) {
      this.rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }
    
    if (current.count >= limit) {
      return false;
    }
    
    current.count++;
    return true;
  }

  // IP Whitelisting Management
  async getWhitelistedIPs(): Promise<{ status: number; rc: number; message: string; data: string[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/security/whitelist?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  async addWhitelistedIP(ip: string): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/security/whitelist/add`;
    
    const payload = {
      member_code: this.config.memberCode,
      ip,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  async removeWhitelistedIP(ip: string): Promise<{ status: number; rc: number; message: string; data: any; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/security/whitelist/remove`;
    
    const payload = {
      member_code: this.config.memberCode,
      ip,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  // API Key Rotation
  async rotateAPIKey(): Promise<{ status: number; rc: number; message: string; data: { newSecretKey: string }; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/security/rotate-key`;
    
    const payload = {
      member_code: this.config.memberCode,
      signature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    return await response.json();
  }

  // Access Logs
  async getAccessLogs(startDate?: string, endDate?: string): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    let url = `${this.baseUrl}/security/access-logs?member_code=${this.config.memberCode}&signature=${signature}`;
    
    if (startDate) url += `&start_date=${startDate}`;
    if (endDate) url += `&end_date=${endDate}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Security Alerts
  async getSecurityAlerts(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/security/alerts?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }


  // Get product categories
  async getProductCategories(): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/member/produk/category/list?member_code=${this.config.memberCode}&signature=${signature}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Get operators by category
  async getOperatorsByCategory(categoryId: string): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/member/produk/operator/list?member_code=${this.config.memberCode}&signature=${signature}&id=${categoryId}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Get products by operator/type
  async getProductsByType(typeId: string): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/member/produk/list?member_code=${this.config.memberCode}&signature=${signature}&id_jenis=${typeId}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Get products by operator ID
  async getProductsByOperator(operatorId: string): Promise<{ status: number; rc: number; message: string; data: any[]; ts: number }> {
    const signature = this.generateDefaultSignature();
    const url = `${this.baseUrl}/member/produk/list?member_code=${this.config.memberCode}&signature=${signature}&operator_id=${operatorId}`;
    
    const response = await fetch(url);
    return await response.json();
  }

  // Check transaction status
  async checkStatus(refId: string): Promise<{ status: string; message: string; sn: string; ref_id: string; trx_id: string; produk: string; sisa_saldo: number; price: number; error_msg?: string }> {
    const signature = this.generateStatusSignature(refId);
    const url = `${this.baseUrl}/v1/transaksi/status`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ref_id: refId,
        member_code: this.config.memberCode,
        signature: signature
      })
    });
    
    return await response.json();
  }

  // Helper method for status signature
  private generateStatusSignature(refId: string): string {
    const data = `${this.config.memberCode}:${this.config.secretKey}:${refId}`;
    return crypto.createHash('md5').update(data).digest('hex');
  }
}
