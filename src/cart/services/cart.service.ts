import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Cart, CartItem, CartStatuses } from '../models';
import { PutCartPayload } from 'src/order/type';
import { PG_POOL } from 'src/database/database.module';

@Injectable()
export class CartService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findByUserId(userId: string): Promise<Cart | null> {
    const { rows } = await this.pool.query<{
      id: string;
      user_id: string;
      created_at: Date;
      updated_at: Date;
      status: CartStatuses;
    }>(
      `SELECT id, user_id, created_at, updated_at, status
       FROM carts WHERE user_id = $1 AND status = 'OPEN' LIMIT 1`,
      [userId],
    );

    if (!rows.length) return null;

    const items = await this.getCartItems(rows[0].id);
    return { ...rows[0], items };
  }

  async createByUserId(userId: string): Promise<Cart> {
    const id = randomUUID();
    const { rows } = await this.pool.query<{
      id: string;
      user_id: string;
      created_at: Date;
      updated_at: Date;
      status: CartStatuses;
    }>(
      `INSERT INTO carts (id, user_id, created_at, updated_at, status)
       VALUES ($1, $2, NOW(), NOW(), 'OPEN')
       RETURNING id, user_id, created_at, updated_at, status`,
      [id, userId],
    );
    return { ...rows[0], items: [] };
  }

  async findOrCreateByUserId(userId: string): Promise<Cart> {
    return (await this.findByUserId(userId)) ?? this.createByUserId(userId);
  }

  async updateByUserId(userId: string, payload: PutCartPayload): Promise<Cart> {
    const cart = await this.findOrCreateByUserId(userId);

    if (payload.count === 0) {
      await this.pool.query(
        `DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2`,
        [cart.id, payload.product.id],
      );
    } else {
      await this.pool.query(
        `INSERT INTO cart_items (cart_id, product_id, count)
         VALUES ($1, $2, $3)
         ON CONFLICT (cart_id, product_id) DO UPDATE SET count = $3`,
        [cart.id, payload.product.id, payload.count],
      );
    }

    await this.pool.query(
      `UPDATE carts SET updated_at = NOW() WHERE id = $1`,
      [cart.id],
    );

    const items = await this.getCartItems(cart.id);
    return { ...cart, items };
  }

  async removeByUserId(userId: string): Promise<void> {
    await this.pool.query(
      `UPDATE carts SET status = 'ORDERED', updated_at = NOW()
       WHERE user_id = $1 AND status = 'OPEN'`,
      [userId],
    );
  }

  private async getCartItems(cartId: string): Promise<CartItem[]> {
    const { rows } = await this.pool.query<{
      product_id: string;
      count: number;
    }>(`SELECT product_id, count FROM cart_items WHERE cart_id = $1`, [cartId]);

    return rows.map((r) => ({
      product: { id: r.product_id, title: '', description: '', price: 0 },
      count: r.count,
    }));
  }
}
