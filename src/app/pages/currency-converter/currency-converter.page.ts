import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { LoadingController } from '@ionic/angular';

@Component({
  selector: 'app-currency-converter',
  templateUrl: './currency-converter.page.html',
  styleUrls: ['./currency-converter.page.scss'],
})
export class CurrencyConverterPage implements OnInit {
  key: string = "fca_live_rksbkiCOKWfVCPavdejHUqiW2ZvmIWDOqys22UJI";
  currencies: any[] = [];
  base: string = "USD";
  target: string = "EUR";
  rates: any = {};
  baseValue: number = 1;
  rate: number = 1;
  targetValue: number = 1;

  constructor(
    private http: HttpClient, 
  ){ }

  ngOnInit() {
    this.fetchCurrencies();
    this.fetchExchangeRate();
  }

  async fetchCurrencies() {
    this.http.get(`https://api.freecurrencyapi.com/v1/currencies?apikey=${this.key}`)
      .subscribe(
        (response: any) => {
          this.currencies = Object.values(response.data);
        },
        (error: any) => {
          console.error(error);
        }
      );
  }

  async fetchExchangeRate() {
    this.http.get(`https://api.freecurrencyapi.com/v1/latest?apikey=${this.key}&base_currency=${this.base}`)
      .subscribe(
        (response: any) => {
          this.rates = response.data;
          this.rate = this.rates[this.target];
          this.convertInput();
        },
        (error: any) => {
          console.error(error);
        }
      );
  }

  getImageURL(code: string): string {
    return `https://wise.com/public-resources/assets/flags/rectangle/${code.toLowerCase()}.png`;
  }

  convertInput() {
    this.targetValue = this.baseValue * this.rate;
  }

  switchPair() {
    [this.base, this.target] = [this.target, this.base];
    this.fetchExchangeRate();
  }
}
