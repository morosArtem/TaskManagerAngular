import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put
} from '@nestjs/common';
import { FriendsService, Friendship } from './friends.service';

@Controller('friendships')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  findAll(): Friendship[] {
    return this.friendsService.findAll();
  }

  @Post()
  create(
    @Body() body: { requesterId: number; addresseeId: number }
  ): Friendship {
    return this.friendsService.create(body.requesterId, body.addresseeId);
  }

  @Put(':id')
  accept(@Param('id', ParseIntPipe) id: number): Friendship {
    return this.friendsService.accept(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): { success: boolean } {
    this.friendsService.remove(id);
    return { success: true };
  }
}
