import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports, require: name => mocks[name] ?? require(name), console, FormData });
  return exports;
}

const { compareHumors } = load('lib/humor-ranking.ts');
const a = { id: 'a', score: 2, upvotes: 2, created_at: '2026-12-01' };
const b = { id: 'b', score: 2, upvotes: 2, created_at: '2026-12-02' };
const order = (...rows) => rows.sort(compareHumors).map(row => row.id).join(',');
assert.equal(order(a, b), 'b,a', 'Newer breaks a score/upvote tie');
assert.equal(order({ ...a, score: 3, upvotes: 3 }, b), 'a,b', 'Upvote moves joke up');
assert.equal(order(a, { ...b, score: 1 }), 'a,b', 'Downvote moves joke down');
assert.equal(order(a, b), 'b,a', 'Undo restores ranking');
assert.equal(order({ ...a, upvotes: 3 }, b), 'a,b', 'Upvotes break score tie');
assert.equal(order(a, { ...a, id: 'c' }), 'a,c', 'Exact ties remain deterministic');

const id = '12345678-1234-4123-8123-123456789abc';
let previousVote = null;
let readError = false;
let writeError = false;
let signedIn = true;
const paths = [];
const mutations = [];
const supabase = {
  from(table) {
    const query = {
      select() { return query; },
      eq() { return query; },
      single: async () => ({ data: { id }, error: null }),
      maybeSingle: async () => ({ data: previousVote === null ? null : { value: previousVote }, error: readError ? {} : null }),
      delete() {
        assert.equal(table, 'votes');
        mutations.push('delete');
        query.then = resolve => resolve({ error: writeError ? { message: 'Test failure' } : null });
        return query;
      },
    };
    return query;
  },
  async rpc(name, args) {
    assert.equal(name, 'cast_vote');
    mutations.push(args.new_value);
    return { error: writeError ? { message: 'Test failure' } : null };
  },
};
const { voteForGeneration } = load('app/studio/actions.ts', {
  'next/cache': { revalidatePath: path => paths.push(path) },
  '@/lib/gemini': {},
  '@/lib/profile': { requireProfile: async () => {
    if (!signedIn) throw new Error('Sign in required');
    return { supabase, user: { id: 'current-user' } };
  } },
});
const vote = value => {
  const form = new FormData();
  form.set('vote', String(value));
  return voteForGeneration(id, {}, form);
};
assert.equal((await vote(1)).success, 'Upvote saved.');
assert.ok(paths.includes('/feed'), 'Successful vote revalidates ranked feed');
previousVote = 1;
assert.equal((await vote(-1)).success, 'Downvote saved.');
assert.equal(mutations.at(-1), -1, 'Switch uses upsert');
assert.equal((await vote(1)).success, 'Vote removed.');
assert.equal(mutations.at(-1), 'delete');
const count = mutations.length;
readError = true;
assert.ok((await vote(-1)).error);
assert.equal(mutations.length, count, 'Read failure never changes a vote');
readError = false;
writeError = true;
paths.length = 0;
assert.ok((await vote(-1)).error);
assert.equal(paths.length, 0, 'Failed save never reports a new ranking');
writeError = false;
assert.ok((await vote(0)).error);
signedIn = false;
await assert.rejects(vote(1), /Sign in required/);

function renderVote({ myVote = null, state = {}, pending = false, value = '1' } = {}) {
  const data = new FormData();
  data.set('vote', value);
  const { VoteControls } = load('components/vote-controls.tsx', {
    react: { ...React, useActionState: () => [state, () => {}] },
    'react-dom': { useFormStatus: () => ({ pending, data }) },
    '@/app/studio/actions': { voteForGeneration: () => {} },
  });
  return renderToStaticMarkup(React.createElement(VoteControls, { generationId: id, upvotes: 3, downvotes: 1, myVote }));
}
assert.match(renderVote({ myVote: 1 }), /aria-pressed="true"[^>]*>▲ Upvoted/);
assert.match(renderVote({ myVote: -1 }), /aria-pressed="true"[^>]*>▼ Downvoted/);
assert.equal((renderVote({ pending: true }).match(/disabled=""/g) || []).length, 2);
assert.match(renderVote({ pending: true }), /Saving your vote/);
assert.match(renderVote({ state: { success: 'Upvote saved.' } }), /Upvote saved\./);
assert.match(renderVote({ state: { error: 'Try again' } }), /role="alert"/);
assert.doesNotMatch(renderVote({ pending: true, state: { error: 'Old error' } }), /Old error/);
console.log('PASS: ranking, ties, upvote, switch, undo, auth, read/write errors, revalidation, selected buttons, pending lock and feedback');
