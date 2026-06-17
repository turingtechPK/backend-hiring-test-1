/**
 * config/swagger.ts — OpenAPI specification builder
 *
 * Builds the OpenAPI 3.0 spec object that swagger-ui-express uses to render
 * the interactive docs page at GET /api-docs.
 *
 * How it works:
 *   • The base definition (title, version, server URL, shared schemas) is
 *     defined inline in the `options` object here.
 *   • swagger-jsdoc then scans every file matching `src/routes/*.ts` and
 *     extracts any `@openapi` JSDoc block it finds, merging them into the spec.
 *   • The `CallLog` component schema is defined here once so route annotations
 *     can reference it as `$ref: '#/components/schemas/CallLog'` instead of
 *     repeating the full shape in every endpoint block.
 */
import swaggerJSDoc from 'swagger-jsdoc';

/**
 * Generates the OpenAPI specification object consumed by swagger-ui-express.
 * The actual endpoint annotations live as JSDoc comments next to each route handler.
 */
export function buildSwaggerSpec() {
  const options: swaggerJSDoc.Options = {
    definition: {
      openapi: '3.0.0',

      // ── info block — shown as the title + description at the top of /api-docs ──
      info: {
        title: 'IVR Call Logging API',
        version: '1.0.0',
        // Markdown is supported here — swagger-ui renders it as formatted text
        description:
          'Two groups of endpoints power this system:\n\n' +
          '**IVR Webhooks** — called automatically by Twilio during a live phone call. ' +
          'They return `application/xml` (TwiML) that instructs Twilio what to do next ' +
          '(play audio, dial a number, record a message, hang up).\n\n' +
          '**Calls** — standard REST endpoint called by the React dashboard to fetch ' +
          'the call log history as JSON.\n\n' +
          'To simulate a full call without Twilio, POST form-encoded data to the IVR ' +
          'endpoints in sequence using the "Try it out" button below.',
      },

      // ── tags — define the named groups that appear as collapsible sections in
      //    the UI. Each @openapi block in the routes references one of these names.
      //    Without this block the tags still work, but they have no description text.
      tags: [
        {
          name: 'IVR Webhooks',
          description:
            'Endpoints consumed by **Twilio** (not humans) during a live call. ' +
            'All return `Content-Type: application/xml` (TwiML). ' +
            'Call them in order: `welcome` → `menu` → `recording-complete` / `status-callback`.',
        },
        {
          name: 'Calls',
          description:
            'REST endpoints consumed by the React dashboard. Return JSON.',
        },
      ],

      // ── servers — the base URL shown in the "Servers" dropdown and used by
      //    "Try it out". In production you would add your deployed URL here too.
      servers: [
        {
          url: `http://localhost:${process.env.PORT ?? 3000}`,
          description: 'Local development server',
        },
      ],

      components: {
        // ── schemas — reusable type definitions referenced with $ref throughout
        //    the route annotations. Defining them once here means every endpoint
        //    that returns a CallLog doesn't have to repeat 15 fields inline.
        schemas: {
          CallLog: {
            type: 'object',
            // Each property maps to a field in the Mongoose CallLog schema.
            // The `example` values are shown as pre-filled sample data in the UI.
            properties: {
              _id:              { type: 'string', example: '64b3f81e9f1a2c3d4e5f6a7b' },
              twilioCallSid:    { type: 'string', example: 'CAabcdef1234567890abcdef1234567890' },
              fromNumber:       { type: 'string', example: '+12025550143' },
              toNumber:         { type: 'string', example: '+18885550199' },
              direction:        { type: 'string', example: 'inbound' },
              status: {
                type: 'string',
                // enum constrains the dropdown in the UI to only valid Twilio statuses
                enum: ['queued', 'ringing', 'in-progress', 'completed', 'failed', 'busy', 'no-answer', 'canceled'],
                example: 'completed',
              },
              duration:          { type: 'number', example: 45 },
              menuSelection:     { type: 'string', nullable: true, example: '2' },
              voicemailUrl:      { type: 'string', nullable: true, example: 'https://api.twilio.com/...' },
              voicemailDuration: { type: 'number', nullable: true, example: 22 },
              errorMessage:      { type: 'string', nullable: true, example: null },
              createdAt:         { type: 'string', format: 'date-time' },
              updatedAt:         { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },

    // ── apis — tells swagger-jsdoc which source files to scan for @openapi blocks.
    //    It reads the JSDoc comment above each route handler and merges those
    //    endpoint definitions into the spec object above.
    //    The glob runs relative to the server's working directory (where npm start
    //    is called from), NOT relative to this file.
    apis: ['./src/routes/*.ts'],
  };

  // swagger-jsdoc combines the `definition` object above with every @openapi
  // block it found in the scanned files, and returns a single plain JS object
  // that is valid OpenAPI 3.0 JSON. swagger-ui-express then renders that object
  // as the interactive HTML page at GET /api-docs.
  return swaggerJSDoc(options);
}
