import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Order } from '../models';
import { CreateOrderPayload } from '../type';
import { PG_POOL } from 'src/database/database.module';

@Injectable()
export class OrderService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async getAll(): Promise<Order[]> {
    const { rows } = await this.pool.query<{
      id: string;
      user_id: string;
      cart_id: string;
      payment: object;
      delivery: object;
      comments: string;
      status: string;
      total: string;
    }>(`SELECT * FROM orders`);

    return rows.map(this.mapRow);
  }

  async findById(orderId: string): Promise<Order | null> {
    const { rows } = await this.pool.query<{
      id: string;
      user_id: string;
      cart_id: string;
      payment: object;
      delivery: object;
      comments: string;
      status: string;
      total: string;
    }>(`SELECT * FROM orders WHERE id = $1`, [orderId]);

    return rows.length ? this.mapRow(rows[0]) : null;
  }

  async create(data: CreateOrderPayload): Promise<Order> {
    const id = randomUUID();
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO orders (id, user_id, cart_id, payment, delivery, comments, status, total)
         VALUES ($1, $2, $3, $4, $5, $6, 'OPEN', $7)
         RETURNING id`,
        [
          id,
          data.userId,
          data.cartId,
          JSON.stringify(data.payment ?? {}),
          JSON.stringify(data.address),
          data.comments ?? '',
          data.total,
        ],
      );

      await client.query(
        `UPDATE carts SET status = 'ORDERED', updated_at = NOW()
         WHERE id = $1`,
        [data.cartId],
      );

      await client.query('COMMIT');
      return (await this.findById(rows[0].id))!;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async update(orderId: string, data: Partial<Order>): Promise<void> {
    const order = await this.findById(orderId);
    if (!order) throw new Error('Order does not exist.');

    await this.pool.query(
      `UPDATE orders SET status = $1 WHERE id = $2`,
      [data.status ?? order.status, orderId],
    );
  }

  private mapRow(row: {
    id: string;
    user_id: string;
    cart_id: string;
    payment: object;
    delivery: object;
    comments: string;
    status: string;
    total: string;
  }): Order {
    return {
      id: row.id,
      userId: row.user_id,
      cartId: row.cart_id,
      payment: row.payment,
      address: row.delivery as Order['address'],
      comments: row.comments,
      status: row.status,
      total: parseFloat(row.total),
      items: [],
    };
  }
}
