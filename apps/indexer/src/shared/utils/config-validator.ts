import { env } from '@/config';

/**
 * Validates the application configuration
 * @throws Error if configuration is invalid
 */
export const validateConfig = (): void => {
  const errors: string[] = [];

  if (!env.solana.rpcUrl) {
    errors.push('SOLANA_RPC_URL is required');
  }

  // Validate database configuration
  if (!env.db.url) {
    errors.push('Database URL is not configured properly');
  }

  // Throw error if any validation failed
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }

  // Log successful validation
  console.log('Configuration validated successfully');
};