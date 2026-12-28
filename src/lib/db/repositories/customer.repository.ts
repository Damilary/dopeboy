import { db } from "../client";
import crypto from "crypto";

export interface CustomerRecord {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressRecord {
  id: string;
  customerId: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode?: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
}

interface RawCustomerRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

interface RawAddressRow {
  id: string;
  customer_id: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string | null;
  country: string;
  is_default: number;
  created_at: string;
}

export class CustomerRepository {
  public findByEmail(email: string): CustomerRecord | null {
    const row = db
      .prepare("SELECT * FROM customers WHERE email = ?")
      .get(email.toLowerCase().trim()) as RawCustomerRow | undefined;

    if (!row) return null;

    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name || undefined,
      lastName: row.last_name || undefined,
      phone: row.phone || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public findById(id: string): CustomerRecord | null {
    const row = db
      .prepare("SELECT * FROM customers WHERE id = ?")
      .get(id) as RawCustomerRow | undefined;

    if (!row) return null;

    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name || undefined,
      lastName: row.last_name || undefined,
      phone: row.phone || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public createOrUpdateCustomer(input: {
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  }): CustomerRecord {
    const normalizedEmail = input.email.toLowerCase().trim();
    const existing = this.findByEmail(normalizedEmail);

    if (existing) {
      db.prepare(`
        UPDATE customers
        SET first_name = COALESCE(?, first_name),
            last_name = COALESCE(?, last_name),
            phone = COALESCE(?, phone),
            updated_at = datetime('now')
        WHERE id = ?
      `).run(input.firstName || null, input.lastName || null, input.phone || null, existing.id);

      return this.findById(existing.id)!;
    }

    const id = `cust-${crypto.randomUUID()}`;
    db.prepare(`
      INSERT INTO customers (id, email, first_name, last_name, phone)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, normalizedEmail, input.firstName || null, input.lastName || null, input.phone || null);

    return this.findById(id)!;
  }

  public addAddress(
    customerId: string,
    address: {
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      postalCode?: string;
      country?: string;
      isDefault?: boolean;
    }
  ): CustomerAddressRecord {
    const id = `addr-${crypto.randomUUID()}`;
    const country = address.country || "Nigeria";
    const isDefault = address.isDefault !== false ? 1 : 0;

    if (isDefault) {
      db.prepare("UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?").run(customerId);
    }

    db.prepare(`
      INSERT INTO customer_addresses (
        id, customer_id, address_line1, address_line2, city, state, postal_code, country, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      customerId,
      address.addressLine1,
      address.addressLine2 || null,
      address.city,
      address.state,
      address.postalCode || null,
      country,
      isDefault
    );

    return {
      id,
      customerId,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country,
      isDefault: isDefault === 1,
      createdAt: new Date().toISOString(),
    };
  }

  public getAddresses(customerId: string): CustomerAddressRecord[] {
    const rows = db
      .prepare("SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC")
      .all(customerId) as RawAddressRow[];

    return rows.map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      addressLine1: r.address_line1,
      addressLine2: r.address_line2 || undefined,
      city: r.city,
      state: r.state,
      postalCode: r.postal_code || undefined,
      country: r.country,
      isDefault: r.is_default === 1,
      createdAt: r.created_at,
    }));
  }
}
