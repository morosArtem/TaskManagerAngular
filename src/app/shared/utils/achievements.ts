import { Achievement, Task, User } from '../interfaces/models';

export function buildAchievements(
  tasks: Task[],
  friendsCount: number,
  user: User | null
): Achievement[] {
  const total = tasks.length;
  const done = tasks.filter(t => t.status === 'done').length;
  const doneHigh = tasks.some(t => t.status === 'done' && t.priority === 'high');
  const allDone = total >= 5 && done === total;
  const profileFilled = !!(
    user &&
    user.bio &&
    user.avatarUrl &&
    (user.occupation || user.status)
  );

  return [
    {
      id: 'first-task',
      icon: '⚑',
      title: 'Первый шаг',
      description: 'Создана первая задача',
      unlocked: total >= 1
    },
    {
      id: 'planner',
      icon: '☰',
      title: 'Планировщик',
      description: '5 задач в списке',
      unlocked: total >= 5
    },
    {
      id: 'first-done',
      icon: '✔',
      title: 'Первый выполненный',
      description: 'Выполнена первая задача',
      unlocked: done >= 1
    },
    {
      id: 'productive',
      icon: '⚡',
      title: 'Продуктивный',
      description: '5 выполненных задач',
      unlocked: done >= 5
    },
    {
      id: 'master',
      icon: '★',
      title: 'Мастер задач',
      description: '10 выполненных задач',
      unlocked: done >= 10
    },
    {
      id: 'clean-slate',
      icon: '◌',
      title: 'Чистый лист',
      description: 'Все задачи (от 5) выполнены',
      unlocked: allDone
    },
    {
      id: 'priority-done',
      icon: '▲',
      title: 'Приоритетный',
      description: 'Выполнена задача высокого приоритета',
      unlocked: doneHigh
    },
    {
      id: 'first-friend',
      icon: '☺',
      title: 'Социальный',
      description: 'Появился первый друг',
      unlocked: friendsCount >= 1
    },
    {
      id: 'soul',
      icon: '♛',
      title: 'Душа компании',
      description: '3 друга в списке',
      unlocked: friendsCount >= 3
    },
    {
      id: 'visitka',
      icon: '✎',
      title: 'Визитка',
      description: 'Заполнены профиль и аватар',
      unlocked: profileFilled
    }
  ];
}
