import { Injectable, signal } from '@angular/core';

export interface AppError {
  status: number;
  title: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ErrorService {
  readonly currentError = signal<AppError | null>(null);

  show(status: number, message?: string): void {
    this.currentError.set({
      status,
      title: this.titleByStatus(status),
      message: message ?? this.defaultMessage(status)
    });
  }

  clear(): void {
    this.currentError.set(null);
  }

  private titleByStatus(status: number): string {
    if (status === 0 || status === 502 || status === 503 || status === 504) {
      return 'Сервер недоступен';
    }
    if (status === 404) return 'Страница не найдена';
    if (status === 500) return 'Внутренняя ошибка сервера';
    if (status === 403) return 'Доступ запрещён';
    if (status === 401) return 'Требуется авторизация';
    return 'Ошибка';
  }

  private defaultMessage(status: number): string {
    if (status === 0 || status === 502 || status === 503 || status === 504) {
      return 'Не удалось связаться с сервером. Проверьте подключение или попробуйте позже.';
    }
    if (status === 404) return 'Запрашиваемый ресурс не найден.';
    if (status === 500) return 'На сервере произошла ошибка. Мы уже работаем над этим.';
    if (status === 403) return 'У вас нет прав для доступа к этому разделу.';
    if (status === 401) return 'Пожалуйста, войдите в систему.';
    return 'Что-то пошло не так.';
  }
}
