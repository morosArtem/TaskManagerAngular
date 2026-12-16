import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query
} from '@nestjs/common';
import { UsersService, User } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query('email') email?: string): User[] {
    return this.usersService.findAll(email);
  }

  @Post('login')
  login(
    @Body() body: { email: string; password: string }
  ): { success: boolean; user?: User; message?: string } {
    const user = this.usersService.findByEmailAndPassword(
      body.email,
      body.password
    );

    if (!user) {
      return { success: false, message: 'Неверный email или пароль' };
    }

    return { success: true, user };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): User | undefined {
    return this.usersService.findOne(id);
  }

  @Post()
  create(@Body() body: Omit<User, 'id'>): User {
    return this.usersService.create(body);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Partial<User>
  ): User | undefined {
    return this.usersService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): { success: boolean } {
    return { success: this.usersService.remove(id) };
  }
}
