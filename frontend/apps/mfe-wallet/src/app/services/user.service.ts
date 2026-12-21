import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_ENDPOINTS, CreateUserPayload, UpdateUserPayload, User } from '@koba/shared-auth';

/** Lecture ponctuelle d'un utilisateur et opérations d'écriture. Les listes passent par `httpResource` dans les pages. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  getById(userId: number): Observable<User> {
    return this.http.get<User>(API_ENDPOINTS.users.byId(userId));
  }

  create(payload: CreateUserPayload): Observable<User> {
    return this.http.post<User>(API_ENDPOINTS.users.collection, payload);
  }

  update(userId: number, payload: UpdateUserPayload): Observable<User> {
    return this.http.put<User>(API_ENDPOINTS.users.byId(userId), payload);
  }

  delete(userId: number): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.users.byId(userId));
  }
}
