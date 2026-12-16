import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ErrorService } from './error.service';

@Injectable({ providedIn: 'root' })
export class HttpService {
  private http = inject(HttpClient);
  private errorService = inject(ErrorService);
  private baseUrl = '/api';

  private handle<T>(obs: Observable<T>): Observable<T> {
    return obs.pipe(
      catchError((err: HttpErrorResponse) => {
        const status = err.status || 0;
        this.errorService.show(status);
        return throwError(() => err);
      })
    );
  }

  get<T>(url: string): Observable<T> {
    return this.handle(this.http.get<T>(`${this.baseUrl}${url}`));
  }

  post<T>(url: string, body: unknown): Observable<T> {
    return this.handle(this.http.post<T>(`${this.baseUrl}${url}`, body));
  }

  put<T>(url: string, body: unknown): Observable<T> {
    return this.handle(this.http.put<T>(`${this.baseUrl}${url}`, body));
  }

  delete<T>(url: string): Observable<T> {
    return this.handle(this.http.delete<T>(`${this.baseUrl}${url}`));
  }
}
