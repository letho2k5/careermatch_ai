import { readFile, writeFile } from 'node:fs/promises';

const [input, output, flag] = process.argv.slice(2);
if (!input || !output || (flag && flag !== '--check'))
  throw new Error(
    'Usage: node scripts/openapi-inventory.mjs <openapi.json> <output.md> [--check]',
  );
const spec = JSON.parse(await readFile(input, 'utf8'));
if (!spec.paths || !spec.openapi) throw new Error('Invalid OpenAPI document');
const methods = new Set(['get', 'post', 'put', 'patch', 'delete']);
const rows = [];
const invalidRefs = new Set();
function inspectRefs(value) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.$ref === 'string' && value.$ref.startsWith('#/')) {
    const parts = value.$ref
      .slice(2)
      .split('/')
      .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
    if (parts.reduce((current, part) => current?.[part], spec) === undefined)
      invalidRefs.add(value.$ref);
  }
  for (const child of Object.values(value)) inspectRefs(child);
}
inspectRefs(spec);
function hasSchemaExample(schema, seen = new Set()) {
  if (!schema || typeof schema !== 'object') return false;
  if (schema.example !== undefined || schema.examples !== undefined)
    return true;
  if (
    typeof schema.$ref === 'string' &&
    schema.$ref.startsWith('#/') &&
    !seen.has(schema.$ref)
  ) {
    seen.add(schema.$ref);
    const target = schema.$ref
      .slice(2)
      .split('/')
      .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))
      .reduce((current, part) => current?.[part], spec);
    return hasSchemaExample(target, seen);
  }
  return (
    Object.values(schema.properties ?? {}).some((property) =>
      hasSchemaExample(property, new Set(seen)),
    ) ||
    hasSchemaExample(schema.items, new Set(seen)) ||
    [
      ...(schema.allOf ?? []),
      ...(schema.oneOf ?? []),
      ...(schema.anyOf ?? []),
    ].some((part) => hasSchemaExample(part, new Set(seen)))
  );
}
const schemaName = (schema) =>
  schema?.$ref?.split('/').pop() ?? schema?.type ?? 'not documented';
for (const [path, item] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(item)) {
    if (!methods.has(method)) continue;
    const tag = operation.tags?.[0] ?? 'untagged';
    const effectiveSecurity = operation.security ?? spec.security ?? [];
    const bearer = effectiveSecurity.some((item) => 'bearer' in item)
      ? 'Bearer'
      : 'not declared';
    const roles = operation['x-required-roles'] ?? [];
    const parameters =
      (operation.parameters ?? [])
        .map((p) => `${p.name} (${p.in}${p.required ? ', required' : ''})`)
        .join(', ') || '—';
    const content = operation.requestBody?.content ?? {};
    const bodies =
      Object.entries(content)
        .map(([type, value]) => `${type}: ${schemaName(value.schema)}`)
        .join(', ') || '—';
    const responseCodes =
      Object.keys(operation.responses ?? {}).join(', ') || 'not documented';
    const success = Object.entries(operation.responses ?? {}).filter(([code]) =>
      /^2\d\d$/.test(code),
    );
    const issues = [];
    const advisory = [];
    if (roles.length && bearer !== 'Bearer')
      issues.push('roles without bearer authentication');
    for (const [, parameterName] of path.matchAll(/\{([^}]+)\}/g)) {
      const pathParameters = [
        ...(item.parameters ?? []),
        ...(operation.parameters ?? []),
      ];
      if (
        !pathParameters.some(
          (parameter) =>
            parameter.in === 'path' &&
            parameter.name === parameterName &&
            parameter.required === true,
        )
      )
        issues.push(`missing required path parameter ${parameterName}`);
    }
    if (
      operation.requestBody &&
      (!Object.keys(content).length ||
        Object.values(content).some((entry) => !entry.schema))
    )
      issues.push('request schema');
    if (
      operation.requestBody &&
      Object.entries(content).some(
        ([media, entry]) =>
          media !== 'multipart/form-data' &&
          entry.example === undefined &&
          !entry.examples &&
          !hasSchemaExample(entry.schema),
      )
    )
      advisory.push('request example');
    if (!operation.summary?.trim()) issues.push('summary');
    if (!operation.description?.trim()) issues.push('description');
    if (
      !success.length ||
      success.some(([, response]) => !response.description?.trim())
    )
      issues.push('success description');
    for (const [code, response] of success) {
      if (
        code !== '204' &&
        !Object.values(response.content ?? {}).some((entry) => entry.schema)
      )
        issues.push(`${code} response schema`);
      if (
        code !== '204' &&
        Object.values(response.content ?? {}).some(
          (entry) =>
            entry.schema?.format !== 'binary' &&
            entry.example === undefined &&
            !entry.examples &&
            !hasSchemaExample(entry.schema),
        )
      )
        advisory.push(`${code} response example`);
    }
    rows.push({
      tag,
      path,
      method: method.toUpperCase(),
      bearer,
      roles,
      binary: success.some(([, response]) =>
        Object.values(response.content ?? {}).some(
          (entry) =>
            entry.schema?.type === 'string' &&
            entry.schema?.format === 'binary',
        ),
      ),
      noContent: success.some(([code]) => code === '204'),
      parameters,
      bodies,
      responseCodes,
      issues,
      advisory,
      summary: Boolean(operation.summary?.trim()),
      description: Boolean(operation.description?.trim()),
      success:
        success.length > 0 &&
        success.every(([, response]) => Boolean(response.description?.trim())),
      schema:
        success.length > 0 &&
        success.every(
          ([code, response]) =>
            code === '204' ||
            Object.values(response.content ?? {}).some((entry) => entry.schema),
        ),
    });
  }
}
rows.sort(
  (a, b) =>
    a.tag.localeCompare(b.tag) ||
    a.path.localeCompare(b.path) ||
    a.method.localeCompare(b.method),
);
const escape = (value) =>
  String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
