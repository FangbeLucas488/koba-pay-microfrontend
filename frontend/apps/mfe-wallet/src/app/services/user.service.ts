import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_ENDPOINTS, CreateUserPayload, UpdateUserPayload, User } from '@koba/shared-auth';

/** Fetches a single user for read and write operations. Lists pass through `httpResource` in the pages. */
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
