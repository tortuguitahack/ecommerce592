import crypto from 'crypto';

export interface SecurityValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  score: number; // 0-100
}

export interface DataIntegrityCheck {
  field: string;
  type: string;
  isValid: boolean;
  error?: string;
}

export class SecurityValidator {
  /**
   * Validate input data
   */
  static validateInput(data: any, schema: Record<string, any>): SecurityValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    let score = 100;

    for (const [key, rules] of Object.entries(schema)) {
      const value = data[key];

      // Check required fields
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`Field "${key}" is required`);
        score -= 10;
      }

      // Check type
      if (value !== undefined && value !== null) {
        if (rules.type && typeof value !== rules.type) {
          errors.push(`Field "${key}" must be of type ${rules.type}, got ${typeof value}`);
          score -= 10;
        }

        // Check length
        if (rules.minLength && value.length < rules.minLength) {
          errors.push(`Field "${key}" must be at least ${rules.minLength} characters`);
          score -= 5;
        }

        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(`Field "${key}" must be at most ${rules.maxLength} characters`);
          score -= 5;
        }

        // Check pattern
        if (rules.pattern && !new RegExp(rules.pattern).test(value)) {
          errors.push(`Field "${key}" does not match required pattern`);
          score -= 10;
        }

        // Check enum
        if (rules.enum && !rules.enum.includes(value)) {
          errors.push(`Field "${key}" must be one of: ${rules.enum.join(', ')}`);
          score -= 10;
        }
      }
    }

    // Check for extra fields
    for (const key of Object.keys(data)) {
      if (!schema[key]) {
        warnings.push(`Unexpected field "${key}" in input`);
        score -= 2;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      score: Math.max(0, score),
    };
  }

  /**
   * Sanitize string input
   */
  static sanitizeString(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/['"]/g, '') // Remove quotes
      .slice(0, 1000); // Limit length
  }

  /**
   * Validate email
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  /**
   * Validate URL
   */
  static validateUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Validate UUID
   */
  static validateUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  /**
   * Generate secure hash
   */
  static generateHash(data: string, algorithm = 'sha256'): string {
    return crypto.createHash(algorithm).update(data).digest('hex');
  }

  /**
   * Verify hash
   */
  static verifyHash(data: string, hash: string, algorithm = 'sha256'): boolean {
    const computed = this.generateHash(data, algorithm);
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(hash));
  }

  /**
   * Generate random token
   */
  static generateToken(length = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Validate data integrity
   */
  static validateDataIntegrity(data: any, expectedHash: string): DataIntegrityCheck {
    const actualHash = this.generateHash(JSON.stringify(data));

    return {
      field: 'data',
      type: 'integrity_check',
      isValid: actualHash === expectedHash,
      error: actualHash === expectedHash ? undefined : 'Data integrity check failed',
    };
  }

  /**
   * Rate limit check
   */
  static checkRateLimit(
    identifier: string,
    limit: number,
    windowMs: number,
    store: Map<string, { count: number; resetTime: number }>
  ): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const key = identifier;
    const entry = store.get(key);

    if (!entry || now > entry.resetTime) {
      store.set(key, { count: 1, resetTime: now + windowMs });
      return { allowed: true, remaining: limit - 1, resetTime: now + windowMs };
    }

    if (entry.count >= limit) {
      return { allowed: false, remaining: 0, resetTime: entry.resetTime };
    }

    entry.count++;
    return { allowed: true, remaining: limit - entry.count, resetTime: entry.resetTime };
  }

  /**
   * Validate payment data
   */
  static validatePaymentData(data: any): SecurityValidationResult {
    const schema = {
      amount: { required: true, type: 'number', minValue: 0.01 },
      currency: { required: true, type: 'string', enum: ['USD', 'EUR', 'GBP', 'JPY'] },
      description: { required: false, type: 'string', maxLength: 1000 },
      metadata: { required: false, type: 'object' },
    };

    return this.validateInput(data, schema);
  }

  /**
   * Validate product data
   */
  static validateProductData(data: any): SecurityValidationResult {
    const schema = {
      title: { required: true, type: 'string', minLength: 3, maxLength: 255 },
      price: { required: true, type: 'number', minValue: 0 },
      description: { required: false, type: 'string', maxLength: 5000 },
      category: { required: false, type: 'string', maxLength: 100 },
      uid: { required: true, type: 'string', minLength: 1, maxLength: 255 },
    };

    return this.validateInput(data, schema);
  }

  /**
   * Encrypt sensitive data
   */
  static encryptData(data: string, key: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  /**
   * Decrypt sensitive data
   */
  static decryptData(encrypted: string, key: string): string {
    const [ivHex, encryptedData] = encrypted.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Get security score for data
   */
  static getSecurityScore(data: any): number {
    let score = 100;

    // Check for sensitive data exposure
    const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'privateKey'];
    for (const field of sensitiveFields) {
      if (data[field]) {
        score -= 20;
      }
    }

    // Check for SQL injection patterns
    const sqlPatterns = ['DROP', 'DELETE', 'INSERT', 'UPDATE', 'SELECT', '--', '/*', '*/'];
    const dataStr = JSON.stringify(data).toUpperCase();
    for (const pattern of sqlPatterns) {
      if (dataStr.includes(pattern)) {
        score -= 10;
      }
    }

    // Check for XSS patterns
    const xssPatterns = ['<script', '<iframe', 'javascript:', 'onerror=', 'onclick='];
    const dataStrLower = JSON.stringify(data).toLowerCase();
    for (const pattern of xssPatterns) {
      if (dataStrLower.includes(pattern)) {
        score -= 15;
      }
    }

    return Math.max(0, score);
  }

  /**
   * Validate webhook signature
   */
  static validateWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    // Check length first to avoid timing-safe equal error
    if (signature.length !== expectedSignature.length) {
      return false;
    }

    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }
}