let text = '# OpenAPI route inventory\n\n';
text += `Generated from the runtime NestJS OpenAPI document. ${rows.length} operations on ${Object.keys(spec.paths).length} paths.\n\n`;
for (const [label, key] of [
  ['Summary', 'summary'],
  ['Description', 'description'],
  ['Success description', 'success'],
  ['Success schema or 204', 'schema'],
]) {
  text += `- ${label}: ${rows.filter((row) => row[key]).length}/${rows.length}\n`;
}
text += `- Request schema where a request body is declared: ${rows.filter((row) => row.bodies !== '—' && !row.issues.includes('request schema')).length}/${rows.filter((row) => row.bodies !== '—').length}\n`;
text += `- Bearer authentication declared: ${rows.filter((row) => row.bearer === 'Bearer').length}/${rows.length}\n`;
text += `- Required roles declared: ${rows.filter((row) => row.roles.length > 0).length}/${rows.length}\n`;
text += `- Binary success response: ${rows.filter((row) => row.binary).length}\n`;
text += `- HTTP 204 success response: ${rows.filter((row) => row.noContent).length}\n`;
text += `- Operations with blocking documentation findings: ${rows.filter((row) => row.issues.length).length}/${rows.length}\n`;
text += `- Operations with example advisories: ${rows.filter((row) => row.advisory.length).length}/${rows.length}\n`;
text +=
  '\nExamples are advisory; required metadata and valid local references remain blocking. A property-level example is counted as partial example coverage, not proof of a complete request or response example. Contract verification is reported separately in the integration guide.\n';
text +=
  '\nSchema coverage checks presence only; response shape and access control still require verification against runtime behavior.\n\n';
text += `Invalid local references: ${invalidRefs.size}${invalidRefs.size ? ` (${[...invalidRefs].join(', ')})` : ''}.\n\n`;
text +=
  'This inventory reproduces metadata actually present in OpenAPI. “Not declared” means the specification does not declare bearer security; verify authorization in the controller before relying on it. Request DTO and response details may be incomplete in the specification.\n';
let current = '';
for (const row of rows) {
  if (row.tag !== current) {
    current = row.tag;
    text += `\n## ${escape(current)}\n\n| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  }
  text += `| ${row.method} | \`${escape(row.path)}\` | ${escape(row.bearer)} | ${escape(row.roles.join(', ') || '—')} | ${escape(row.parameters)} | ${escape(row.bodies)} | ${escape(row.responseCodes)} | ${escape(row.issues.join(', ') || '—')} | ${escape(row.advisory.join(', ') || '—')} |\n`;
}
await writeFile(output, text, 'utf8');
console.log(`Wrote ${rows.length} operations to ${output}`);
if (
  flag === '--check' &&
  (invalidRefs.size || rows.some((row) => row.issues.length))
) {
  console.error(
    `OpenAPI coverage incomplete: ${rows.filter((row) => row.issues.length).length} operations with missing documentation, ${invalidRefs.size} invalid local references.`,
  );
  process.exitCode = 1;
}
