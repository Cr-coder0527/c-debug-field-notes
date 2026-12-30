import { resolve, join } from 'node:path';
import { root, catalog, topicById, freshDirectory, withReader, writeJson, assertSeparateOutput, diagnosticLimitation } from './knolo-local.mjs';

const usage = 'Usage: node triage.mjs --list | <case-id> <new-output-directory> [proof-directory]';
const [caseId, destination, proofPath, ...extra] = process.argv.slice(2);
if (caseId === '--list' && !destination) {
  console.log(catalog.cases.map(c => c.id + '\t' + c.question).join('\n'));
} else {
  const scenario = catalog.cases.find(c => c.id === caseId);
  if (!scenario || !destination || extra.length) {
    process.stderr.write('Unsupported case or invalid arguments. No diagnosis was produced.\n' + usage + '\n');
    process.exitCode = 2;
  } else {
    const source = resolve(proofPath ?? join(root, 'proof-v2'));
    assertSeparateOutput(destination, source);
    await freshDirectory(destination, async out => {
      const result = await withReader(source, async ({info, retrieve}) => {
        const evidence = [];
        for (const id of scenario.topics) evidence.push(await retrieve(topicById(id), out));
        return {
          format: 'c-debug-diagnostic-v1',
          status: 'evidence-retrieved-for-known-synthetic-case',
          case: scenario.id,
          question: scenario.question,
          // The check is authored guidance, not a verdict produced by receipt verification.
          suggestedCheck: scenario.check,
          pin: info.pin,
          evidence,
          limitation: diagnosticLimitation,
        };
      });
      writeJson(join(out, 'diagnosis.json'), result);
      console.log(JSON.stringify(result, null, 2));
    });
  }
}
