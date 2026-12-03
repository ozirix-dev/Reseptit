/** Parse the checked-in TypeScript source without importing or executing a Pages route. */
import { parseSync } from 'rolldown/utils';

export function parsePagesFunction(filename, source) {
  let parsed;
  try {
    parsed = parseSync(filename, source, {lang: 'ts', sourceType: 'module'});
    if (parsed.errors.length === 0 && parsed.program.type === 'Program' &&
        Array.isArray(parsed.program.body)) return parsed.program;
  } catch {
    // Do not leak source fragments or accept a parser failure.
  }
  throw new Error('HOLD: Pages Function TypeScript syntax could not be verified: ' + filename);
}

/** Require a concrete, directly exported top-level function, not a string, type,
 * overload, ambient declaration, re-export, nested declaration or generator. */
export function exportedPagesHandler(program, name, async) {
  const declarations = program.body
    .filter(node => node.type === 'ExportNamedDeclaration' && node.exportKind !== 'type')
    .map(node => node.declaration)
    .filter(node => node?.type === 'FunctionDeclaration' && node.id?.name === name &&
      node.declare !== true && node.body?.type === 'BlockStatement');
  const handler = declarations.length === 1 ? declarations[0] : null;
  return handler && handler.async === async && handler.generator === false ? handler : null;
}

/** Preserve the existing conservative GET contract using actual syntax, not text. */
export function isMethodNotAllowedGet(handler) {
  const statements = handler?.body.body;
  if (!Array.isArray(statements) || statements.length !== 1) return false;
  const statement = statements[0];
  const call = statement.type === 'ReturnStatement' ? statement.argument : null;
  if (call?.type !== 'CallExpression' || call.callee?.type !== 'Identifier' ||
      call.callee.name !== 'json' || call.arguments.length !== 2) return false;
  const [status, payload] = call.arguments;
  if (status.type !== 'Literal' || status.value !== 405 || payload.type !== 'ObjectExpression' ||
      payload.properties.length !== 1) return false;
  const property = payload.properties[0];
  return property.type === 'Property' && property.kind === 'init' && !property.computed &&
    !property.method && property.key?.type === 'Identifier' && property.key.name === 'error' &&
    property.value?.type === 'Literal' && property.value.value === 'method_not_allowed';
}
