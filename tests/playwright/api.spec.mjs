import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('health API reports ready storage and file bindings', async ({ request }) => {
  const response = await request.get('/api/health');

  await expect(response).toBeOK();
  expect(await response.json()).toMatchObject({ ok: true, storage: true, files: true });
});

test('request API saves and retrieves a synthetic enquiry', async ({ request, baseURL }) => {
  const enquiry = {
    service: 'library',
    subject: 'Synthetic library enquiry',
    description: 'A library support request created by the Playwright suite.',
    client_ref: randomUUID(),
  };
  const created = await request.post('/api/requests', {
    headers: { Origin: baseURL, 'X-Requested-With': 'CampusConnect' },
    data: enquiry,
  });

  expect(created.status()).toBe(201);
  const { id } = await created.json();
  expect(id).toMatch(/^SA-/);

  const saved = await request.get(`/api/requests/${id}`);
  await expect(saved).toBeOK();
  expect((await saved.json()).record).toMatchObject({
    id,
    service: enquiry.service,
    subject: enquiry.subject,
    description: enquiry.description,
    status: 'Submitted',
  });
});
