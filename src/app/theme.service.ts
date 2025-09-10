import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private isDarkTheme = false;
  private localStorageKey = 'isDarkTheme';

  constructor() {
    const storedTheme = localStorage.getItem(this.localStorageKey);
    this.isDarkTheme = storedTheme !== null ? JSON.parse(storedTheme) : false;
  }

  public setIsDarkTheme(isDark: boolean): void {
    this.isDarkTheme = isDark;
    if (isDark !== null) {
      localStorage.setItem(this.localStorageKey, JSON.stringify(isDark));
    }
  }  

  public getIsDarkTheme(): boolean {
    return this.isDarkTheme;
  }
}

