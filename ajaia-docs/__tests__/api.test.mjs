/**
 * Integration tests for the Documents API
 * 
 * These tests verify the API routes work correctly by making HTTP requests
 * to the running dev server. Run with: npm test
 * 
 * Prerequisites:
 * - Dev server running on http://localhost:3000
 * - Supabase configured and schema applied
 * - Mock users seeded
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const ALICE_ID = '11111111-1111-1111-1111-111111111111';
const BOB_ID = '22222222-2222-2222-2222-222222222222';

async function fetchJson(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = await res.json();
  return { status: res.status, json };
}

// Simple test runner
let passed = 0;
let failed = 0;
const failures = [];

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✅ ${message}`);
  } else {
    failed++;
    failures.push(message);
    console.log(`  ❌ ${message}`);
  }
}

async function test(name, fn) {
  console.log(`\n📋 ${name}`);
  try {
    await fn();
  } catch (err) {
    failed++;
    failures.push(`${name}: ${err.message}`);
    console.log(`  ❌ Error: ${err.message}`);
  }
}

// ---- Tests ----

async function runTests() {
  console.log('🧪 Ajaia Docs API Tests\n' + '='.repeat(40));

  let createdDocId = null;
  let shareId = null;

  // 1. Users API
  await test('GET /api/users returns seeded users', async () => {
    const { status, json } = await fetchJson('/api/users');
    assert(status === 200, 'Status is 200');
    assert(Array.isArray(json.data), 'Returns an array');
    assert(json.data.length >= 3, 'Has at least 3 seeded users');
    assert(json.data.some(u => u.email === 'alice@ajaia.com'), 'Alice exists');
    assert(json.data.some(u => u.email === 'bob@ajaia.com'), 'Bob exists');
  });

  // 2. Create document
  await test('POST /api/documents creates a document', async () => {
    const { status, json } = await fetchJson('/api/documents', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Document', owner_id: ALICE_ID }),
    });
    assert(status === 201, 'Status is 201');
    assert(json.data.title === 'Test Document', 'Title matches');
    assert(json.data.owner_id === ALICE_ID, 'Owner matches');
    assert(json.data.id, 'Has an ID');
    createdDocId = json.data.id;
  });

  // 3. Validation: empty title
  await test('POST /api/documents rejects empty title', async () => {
    const { status, json } = await fetchJson('/api/documents', {
      method: 'POST',
      body: JSON.stringify({ title: '   ', owner_id: ALICE_ID }),
    });
    assert(status === 400, 'Status is 400');
    assert(json.error.includes('empty'), 'Error mentions empty');
  });

  // 4. Validation: missing owner_id
  await test('POST /api/documents rejects missing owner_id', async () => {
    const { status, json } = await fetchJson('/api/documents', {
      method: 'POST',
      body: JSON.stringify({ title: 'No Owner' }),
    });
    assert(status === 400, 'Status is 400');
    assert(json.error.includes('owner_id'), 'Error mentions owner_id');
  });

  // 5. Get single document
  await test('GET /api/documents/[id] returns the document', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson(`/api/documents/${createdDocId}`);
    assert(status === 200, 'Status is 200');
    assert(json.data.id === createdDocId, 'ID matches');
    assert(json.data.title === 'Test Document', 'Title matches');
  });

  // 6. Update document
  await test('PUT /api/documents/[id] updates title', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson(`/api/documents/${createdDocId}`, {
      method: 'PUT',
      body: JSON.stringify({ title: 'Updated Title' }),
    });
    assert(status === 200, 'Status is 200');
    assert(json.data.title === 'Updated Title', 'Title updated');
  });

  // 7. Update content
  await test('PUT /api/documents/[id] updates content', async () => {
    if (!createdDocId) return;
    const content = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] };
    const { status, json } = await fetchJson(`/api/documents/${createdDocId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
    assert(status === 200, 'Status is 200');
    assert(json.data.content.type === 'doc', 'Content stored as JSON');
  });

  // 8. List documents
  await test('GET /api/documents?userId= lists owned documents', async () => {
    const { status, json } = await fetchJson(`/api/documents?userId=${ALICE_ID}`);
    assert(status === 200, 'Status is 200');
    assert(Array.isArray(json.owned), 'Has owned array');
    assert(Array.isArray(json.shared), 'Has shared array');
    assert(json.owned.some(d => d.id === createdDocId), 'Created doc in owned list');
  });

  // 9. Share document
  await test('POST /api/shares creates a share', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson('/api/shares', {
      method: 'POST',
      body: JSON.stringify({
        document_id: createdDocId,
        user_id: BOB_ID,
        permission: 'edit',
      }),
    });
    assert(status === 201, 'Status is 201');
    assert(json.data.document_id === createdDocId, 'Document ID matches');
    assert(json.data.user_id === BOB_ID, 'User ID matches');
    assert(json.data.permission === 'edit', 'Permission is edit');
    shareId = json.data.id;
  });

  // 10. Cannot share with owner
  await test('POST /api/shares rejects sharing with owner', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson('/api/shares', {
      method: 'POST',
      body: JSON.stringify({
        document_id: createdDocId,
        user_id: ALICE_ID,
        permission: 'edit',
      }),
    });
    assert(status === 400, 'Status is 400');
    assert(json.error.includes('owner'), 'Error mentions owner');
  });

  // 11. List shares
  await test('GET /api/shares?documentId= lists shares', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson(`/api/shares?documentId=${createdDocId}`);
    assert(status === 200, 'Status is 200');
    assert(json.data.some(s => s.user_id === BOB_ID), 'Bob has access');
  });

  // 12. Shared doc appears in Bob's shared list
  await test('Shared doc appears in recipient list', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson(`/api/documents?userId=${BOB_ID}`);
    assert(status === 200, 'Status is 200');
    assert(json.shared.some(d => d.id === createdDocId), 'Doc in Bob shared list');
  });

  // 13. Remove share
  await test('DELETE /api/shares/[id] removes share', async () => {
    if (!shareId) return;
    const { status, json } = await fetchJson(`/api/shares/${shareId}`, {
      method: 'DELETE',
    });
    assert(status === 200, 'Status is 200');
    assert(json.success === true, 'Returns success');
  });

  // 14. Delete document
  await test('DELETE /api/documents/[id] deletes document', async () => {
    if (!createdDocId) return;
    const { status, json } = await fetchJson(`/api/documents/${createdDocId}`, {
      method: 'DELETE',
    });
    assert(status === 200, 'Status is 200');
    assert(json.success === true, 'Returns success');
  });

  // 15. Deleted doc returns 404
  await test('GET deleted document returns 404', async () => {
    if (!createdDocId) return;
    const { status } = await fetchJson(`/api/documents/${createdDocId}`);
    assert(status === 404, 'Status is 404');
  });

  // 16. Validation: missing userId on list
  await test('GET /api/documents without userId returns 400', async () => {
    const { status } = await fetchJson('/api/documents');
    assert(status === 400, 'Status is 400');
  });

  // Summary
  console.log('\n' + '='.repeat(40));
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failures.length > 0) {
    console.log('\nFailures:');
    failures.forEach(f => console.log(`  - ${f}`));
  }
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
