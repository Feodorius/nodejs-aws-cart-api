import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { User } from '../models';
import { PG_POOL } from 'src/database/database.module';

@Injectable()
export class UsersService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findOne(name: string): Promise<User | undefined> {
    const { rows } = await this.pool.query<User>(
      `SELECT id, name, password FROM users WHERE name = $1 LIMIT 1`,
      [name],
    );
    return rows[0];
  }

  async createOne({ name, password }: User): Promise<User> {
    const id = randomUUID();
    const { rows } = await this.pool.query<User>(
      `INSERT INTO users (id, name, password) VALUES ($1, $2, $3)
       ON CONFLICT (name) DO UPDATE SET password = $3
       RETURNING id, name, password`,
      [id, name, password],
    );
    return rows[0];
  }
}
