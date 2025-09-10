import { Component, OnInit } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AlertController, NavController } from '@ionic/angular';

@Component({
  selector: 'app-add-income',
  templateUrl: './add-income.page.html',
  styleUrls: ['./add-income.page.scss'],
})
export class AddIncomePage implements OnInit {

  fixedIncome: { name: string, value: number } = { name: '', value: 0 };

  constructor(
    private firestore: AngularFirestore,
    private afAuth: AngularFireAuth,
    private alertController: AlertController,
    private navCtrl: NavController
  ) {}

  ngOnInit() {}

  addFixedIncome() {
    if (!this.fixedIncome.name.trim() || this.fixedIncome.value <= 0) {
      this.presentAlert('Error', 'Please fill in all fields and enter a value greater than zero.');
      return;
    }

    this.afAuth.authState.subscribe(user => {
      if (user) {
        const userId = user.uid;

        this.firestore
          .collection('income')
          .doc(userId)
          .get()
          .toPromise()
          .then((doc: any) => {
            let fixedArray: { name: string, value: number }[] = [];
            
            if (doc && doc.exists) {
              fixedArray = doc.data()?.fixed || [];
            }
            
            fixedArray.push(this.fixedIncome);

            this.firestore
              .collection('income')
              .doc(userId)
              .set({
                fixed: fixedArray
              })
              .then(() => {
                //console.log('Successfully added value to the income collection!');
                this.navCtrl.navigateForward('/profile'); 
              })
              .catch(error => {
                //console.error('Error updating the value in the income collection:', error);
                this.presentAlert('Error', 'An error occurred while adding the value. Please try again later.');
              });
          })
          .catch(error => {
            //console.error('Error fetching document from the income collection:', error);
            this.presentAlert('Error', 'An error occurred while fetching the data. Please try again later.');
          });
      }
    });
  }

  async presentAlert(header: string, message: string) {
    const alert = await this.alertController.create({
      header: header,
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }
}
