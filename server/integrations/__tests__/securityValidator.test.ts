import { describe, it, expect } from 'vitest';
import { SecurityValidator } from '../securityValidator';

describe('SecurityValidator', () => {
  describe('validateInput', () => {
    it('should validate correct input', () => {
      const data = { name: 'John', email: 'john@example.com' };
      const schema = {
        name: { required: true, type: 'string', minLength: 2 },
        email: { required: true, type: 'string' },
      };

      const result = SecurityValidator.validateInput(data, schema);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const data = { name: 'John' };
      const schema = {
        name: { required: true, type: 'string' },
        email: { required: true, type: 'string' },
      };

      const result = SecurityValidator.validateInput(data, schema);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should detect type mismatches', () => {
      const data = { age: '25' };
      const schema = { age: { required: true, type: 'number' } };

      const result = SecurityValidator.validateInput(data, schema);
      expect(result.isValid).toBe(false);
    });

    it('should check string length constraints', () => {
      const data = { password: 'short' };
      const schema = { password: { required: true, type: 'string', minLength: 8 } };

      const result = SecurityValidator.validateInput(data, schema);
      expect(result.isValid).toBe(false);
    });

    it('should validate enum values', () => {
      const data = { status: 'invalid' };
      const schema = { status: { required: true, type: 'string', enum: ['active', 'inactive'] } };

      const result = SecurityValidator.validateInput(data, schema);
      expect(result.isValid).toBe(false);
    });
  });

  describe('sanitizeString', () => {
    it('should remove angle brackets', () => {
      const input = '<script>alert("xss")</script>';
      const result = SecurityValidator.sanitizeString(input);
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });

    it('should remove quotes', () => {
      const input = 'test"value\'test';
      const result = SecurityValidator.sanitizeString(input);
      expect(result).not.toContain('"');
      expect(result).not.toContain("'");
    });

    it('should trim whitespace', () => {
      const input = '  test  ';
      const result = SecurityValidator.sanitizeString(input);
      expect(result).toBe('test');
    });

    it('should limit length', () => {
      const input = 'a'.repeat(2000);
      const result = SecurityValidator.sanitizeString(input);
      expect(result.length).toBeLessThanOrEqual(1000);
    });
  });

  describe('validateEmail', () => {
    it('should validate correct emails', () => {
      expect(SecurityValidator.validateEmail('test@example.com')).toBe(true);
      expect(SecurityValidator.validateEmail('user+tag@domain.co.uk')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(SecurityValidator.validateEmail('invalid')).toBe(false);
      expect(SecurityValidator.validateEmail('test@')).toBe(false);
      expect(SecurityValidator.validateEmail('@example.com')).toBe(false);
    });
  });

  describe('validateUrl', () => {
    it('should validate correct URLs', () => {
      expect(SecurityValidator.validateUrl('https://example.com')).toBe(true);
      expect(SecurityValidator.validateUrl('http://localhost:3000')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(SecurityValidator.validateUrl('not a url')).toBe(false);
      expect(SecurityValidator.validateUrl('htp://example.com')).toBe(false);
    });
  });

  describe('validateUUID', () => {
    it('should validate correct UUIDs', () => {
      expect(SecurityValidator.validateUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('should reject invalid UUIDs', () => {
      expect(SecurityValidator.validateUUID('not-a-uuid')).toBe(false);
      expect(SecurityValidator.validateUUID('550e8400-e29b-41d4-a716')).toBe(false);
    });
  });

  describe('generateHash', () => {
    it('should generate consistent hashes', () => {
      const data = 'test data';
      const hash1 = SecurityValidator.generateHash(data);
      const hash2 = SecurityValidator.generateHash(data);
      expect(hash1).toBe(hash2);
    });

    it('should generate different hashes for different data', () => {
      const hash1 = SecurityValidator.generateHash('data1');
      const hash2 = SecurityValidator.generateHash('data2');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyHash', () => {
    it('should verify correct hashes', () => {
      const data = 'test data';
      const hash = SecurityValidator.generateHash(data);
      expect(SecurityValidator.verifyHash(data, hash)).toBe(true);
    });

    it('should reject incorrect hashes', () => {
      const data = 'test data';
      const wrongHash = SecurityValidator.generateHash('different data');
      expect(SecurityValidator.verifyHash(data, wrongHash)).toBe(false);
    });
  });

  describe('generateToken', () => {
    it('should generate random tokens', () => {
      const token1 = SecurityValidator.generateToken();
      const token2 = SecurityValidator.generateToken();
      expect(token1).not.toBe(token2);
    });

    it('should generate tokens of correct length', () => {
      const token = SecurityValidator.generateToken(32);
      expect(token.length).toBe(64); // 32 bytes = 64 hex characters
    });
  });

  describe('validateDataIntegrity', () => {
    it('should validate correct data integrity', () => {
      const data = { test: 'value' };
      const hash = SecurityValidator.generateHash(JSON.stringify(data));
      const result = SecurityValidator.validateDataIntegrity(data, hash);
      expect(result.isValid).toBe(true);
    });

    it('should detect data tampering', () => {
      const data = { test: 'value' };
      const hash = SecurityValidator.generateHash(JSON.stringify({ test: 'different' }));
      const result = SecurityValidator.validateDataIntegrity(data, hash);
      expect(result.isValid).toBe(false);
    });
  });

  describe('checkRateLimit', () => {
    it('should allow requests within limit', () => {
      const store = new Map();
      const result = SecurityValidator.checkRateLimit('user1', 10, 60000, store);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
    });

    it('should reject requests exceeding limit', () => {
      const store = new Map();
      for (let i = 0; i < 10; i++) {
        SecurityValidator.checkRateLimit('user2', 10, 60000, store);
      }
      const result = SecurityValidator.checkRateLimit('user2', 10, 60000, store);
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });
  });

  describe('validatePaymentData', () => {
    it('should validate correct payment data', () => {
      const data = {
        amount: 99.99,
        currency: 'USD',
        description: 'Test payment',
      };
      const result = SecurityValidator.validatePaymentData(data);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid payment data', () => {
      const data = {
        amount: -10,
        currency: 'INVALID',
      };
      const result = SecurityValidator.validatePaymentData(data);
      expect(result.isValid).toBe(false);
    });
  });

  describe('validateProductData', () => {
    it('should validate correct product data', () => {
      const data = {
        title: 'Test Product',
        price: 29.99,
        uid: 'prod-123',
      };
      const result = SecurityValidator.validateProductData(data);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid product data', () => {
      const data = {
        title: 'ab', // Too short
        price: -5,
        uid: '',
      };
      const result = SecurityValidator.validateProductData(data);
      expect(result.isValid).toBe(false);
    });
  });

  describe('getSecurityScore', () => {
    it('should give high score for clean data', () => {
      const data = { name: 'John', age: 30 };
      const score = SecurityValidator.getSecurityScore(data);
      expect(score).toBe(100);
    });

    it('should penalize sensitive data exposure', () => {
      const data = { password: 'secret123' };
      const score = SecurityValidator.getSecurityScore(data);
      expect(score).toBeLessThan(100);
    });

    it('should detect SQL injection patterns', () => {
      const data = { query: 'SELECT * FROM users WHERE id = 1; DROP TABLE users;' };
      const score = SecurityValidator.getSecurityScore(data);
      expect(score).toBeLessThan(100);
    });

    it('should detect XSS patterns', () => {
      const data = { content: '<script>alert("xss")</script>' };
      const score = SecurityValidator.getSecurityScore(data);
      expect(score).toBeLessThan(100);
    });
  });

  describe('validateWebhookSignature', () => {
    it('should validate correct webhook signatures', () => {
      const payload = 'test payload';
      const secret = 'test secret';
      const signature = require('crypto')
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');

      const result = SecurityValidator.validateWebhookSignature(payload, signature, secret);
      expect(result).toBe(true);
    });

    it('should reject incorrect webhook signatures', () => {
      const payload = 'test payload';
      const secret = 'test secret';
      const wrongSignature = 'invalid_signature';

      const result = SecurityValidator.validateWebhookSignature(payload, wrongSignature, secret);
      expect(result).toBe(false);
    });
  });
});
