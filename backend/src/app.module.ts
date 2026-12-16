import { Module } from '@nestjs/common';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';
import { FriendsModule } from './friends/friends.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

@Module({
  imports: [TasksModule, UsersModule, FriendsModule, ServeStaticModule.forRoot({
    rootPath: join(__dirname, '..', 'frontend'), // папка со статикой Angular
    exclude: ['/api/(.*)'], // не перехватывать API-запросы
  }),
  ],
})
export class AppModule {}
