import { describe, it, expect } from 'vitest';
import { fmtMoney, currencySymbol, fmtDate, statusTone } from './format';

describe('format utils', () => {
  describe('fmtMoney', () => {
    it('formats numbers correctly as USD by default', () => {
      expect(fmtMoney(1234.56)).toBe('$1,234.56');
    });

    it('formats strings correctly as USD', () => {
      expect(fmtMoney('1234.56')).toBe('$1,234.56');
    });

    it('handles null and undefined', () => {
      expect(fmtMoney(null)).toBe('$0.00');
      expect(fmtMoney(undefined)).toBe('$0.00');
    });

    it('formats different currencies', () => {
      // Note: Intl formatting might vary slightly by locale, 
      // but the structure should remain consistent.
      expect(fmtMoney(100, 'EUR')).toBe('€100.00');
    });
  });

  describe('currencySymbol', () => {
    it('returns the correct symbol for known codes', () => {
      expect(currencySymbol('USD')).toBe('$');
      expect(currencySymbol('EUR')).toBe('€');
      expect(currencySymbol('BRL')).toBe('BRL'); // Not in the list
    });
  });

  describe('fmtDate', () => {
    it('formats dates correctly', () => {
      const date = new Date('2026-08-16T12:00:00');
      // en-US short month day
      expect(fmtDate(date)).toMatch(/Aug 16/);
    });

    it('returns empty string for null/undefined', () => {
      expect(fmtDate(null)).toBe('');
    });
  });

  describe('statusTone', () => {
    it('returns correct styles for status', () => {
      expect(statusTone('approved').label).toBe('Approved');
      expect(statusTone('approved').fg).toBe('text-primary');
      
      expect(statusTone('rejected').label).toBe('Rejected');
      expect(statusTone('rejected').fg).toBe('text-destructive');
      
      expect(statusTone('unknown').label).toBe('unknown');
    });
  });
});
