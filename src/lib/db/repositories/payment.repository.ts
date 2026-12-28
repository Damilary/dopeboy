import { db } from "../client";

export interface PaymentRecord {
  id: string;
  orderId: string;
  reference: string;
  amountInKobo: number;
  currency: string;
  status: "pending" | "paid" | "failed";
  gatewayResponse?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface RawPaymentRow {
  id: string;
  order_id: string;
  reference: string;
  amount_in_kobo: number;
  currency: string;
  status: string;
  gateway_response: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export class PaymentRepository {
  public createPaymentRecord(data: {
    orderId: string;
    reference: string;
    amountInKobo: number;
    currency?: string;
    status?: "pending" | "paid" | "failed";
  }): PaymentRecord {
    const id = `pay-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    db.prepare(`
      INSERT INTO payment_records (
        id, order_id, reference, amount_in_kobo, currency, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(
      id,
      data.orderId,
      data.reference,
      data.amountInKobo,
      data.currency || "NGN",
      data.status || "pending"
    );

    return this.findByReference(data.reference)!;
  }

  public findByReference(reference: string): PaymentRecord | null {
    const row = db
      .prepare("SELECT * FROM payment_records WHERE reference = ?")
      .get(reference) as RawPaymentRow | undefined;
    if (!row) return null;
    return this.mapRowToPaymentRecord(row);
  }

  public findByOrderId(orderId: string): PaymentRecord | null {
    const row = db
      .prepare("SELECT * FROM payment_records WHERE order_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(orderId) as RawPaymentRow | undefined;
    if (!row) return null;
    return this.mapRowToPaymentRecord(row);
  }

  public updatePaymentStatus(
    reference: string,
    status: "pending" | "paid" | "failed",
    gatewayResponse?: string,
    paidAt?: string
  ): PaymentRecord | null {
    let sql = "UPDATE payment_records SET status = ?, updated_at = datetime('now')";
    const params: (string | null)[] = [status];

    if (gatewayResponse !== undefined) {
      sql += ", gateway_response = ?";
      params.push(gatewayResponse);
    }

    if (paidAt !== undefined) {
      sql += ", paid_at = ?";
      params.push(paidAt);
    }

    sql += " WHERE reference = ?";
    params.push(reference);

    db.prepare(sql).run(...params);
    return this.findByReference(reference);
  }

  private mapRowToPaymentRecord(row: RawPaymentRow): PaymentRecord {
    return {
      id: row.id,
      orderId: row.order_id,
      reference: row.reference,
      amountInKobo: row.amount_in_kobo,
      currency: row.currency,
      status: row.status as PaymentRecord["status"],
      gatewayResponse: row.gateway_response || undefined,
      paidAt: row.paid_at || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
