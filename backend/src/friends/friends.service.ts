import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { DatabaseService } from '../shared/database.service';

export interface Friendship {
  id: number;
  requesterId: number;
  addresseeId: number;
  status: 'pending' | 'accepted';
  createdAt: string;
}

@Injectable()
export class FriendsService {
  constructor(private db: DatabaseService) {}

  findAll(): Friendship[] {
    return this.db.getAll<Friendship>('friendships');
  }

  findOne(id: number): Friendship {
    const friendship = this.db.findById<Friendship>('friendships', id);
    if (!friendship) throw new NotFoundException('Заявка или связь не найдена');
    return friendship;
  }

  create(requesterId: number, addresseeId: number): Friendship {
    if (!requesterId || !addresseeId) {
      throw new BadRequestException('Не указаны пользователи');
    }

    if (requesterId === addresseeId) {
      throw new BadRequestException('Нельзя добавить себя в друзья');
    }

    const users = this.db.getAll<any>('users');
    const requesterExists = users.some(u => u.id === requesterId);
    const addresseeExists = users.some(u => u.id === addresseeId);

    if (!requesterExists || !addresseeExists) {
      throw new NotFoundException('Пользователь не найден');
    }

    const exists = this.findAll().some(f =>
      (f.requesterId === requesterId && f.addresseeId === addresseeId) ||
      (f.requesterId === addresseeId && f.addresseeId === requesterId)
    );

    if (exists) {
      throw new ConflictException('Заявка уже отправлена или пользователи уже друзья');
    }

    return this.db.create<Friendship>('friendships', {
      requesterId,
      addresseeId,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
  }

  accept(id: number): Friendship {
    const friendship = this.findOne(id);
    if (friendship.status === 'accepted') return friendship;

    return this.db.update<Friendship>('friendships', id, {
      status: 'accepted'
    })!;
  }

  remove(id: number): boolean {
    const ok = this.db.remove('friendships', id);
    if (!ok) throw new NotFoundException('Заявка или связь не найдена');
    return true;
  }
}
