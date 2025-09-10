import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavController } from '@ionic/angular';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';

@Component({
  selector: 'app-add-currency',
  templateUrl: './add-currency.page.html',
  styleUrls: ['./add-currency.page.scss'],
})
export class AddCurrencyPage implements OnInit {
  key: string = "fca_live_rksbkiCOKWfVCPavdejHUqiW2ZvmIWDOqys22UJI";
  currencies: any[] = [];
  base: string = "USD";
  baseFlagURL: string = "";

  constructor(
    private http: HttpClient,
    private navCtrl: NavController,
    private firestore: AngularFirestore,
    private afAuth: AngularFireAuth
  ) { }

  ngOnInit() {
    this.fetchCurrencies();
    this.updateBaseFlag(this.base);
  }

  fetchCurrencies() {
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

  updateBaseFlag(code: string) {
    this.baseFlagURL = this.getImageURL(code);
  }

  getImageURL(code: string): string {
    return `https://wise.com/public-resources/assets/flags/rectangle/${code.toLowerCase()}.png`;
  }

  selectCurrency(event: any) {
    const selectedCurrencyCode = event.detail.value;
    this.afAuth.authState.subscribe(user => {
      if (user) {
        const userId = user.uid;
        this.base = selectedCurrencyCode;
        this.updateBaseFlag(selectedCurrencyCode);
        this.addCurrencyToDatabase(selectedCurrencyCode, userId);
      }
    });
  }

  addCurrencyToDatabase(selectedCurrency: string, userId: string) {
    const data = { name: selectedCurrency };
    this.firestore.collection('currency').doc(userId).set(data)
      .then(() => {
        console.log('Currency added to database successfully!');
      })
      .catch((error) => {
        console.error('Error adding currency to database: ', error);
      });
  }

  goToNextPage() {
    this.navCtrl.navigateForward('/add-income');
  }
}
