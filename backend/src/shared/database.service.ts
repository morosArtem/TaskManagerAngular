import { Injectable } from '@nestjs/common';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

export type Collection = 'users' | 'tasks' | 'friendships';

@Injectable()
export class DatabaseService {
  private readonly file = join(process.cwd(), 'data', 'db.json');

  private read(): any {
    return JSON.parse(readFileSync(this.file, 'utf-8'));
  }

  private write(data: any): void {
    writeFileSync(this.file, JSON.stringify(data, null, 2), 'utf-8');
  }

  getAll<T>(collection: Collection): T[] {
    return this.read()[collection] ?? [];
  }

  findById<T extends { id: number }>(collection: Collection, id: number): T | undefined {
    return this.getAll<T>(collection).find(item => item.id === id);
  }

  create<T extends { id?: number }>(collection: Collection, item: Omit<T, 'id'>): T {
    const db = this.read();
    const list: any[] = db[collection] ?? [];
    const nextId = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1;
    const created = { ...item, id: nextId } as T;
    db[collection] = [...list, created];
    this.write(db);
    return created;
  }

  update<T extends { id: number }>(collection: Collection, id: number, patch: Partial<T>): T | undefined {
    const db = this.read();
    const list: any[] = db[collection] ?? [];
    const idx = list.findIndex(x => x.id === id);
    if (idx === -1) return undefined;
    list[idx] = { ...list[idx], ...patch, id };
    db[collection] = list;
    this.write(db);
    return list[idx];
  }

  remove(collection: Collection, id: number): boolean {
    const db = this.read();
    const list: any[] = db[collection] ?? [];
    const filtered = list.filter(x => x.id !== id);
    if (filtered.length === list.length) return false;
    db[collection] = filtered;
    this.write(db);
    return true;
  }
}
