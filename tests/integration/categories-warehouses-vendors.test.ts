import { beforeEach, describe, expect, it } from 'vitest';
import {
  categoryOptions,
  createCategory,
  getCategory,
  listCategories,
  updateCategory,
} from '@/server/inventory/categories';
import {
  createWarehouse,
  getWarehouse,
  listWarehouses,
  updateWarehouse,
} from '@/server/inventory/warehouses';
import {
  createVendor,
  getVendor,
  listVendors,
  updateVendor,
  vendorOptions,
} from '@/server/procurement/vendors';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { makeActor, resetDb } from '../helpers/db';

beforeEach(resetDb);

const MISSING = '00000000-0000-4000-8000-000000000000';

describe('categories (FR-05)', () => {
  it('only Admin and Manager can create or rename; every role can read', async () => {
    const manager = await makeActor('MANAGER');
    const staff = await makeActor('STAFF');
    const c = await createCategory(manager, { name: 'Tools' });
    await expect(createCategory(staff, { name: 'Paint' })).rejects.toThrow(ForbiddenError);
    await expect(updateCategory(staff, c.id, { name: 'X' })).rejects.toThrow(ForbiddenError);
    expect((await getCategory(staff, c.id)).name).toBe('Tools');
    expect(await categoryOptions(staff)).toEqual([{ id: c.id, name: 'Tools' }]);
  });

  it('rejects a blank name and duplicate names on create', async () => {
    const admin = await makeActor('ADMIN');
    await expect(createCategory(admin, { name: '  ' })).rejects.toThrow();
    await createCategory(admin, { name: 'Tools' });
    await expect(createCategory(admin, { name: 'Tools' })).rejects.toThrow(ValidationError);
  });

  it('searches case-insensitively, sorts by name and counts products', async () => {
    const admin = await makeActor('ADMIN');
    for (const name of ['Paint', 'Electrical', 'Plumbing']) await createCategory(admin, { name });
    const all = await listCategories(admin, {});
    expect(all.rows.map((r) => r.name)).toEqual(['Electrical', 'Paint', 'Plumbing']);
    expect(all.rows[0]?._count.products).toBe(0);
    const hit = await listCategories(admin, { q: 'PL' });
    expect(hit.rows.map((r) => r.name)).toEqual(['Plumbing']);
  });

  it('treats unknown or malformed ids as not found', async () => {
    const admin = await makeActor('ADMIN');
    await expect(getCategory(admin, MISSING)).rejects.toThrow(NotFoundError);
    await expect(getCategory(admin, 'not-a-uuid')).rejects.toThrow(NotFoundError);
    await expect(updateCategory(admin, MISSING, { name: 'X' })).rejects.toThrow(NotFoundError);
    await expect(updateCategory(admin, 'not-a-uuid', { name: 'X' })).rejects.toThrow(NotFoundError);
  });
});

describe('warehouses (FR-05)', () => {
  it('upper-cases codes and rejects duplicate codes', async () => {
    const admin = await makeActor('ADMIN');
    const w = await createWarehouse(admin, { code: 'main', name: 'Main store' });
    expect(w.code).toBe('MAIN');
    await expect(createWarehouse(admin, { code: 'MAIN', name: 'Other' })).rejects.toThrow(
      ValidationError,
    );
  });

  it('Staff cannot create or edit warehouses', async () => {
    const admin = await makeActor('ADMIN');
    const staff = await makeActor('STAFF');
    const w = await createWarehouse(admin, { code: 'WH-1', name: 'One' });
    await expect(createWarehouse(staff, { code: 'WH-2', name: 'Two' })).rejects.toThrow(
      ForbiddenError,
    );
    await expect(updateWarehouse(staff, w.id, { code: 'WH-1', name: 'X' })).rejects.toThrow(
      ForbiddenError,
    );
  });

  it('searches by code or name and can be deactivated', async () => {
    const admin = await makeActor('ADMIN');
    const w = await createWarehouse(admin, { code: 'BLR', name: 'Bengaluru' });
    await createWarehouse(admin, { code: 'DEL', name: 'Delhi' });
    expect((await listWarehouses(admin, { q: 'blr' })).total).toBe(1);
    expect((await listWarehouses(admin, { q: 'delhi' })).rows[0]?.code).toBe('DEL');
    await updateWarehouse(admin, w.id, { code: 'BLR', name: 'Bengaluru', isActive: 'false' });
    expect((await getWarehouse(admin, w.id)).isActive).toBe(false);
  });

  it('treats unknown or malformed ids as not found', async () => {
    const admin = await makeActor('ADMIN');
    await expect(getWarehouse(admin, 'nope')).rejects.toThrow(NotFoundError);
    await expect(updateWarehouse(admin, MISSING, { code: 'WH-X', name: 'X' })).rejects.toThrow(
      NotFoundError,
    );
    await expect(updateWarehouse(admin, 'nope', { code: 'WH-X', name: 'X' })).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe('vendors (FR-06)', () => {
  it('allows duplicate vendor names (branches of one company)', async () => {
    const admin = await makeActor('ADMIN');
    await createVendor(admin, { name: 'Acme' });
    await createVendor(admin, { name: 'Acme' });
    expect((await listVendors(admin, { q: 'acme' })).total).toBe(2);
  });

  it('Staff can read but not create or edit vendors', async () => {
    const admin = await makeActor('ADMIN');
    const staff = await makeActor('STAFF');
    const v = await createVendor(admin, { name: 'Acme' });
    await expect(createVendor(staff, { name: 'B' })).rejects.toThrow(ForbiddenError);
    await expect(updateVendor(staff, v.id, { name: 'B' })).rejects.toThrow(ForbiddenError);
    expect((await getVendor(staff, v.id)).name).toBe('Acme');
  });

  it('vendor options list active vendors only, sorted by name', async () => {
    const admin = await makeActor('ADMIN');
    await createVendor(admin, { name: 'Zeta' });
    await createVendor(admin, { name: 'Alpha' });
    await createVendor(admin, { name: 'Old', isActive: 'false' });
    expect((await vendorOptions(admin)).map((v) => v.name)).toEqual(['Alpha', 'Zeta']);
  });

  it('treats unknown or malformed ids as not found', async () => {
    const admin = await makeActor('ADMIN');
    await expect(getVendor(admin, MISSING)).rejects.toThrow(NotFoundError);
    await expect(updateVendor(admin, MISSING, { name: 'X' })).rejects.toThrow(NotFoundError);
    await expect(updateVendor(admin, 'nope', { name: 'X' })).rejects.toThrow(NotFoundError);
  });
});
