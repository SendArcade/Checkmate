import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

async function validationPlugin(fastify: FastifyInstance) {
  // Customize Ajv instance
  const ajv = new Ajv({
    removeAdditional: true, // Remove additional properties not in schema
    useDefaults: true, // Apply default values from schema
    coerceTypes: true, // Type coercion
    allErrors: true, // Return all errors, not just the first
  });
  
  // Add formats like date-time, email, etc.
  addFormats(ajv);
  
  // Add custom formats if needed
  ajv.addFormat('pubkey', /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  
  // Set as the validator for Fastify
  fastify.setValidatorCompiler(({ schema }) => {
    return ajv.compile(schema);
  });
  
  fastify.log.info('Enhanced validation configured');
}

export default fp(validationPlugin, {
  name: 'validation',
});