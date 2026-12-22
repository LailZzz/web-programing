import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withHashLocation } from '@angular/router';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(), environment.production
    ? provideRouter(routes, withHashLocation())
    : provideRouter(routes)]
};
